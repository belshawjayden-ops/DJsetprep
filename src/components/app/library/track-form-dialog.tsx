"use client";

import { AlertTriangle } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { KeyBadge } from "@/components/music/key-badge";
import type { Track } from "@/lib/domain/schemas";
import {
  emptyTrackForm,
  parseTrackForm,
  type TrackFormField,
  type TrackFormValues,
  type TrackInput,
} from "@/lib/domain/track-input";
import { findDuplicate } from "@/lib/domain/track-mutations";
import { toCamelot } from "@/lib/music/camelot";
import { formatDuration } from "@/lib/format";

function toFormValues(t: Track): TrackFormValues {
  return {
    title: t.title,
    artist: t.artist,
    bpm: String(t.bpm),
    key: t.musicalKey ?? "",
    duration: formatDuration(t.durationSec),
    genre: t.genre ?? "",
    energy: String(t.energy),
    rating: String(t.rating),
  };
}

export function TrackFormDialog({
  open,
  track,
  allTracks,
  genres,
  onClose,
  onSubmit,
}: {
  open: boolean;
  /** Track to edit, or null to create a new one */
  track: Track | null;
  allTracks: Track[];
  genres: string[];
  onClose: () => void;
  onSubmit: (input: TrackInput) => Promise<boolean>;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={track ? "Edit track" : "Add track"}
      description={track ? `${track.artist} · ${track.title}` : "Enter the details as they appear in your DJ software."}
    >
      {open ? (
        <TrackForm
          key={track?.id ?? "new"}
          track={track}
          allTracks={allTracks}
          genres={genres}
          onCancel={onClose}
          onSubmit={onSubmit}
        />
      ) : null}
    </Dialog>
  );
}

function TrackForm({
  track,
  allTracks,
  genres,
  onCancel,
  onSubmit,
}: {
  track: Track | null;
  allTracks: Track[];
  genres: string[];
  onCancel: () => void;
  onSubmit: (input: TrackInput) => Promise<boolean>;
}) {
  const uid = useId();
  const [values, setValues] = useState<TrackFormValues>(() =>
    track ? toFormValues(track) : emptyTrackForm(),
  );
  const [errors, setErrors] = useState<Partial<Record<TrackFormField, string>>>({});
  const [busy, setBusy] = useState(false);

  const set = (field: TrackFormField) => (value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const liveCamelot = values.key.trim() ? toCamelot(values.key) : null;
  const duplicate =
    values.title.trim() && values.artist.trim()
      ? findDuplicate(allTracks, { title: values.title, artist: values.artist }, track?.id)
      : undefined;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const result = parseTrackForm(values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setBusy(true);
    const ok = await onSubmit(result.value);
    setBusy(false);
    if (ok) onCancel();
  }

  const id = (f: string) => `${uid}-${f}`;
  const fieldProps = (f: TrackFormField) => ({
    id: id(f),
    name: f,
    value: values[f],
    "aria-invalid": errors[f] ? true : undefined,
    "aria-describedby": errors[f] ? `${id(f)}-error` : undefined,
  });

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="grid gap-4 px-5 py-5 sm:grid-cols-6">
        <Field label="Title" htmlFor={id("title")} error={errors.title} className="sm:col-span-6">
          <Input {...fieldProps("title")} autoFocus autoComplete="off" onChange={(e) => set("title")(e.target.value)} />
        </Field>
        <Field label="Artist" htmlFor={id("artist")} error={errors.artist} className="sm:col-span-6">
          <Input {...fieldProps("artist")} autoComplete="off" onChange={(e) => set("artist")(e.target.value)} />
        </Field>

        {duplicate ? (
          <div className="flex items-start gap-2 rounded-md border border-experimental/30 bg-experimental/10 px-3 py-2 text-[12px] text-experimental sm:col-span-6">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            A track with this title and artist is already in your library. You can still save it.
          </div>
        ) : null}

        <Field label="BPM" htmlFor={id("bpm")} error={errors.bpm} className="sm:col-span-2">
          <Input {...fieldProps("bpm")} inputMode="decimal" placeholder="124" className="font-mono" onChange={(e) => set("bpm")(e.target.value)} />
        </Field>
        <Field
          label="Key"
          htmlFor={id("key")}
          error={errors.key}
          hint={
            values.key.trim() ? (
              liveCamelot ? (
                <span className="inline-flex items-center gap-1.5">
                  Camelot <KeyBadge camelot={liveCamelot} />
                </span>
              ) : (
                "Not recognised yet"
              )
            ) : (
              "Optional. Am, F#m or 8A"
            )
          }
          className="sm:col-span-2"
        >
          <Input {...fieldProps("key")} placeholder="Am" autoComplete="off" className="font-mono" onChange={(e) => set("key")(e.target.value)} />
        </Field>
        <Field label="Duration" htmlFor={id("duration")} error={errors.duration} className="sm:col-span-2">
          <Input {...fieldProps("duration")} placeholder="6:30" inputMode="numeric" className="font-mono" onChange={(e) => set("duration")(e.target.value)} />
        </Field>

        <Field label="Genre" htmlFor={id("genre")} error={errors.genre} hint="Optional" className="sm:col-span-6">
          <Input {...fieldProps("genre")} list={id("genres")} autoComplete="off" placeholder="Tech House" onChange={(e) => set("genre")(e.target.value)} />
          <datalist id={id("genres")}>
            {genres.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </Field>

        <Field label="Energy (1 to 10)" htmlFor={id("energy")} error={errors.energy} className="sm:col-span-3">
          <Select {...fieldProps("energy")} onChange={(e) => set("energy")(e.target.value)}>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
                {n === 1 ? " (lowest)" : n === 10 ? " (peak)" : ""}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Rating" htmlFor={id("rating")} error={errors.rating} className="sm:col-span-3">
          <Select {...fieldProps("rating")} onChange={(e) => set("rating")(e.target.value)}>
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n === 0 ? "Unrated" : `${n} star${n > 1 ? "s" : ""}`}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <footer className="flex justify-end gap-2 border-t border-ink-700 px-5 py-3.5">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={busy}>
          {busy ? "Saving..." : track ? "Save changes" : "Add track"}
        </Button>
      </footer>
    </form>
  );
}
