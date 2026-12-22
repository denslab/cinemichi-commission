"use client";

import { Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Red trash button on the Featured page's photo list. Asks first; the Server Action does the rest. */
export function DeletePhoto({
  action,
  assetId,
  label,
}: {
  action: (form: FormData) => Promise<void>;
  assetId: string;
  label: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (
          !window.confirm(
            `Delete this photo from ${label}? It disappears from the site and this list. The copies in Telegram stay.`,
          )
        ) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="asset_id" value={assetId} />
      <Button
        type="submit"
        size="icon"
        aria-label={`Delete photo from ${label}`}
        className="bg-danger text-white hover:bg-danger/90 focus-visible:ring-danger/40"
      >
        <Trash2Icon aria-hidden />
      </Button>
    </form>
  );
}
