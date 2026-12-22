"use client";

import { useSyncExternalStore } from "react";
import { MoonIcon } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { THEME_KEY as KEY } from "@/lib/theme";

function subscribe(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
}

const isDark = () => document.documentElement.classList.contains("dark");

/** Dark mode switch beside the lock. Square, like the rest of the site. */
export function ThemeSwitch() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  return (
    <label className="flex h-14 shrink-0 cursor-pointer items-center gap-2 border-l border-border px-3 sm:px-4">
      <MoonIcon aria-hidden className="hidden size-4 text-muted-foreground sm:block" />
      <Switch
        tone="highlight"
        aria-label="Dark mode"
        checked={dark}
        onCheckedChange={(on) => {
          document.documentElement.classList.toggle("dark", on);
          try {
            localStorage.setItem(KEY, on ? "dark" : "light");
          } catch {}
        }}
        className="[&>span]:bg-lychee"
      />
    </label>
  );
}
