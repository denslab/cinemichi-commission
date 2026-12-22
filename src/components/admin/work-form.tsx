"use client";

import * as React from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { FormState } from "@/app/admin/actions";
import type { WorkFormValues } from "./work-values";

const slugify = (v: string) =>
  v
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

function Field({
  name,
  label,
  hint,
  error,
  children,
}: {
  name: string;
  label: string;
  hint?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      {children}
      {error ? (
        <p id={`${name}-error`} className="text-xs font-medium text-foreground">
          {error}
        </p>
      ) : hint ? (
        <p id={`${name}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function WorkForm({
  action,
  initial,
  submitLabel,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  initial: WorkFormValues;
  submitLabel: string;
}) {
  const [state, formAction, pending] = React.useActionState(action, {});
  const [slug, setSlug] = React.useState(initial.slug);
  const [slugTouched, setSlugTouched] = React.useState(Boolean(initial.slug));
  const f = state.fields ?? {};
  const described = (name: keyof WorkFormValues) =>
    f[name]
      ? { "aria-invalid": true, "aria-describedby": `${name}-error` }
      : {};

  return (
    <form
      // Submitted by hand, not via the action prop: React resets action-prop forms
      // after every submit, which would wipe the member's input on a validation error.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        React.startTransition(() => formAction(data));
      }}
      className="grid gap-6"
      noValidate
    >
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}

      <Field name="title" label="Title" error={f.title}>
        <Input
          id="title"
          name="title"
          defaultValue={initial.title}
          required
          maxLength={120}
          onChange={(e) => !slugTouched && setSlug(slugify(e.target.value))}
          {...described("title")}
        />
      </Field>

      <Field
        name="slug"
        label="Slug"
        error={f.slug}
        hint={
          <>
            The page address, /works/{slug || "your-slug"}. Post photos to
            Telegram with{" "}
            <span className="font-mono">#{slug || "your-slug"}</span> in the
            caption.
          </>
        }
      >
        <Input
          id="slug"
          name="slug"
          value={slug}
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(e.target.value.toLowerCase());
          }}
          required
          maxLength={80}
          spellCheck={false}
          autoCapitalize="none"
          className="font-mono"
          {...described("slug")}
        />
      </Field>

      <fieldset className="grid gap-3">
        <legend className="mb-1 text-sm font-medium">Type</legend>
        <RadioGroup
          name="kind"
          defaultValue={initial.kind}
          className="flex flex-wrap gap-x-6 gap-y-3"
        >
          {(["commission", "collaboration"] as const).map((k) => (
            <div key={k} className="flex items-center gap-2">
              <RadioGroupItem id={`kind-${k}`} value={k} />
              <Label htmlFor={`kind-${k}`} className="font-normal capitalize">
                {k}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </fieldset>

      <Field
        name="summary"
        label="Summary"
        error={f.summary}
        hint="One or two lines under the title. Optional."
      >
        <Textarea
          id="summary"
          name="summary"
          defaultValue={initial.summary}
          rows={3}
          maxLength={600}
          {...described("summary")}
        />
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field
          name="client_name"
          label="Client"
          error={f.client_name}
          hint="Instagram username without @. For two or more, put a comma between them, e.g. zzieie, itsrin.dayo. Each one links to its profile on the work page."
        >
          <Input
            id="client_name"
            name="client_name"
            defaultValue={initial.client_name}
            maxLength={120}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
        </Field>
        <Field
          name="shot_on"
          label="Shot on"
          error={f.shot_on}
          hint="The site shows the year."
        >
          <Input
            id="shot_on"
            name="shot_on"
            type="date"
            defaultValue={initial.shot_on}
            {...described("shot_on")}
          />
        </Field>
        <Field name="place" label="Place" error={f.place}>
          <Input
            id="place"
            name="place"
            defaultValue={initial.place}
            maxLength={80}
          />
        </Field>
        <Field name="camera" label="Camera" error={f.camera}>
          <Input
            id="camera"
            name="camera"
            defaultValue={initial.camera}
            maxLength={80}
          />
        </Field>
      </div>

      <Field
        name="lenses"
        label="Lenses"
        error={f.lenses}
        hint="One per line, up to 6."
      >
        <Textarea
          id="lenses"
          name="lenses"
          defaultValue={initial.lenses}
          rows={3}
          {...described("lenses")}
        />
      </Field>

      <div className="flex items-start justify-between gap-6 border-y border-border py-4">
        <div className="grid gap-1">
          <Label htmlFor="published">Published</Label>
          <p className="text-xs text-muted-foreground">
            Shows this work on the site. Leave it off while you&apos;re still
            adding photos.
          </p>
        </div>
        <Switch
          id="published"
          name="published"
          defaultChecked={initial.published}
        />
      </div>

      <div>
        <Button type="submit" variant="ink" size="lg" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
