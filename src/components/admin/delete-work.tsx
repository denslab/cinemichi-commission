"use client";

import { Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Asks before deleting; the Server Action does the rest. */
export function DeleteWork({
  action,
  title,
}: {
  action: () => Promise<void>;
  title: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (
          !window.confirm(
            `Delete "${title}"? Its photos stay in Telegram, but the work page and its details are gone for good.`,
          )
        ) {
          e.preventDefault();
        }
      }}
    >
      <Button type="submit" variant="outline" size="sm">
        <Trash2Icon aria-hidden />
        Delete work
      </Button>
    </form>
  );
}
