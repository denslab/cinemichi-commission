import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRightIcon, LogOutIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireMember } from "@/lib/admin";
import { signOut } from "../login/actions";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false },
};

async function AdminBar() {
  const { member, email } = await requireMember();
  return (
    <>
      <p className="min-w-0 truncate text-xs text-muted-foreground">
        Signed in as{" "}
        <span className="font-medium text-foreground">{member.name}</span>
        {email && <span className="hidden sm:inline"> · {email}</span>}
      </p>
      <div className="flex shrink-0 items-center gap-1">
        <Button asChild variant="ghost" size="sm">
          <Link href="/" target="_blank">
            View site
            <ArrowUpRightIcon aria-hidden />
          </Link>
        </Button>
        <form action={signOut}>
          <Button type="submit" variant="ghost" size="sm">
            <LogOutIcon aria-hidden />
            Sign out
          </Button>
        </form>
      </div>
    </>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex w-full flex-1 flex-col">
      <div className="flex h-11 items-center justify-between gap-4 border-b border-border bg-surface px-5 sm:px-8">
        <Suspense
          fallback={
            <span className="text-xs text-muted-foreground">
              Checking your session…
            </span>
          }
        >
          <AdminBar />
        </Suspense>
      </div>
      {children}
    </div>
  );
}
