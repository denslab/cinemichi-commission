import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { WorkForm } from "@/components/admin/work-form";
import { EMPTY_WORK } from "@/components/admin/work-values";
import { requireMember } from "@/lib/admin";
import { createWork } from "../../actions";

export const metadata = { title: "New work" };

async function NewWork() {
  await requireMember();
  return (
    <WorkForm
      action={createWork}
      initial={EMPTY_WORK}
      submitLabel="Create work"
    />
  );
}

export default function NewWorkPage() {
  return (
    <main className="w-full px-5 pb-20 pt-6 sm:px-8 sm:pt-8">
      <Link
        href="/admin"
        className="inline-flex items-center gap-1.5 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground [&_svg]:size-4"
      >
        <ArrowLeftIcon aria-hidden />
        Your works
      </Link>
      <h1 className="mt-8 font-brand text-[clamp(2rem,5vw,3.25rem)] leading-[0.95] tracking-[-0.02em]">
        New work
      </h1>
      <div className="mt-10 max-w-2xl">
        <Suspense
          fallback={<div aria-busy className="h-96 bg-graphite/[0.05]" />}
        >
          <NewWork />
        </Suspense>
      </div>
    </main>
  );
}
