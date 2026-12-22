"use client";

import { THEME_SCRIPT } from "@/lib/theme";

/**
 * A plain inline script, first in <head>: the browser runs it while parsing,
 * before it draws anything. Not next/script: its "beforeInteractive" only
 * queues inline code for Next's runtime, which lands after the first paint.
 * On the client it renders as inert text, since React never runs scripts it
 * creates there and warns about them; the server's copy has already run.
 */
export function ThemeScript() {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }}
    />
  );
}
