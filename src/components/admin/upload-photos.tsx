"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircleIcon, CheckIcon, LoaderIcon, UploadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { takePending } from "./pending-photos";

/**
 * Upload from the browser. Each photo is shrunk here to at most 2560 px on the
 * long edge (Vercel caps a request at 4.5 MB), then sent on its own. Photos
 * already that small go unchanged. Full-size originals still go through
 * Telegram (post as file with #slug) or `npm run ingest`.
 */

const LONG_EDGE = 2560;
const MAX_BYTES = 4 * 1024 * 1024;
const SENDABLE = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

type State = "waiting" | "resizing" | "uploading" | "done" | "duplicate" | "failed";
type Item = { key: string; name: string; state: State; error?: string };

const LABEL: Record<State, string> = {
  waiting: "Waiting",
  resizing: "Resizing",
  uploading: "Uploading",
  done: "Added",
  duplicate: "Already in a work",
  failed: "Failed",
};

async function shrink(file: File): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This browser can't read the file. Export it as JPEG first.");
  }
  const long = Math.max(bitmap.width, bitmap.height);
  if (long <= LONG_EDGE && SENDABLE.has(file.type) && file.size <= MAX_BYTES) {
    bitmap.close();
    return file;
  }

  const scale = Math.min(1, LONG_EDGE / long);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Couldn't resize the photo in this browser.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
  for (const quality of [0.92, 0.85, 0.78]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
    if (blob && blob.size <= MAX_BYTES) return new File([blob], name, { type: "image/jpeg" });
  }
  throw new Error("Still over 4 MB after resizing.");
}

export function UploadPhotos({
  endpoint,
  fields,
  duplicateLabel = "Already in a work",
  hint = "Shrunk to 2560 px before upload, about 20 seconds a photo. Keep this page open until they finish.",
}: {
  /** POST target; gets the photo as "photo" plus `fields`. */
  endpoint: string;
  fields?: Record<string, string>;
  duplicateLabel?: string;
  hint?: string;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const busy = items.some((i) => i.state === "waiting" || i.state === "resizing" || i.state === "uploading");

  const set = (key: string, patch: Partial<Item>) =>
    setItems((all) => all.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  async function run(files: File[]) {
    const queued = files.map((f, n) => ({ key: `${Date.now()}-${n}-${f.name}`, name: f.name, state: "waiting" as State, file: f }));
    setItems((all) => [...all.filter((i) => i.state === "failed"), ...queued]);

    for (const q of queued) {
      try {
        set(q.key, { state: "resizing" });
        const photo = await shrink(q.file);
        set(q.key, { state: "uploading" });
        const body = new FormData();
        body.set("photo", photo);
        for (const [k, v] of Object.entries(fields ?? {})) body.set(k, v);
        const res = await fetch(endpoint, { method: "POST", body });
        const data = (await res.json().catch(() => ({}))) as { status?: string; error?: string };
        if (!res.ok) throw new Error(data.error ?? `Upload failed (${res.status}).`);
        set(q.key, { state: data.status === "duplicate" ? "duplicate" : "done" });
        router.refresh();
      } catch (err) {
        set(q.key, { state: "failed", error: err instanceof Error ? err.message : "Upload failed." });
      }
    }
  }

  // Photos picked on the New work page start uploading right after the work
  // is created (createWork redirects here with ?saved=1).
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("saved")) return;
    // Taken inside the timer, so React's dev double-run can't drop them.
    const t = setTimeout(() => {
      const files = takePending();
      if (files.length) void run(files);
    });
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, []);

  return (
    <div className="mb-5">
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif"
        multiple
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) void run(files);
        }}
      />
      <Button type="button" variant="ink" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? <LoaderIcon aria-hidden className="animate-spin motion-reduce:animate-none" /> : <UploadIcon aria-hidden />}
        {busy ? "Uploading…" : "Upload photos"}
      </Button>
      <p className="mt-2.5 text-xs leading-relaxed text-graphite/85">{hint}</p>

      {items.length > 0 && (
        <ul aria-live="polite" className="mt-4 space-y-1.5 text-sm">
          {items.map((i) => (
            <li key={i.key} className="flex items-start gap-2">
              <span className="mt-0.5 shrink-0 [&_svg]:size-4">
                {i.state === "done" || i.state === "duplicate" ? (
                  <CheckIcon aria-hidden />
                ) : i.state === "failed" ? (
                  <AlertCircleIcon aria-hidden />
                ) : (
                  <LoaderIcon aria-hidden className={i.state === "waiting" ? "opacity-40" : "animate-spin motion-reduce:animate-none"} />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{i.name}</span>
                {i.state === "failed" ? (
                  <span className="text-xs text-graphite">
                    <span className="font-semibold">Failed.</span> {i.error}
                  </span>
                ) : (
                  <span className="text-xs text-graphite/80">
                    {i.state === "duplicate" ? duplicateLabel : LABEL[i.state]}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
