"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlusIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { armPending, clearPending, isArmed, setPending } from "./pending-photos";

/**
 * New work page: choose photos before the work exists. They upload on the
 * edit page as soon as "Create work" succeeds (see UploadPhotos).
 */
export function PickPhotos() {
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);

  useEffect(() => {
    // The work form sits elsewhere on the page; any submit arms the hand-off.
    const arm = () => armPending();
    document.addEventListener("submit", arm, true);
    return () => document.removeEventListener("submit", arm, true);
  }, []);

  useEffect(() => {
    setPending(files);
  }, [files]);

  // Leaving without creating the work drops the picked photos; armed ones
  // are on their way to the new work's edit page.
  useEffect(
    () => () => {
      if (!isArmed()) clearPending();
    },
    [],
  );

  return (
    <div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif"
        multiple
        hidden
        onChange={(e) => {
          const picked = [...(e.target.files ?? [])];
          e.target.value = "";
          if (picked.length) setFiles((all) => [...all, ...picked]);
        }}
      />
      <Button type="button" variant="ink" onClick={() => input.current?.click()}>
        <ImagePlusIcon aria-hidden />
        {files.length ? "Add more photos" : "Choose photos"}
      </Button>
      <p className="mt-2.5 text-xs leading-relaxed text-graphite/85">
        They upload as soon as you create the work, shrunk to 2560 px. Full-size
        originals can go to the Cinemichi Photos channel on Telegram later.
      </p>

      {files.length > 0 && (
        <ul className="mt-4 border-t border-graphite/20">
          {files.map((f, i) => (
            <li key={`${i}-${f.name}`} className="flex items-center gap-2 border-b border-graphite/20 py-2 text-sm">
              <span className="w-5 shrink-0 text-[11px] tabular-nums text-graphite/80">{String(i + 1).padStart(2, "0")}</span>
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${f.name}`}
                onClick={() => setFiles((all) => all.filter((_, n) => n !== i))}
              >
                <XIcon aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
