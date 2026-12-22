"use client";

import { useState } from "react";
import { ChevronDownIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { fieldBase } from "@/components/ui/input";
import { MEMBERS, type MemberSlug } from "@/lib/members";
import { cn } from "@/lib/utils";

/**
 * Pick a member, on the Dens-UI Dropdown Menu (the site's one dropdown). Works
 * in a plain <form> through a hidden input, and controlled through onChange.
 */
export function MemberPicker({
  id,
  name,
  defaultValue = MEMBERS[0].slug,
  value: controlled,
  onChange,
}: {
  id: string;
  name?: string;
  defaultValue?: string;
  value?: string;
  onChange?: (slug: MemberSlug) => void;
}) {
  const [own, setOwn] = useState(defaultValue);
  const value = controlled ?? own;
  const current = MEMBERS.find((m) => m.slug === value) ?? MEMBERS[0];

  return (
    <>
      {name && <input type="hidden" name={name} value={current.slug} />}
      <DropdownMenu>
        <DropdownMenuTrigger
          id={id}
          className={cn(
            fieldBase,
            "flex h-10 items-center justify-between gap-2 px-3.5 text-left data-[state=open]:border-ring",
          )}
        >
          <span className="truncate">{current.name}</span>
          <ChevronDownIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-(--radix-dropdown-menu-trigger-width) min-w-40">
          {MEMBERS.map((m) => (
            <DropdownMenuCheckboxItem
              key={m.slug}
              checked={m.slug === current.slug}
              onSelect={() => {
                setOwn(m.slug);
                onChange?.(m.slug);
              }}
            >
              {m.name}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
