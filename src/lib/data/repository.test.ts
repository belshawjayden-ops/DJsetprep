import { describe, expect, it } from "vitest";
import { LocalWorkspaceRepository } from "./repository";

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(k: string) {
    return this.map.get(k) ?? null;
  }
  key(i: number) {
    return [...this.map.keys()][i] ?? null;
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
  setItem(k: string, v: string) {
    this.map.set(k, v);
  }
}

describe("LocalWorkspaceRepository", () => {
  it("seeds the sample library on first load", async () => {
    const repo = new LocalWorkspaceRepository(new MemoryStorage());
    const res = await repo.load();
    expect(res.ok && res.seeded).toBe(true);
    if (res.ok) expect(res.data.tracks.length).toBeGreaterThan(0);
  });

  it("does not overwrite corrupted data and reports an error", async () => {
    const storage = new MemoryStorage();
    storage.setItem("djsetprep:workspace:v1", "{not json");
    const repo = new LocalWorkspaceRepository(storage);
    const res = await repo.load();
    expect(res.ok).toBe(false);
    expect(storage.getItem("djsetprep:workspace:v1")).toBe("{not json");
  });

  it("rejects schema-invalid data", async () => {
    const storage = new MemoryStorage();
    storage.setItem("djsetprep:workspace:v1", JSON.stringify({ schemaVersion: 1, tracks: [{}], sets: [] }));
    const res = await new LocalWorkspaceRepository(storage).load();
    expect(res.ok).toBe(false);
  });

  it("persists and reloads", async () => {
    const storage = new MemoryStorage();
    const repo = new LocalWorkspaceRepository(storage);
    const first = await repo.load();
    if (!first.ok) throw new Error("load failed");
    await repo.save({ ...first.data, tracks: first.data.tracks.slice(0, 2) });
    const second = await repo.load();
    expect(second.ok && second.data.tracks.length).toBe(2);
  });
});
