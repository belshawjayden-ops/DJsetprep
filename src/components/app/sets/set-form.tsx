"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { emptySetForm, parseSetForm, type SetDetails, type SetFormField, type SetFormValues } from "@/lib/domain/set-input";
import type { DjSet } from "@/lib/domain/schemas";
import { formatBpm } from "@/lib/format";

export function setToFormValues(s: DjSet): SetFormValues {
  return {
    name: s.name,
    targetDuration: String(s.targetDurationMin),
    startBpm: formatBpm(s.startBpm),
    endBpm: formatBpm(s.endBpm),
    notes: s.notes ?? "",
  };
}

/** Shared fields for creating and editing a set. */
export function SetForm({
  initial = emptySetForm,
  submitLabel,
  onSubmit,
  footerStart,
  autoFocus = true,
}: {
  initial?: SetFormValues;
  submitLabel: string;
  onSubmit: (details: SetDetails) => Promise<boolean>;
  footerStart?: ReactNode;
  autoFocus?: boolean;
}) {
  const uid = useId();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<SetFormField, string>>>({});
  const [busy, setBusy] = useState(false);

  const set = (f: SetFormField) => (v: string) => {
    setValues((s) => ({ ...s, [f]: v }));
    if (errors[f]) setErrors((e) => ({ ...e, [f]: undefined }));
  };
  const id = (f: string) => `${uid}-${f}`;
  const props = (f: SetFormField) => ({
    id: id(f),
    name: f,
    value: values[f],
    "aria-invalid": errors[f] ? true : undefined,
    "aria-describedby": errors[f] ? `${id(f)}-error` : undefined,
    onChange: (e: { target: { value: string } }) => set(f)(e.target.value),
  });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const r = parseSetForm(values);
    if (!r.ok) {
      setErrors(r.errors);
      return;
    }
    setBusy(true);
    const ok = await onSubmit(r.details);
    setBusy(false);
    if (!ok) return;
  }

  const start = Number(values.startBpm.replace(",", "."));
  const end = Number(values.endBpm.replace(",", "."));
  const direction =
    Number.isFinite(start) && Number.isFinite(end) && values.startBpm && values.endBpm
      ? start === end
        ? "Holds a steady tempo"
        : start < end
          ? "Builds up in tempo"
          : "Winds down in tempo"
      : null;

  return (
    <form onSubmit={submit} noValidate>
      <div className="grid gap-4 px-5 py-5 sm:grid-cols-6">
        <Field label="Set name" htmlFor={id("name")} error={errors.name} className="sm:col-span-6">
          <Input {...props("name")} autoFocus={autoFocus} autoComplete="off" placeholder="Friday warm-up at The Basement" />
        </Field>
        <Field
          label="Target length"
          htmlFor={id("targetDuration")}
          error={errors.targetDuration}
          hint="Minutes, or hours like 1:30"
          className="sm:col-span-2"
        >
          <Input {...props("targetDuration")} inputMode="numeric" autoComplete="off" />
        </Field>
        <Field label="Starting BPM" htmlFor={id("startBpm")} error={errors.startBpm} className="sm:col-span-2">
          <Input {...props("startBpm")} inputMode="decimal" autoComplete="off" />
        </Field>
        <Field
          label="Ending BPM"
          htmlFor={id("endBpm")}
          error={errors.endBpm}
          hint={direction ?? undefined}
          className="sm:col-span-2"
        >
          <Input {...props("endBpm")} inputMode="decimal" autoComplete="off" />
        </Field>
        <Field label="Notes (optional)" htmlFor={id("notes")} error={errors.notes} className="sm:col-span-6">
          <textarea
            {...props("notes")}
            rows={3}
            placeholder="Venue, slot, who plays before and after you, anything to remember"
            className="w-full resize-y rounded-md border border-ink-600 bg-ink-850 px-3 py-2 text-[13px] text-fg placeholder:text-fg-subtle transition-colors hover:border-ink-500 focus:border-accent focus:outline-none"
          />
        </Field>
      </div>
      <footer className="flex items-center justify-between gap-2 border-t border-ink-700 px-5 py-3.5">
        <div>{footerStart}</div>
        <Button type="submit" disabled={busy}>
          {submitLabel} <ArrowRight className="size-4" />
        </Button>
      </footer>
    </form>
  );
}
