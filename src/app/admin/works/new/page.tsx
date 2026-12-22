import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { PickPhotos } from "@/components/admin/pick-photos";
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
    <main className="w-full">
      <div className="px-5 pt-6 sm:px-8 sm:pt-8">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground [&_svg]:size-4"
        >
          <ArrowLeftIcon aria-hidden />
          Your works
        </Link>
      </div>
      <header className="px-5 pb-8 pt-8 sm:px-8">
        <h1 className="font-brand text-[clamp(2rem,5vw,3.25rem)] leading-[0.95] tracking-[-0.02em]">
          New work
        </h1>
      </header>
      {/* Same two columns as the edit page: details, then the Photos panel. */}
      <div className="grid border-t border-border lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_480px]">
        <section aria-label="Details" className="px-5 pb-16 pt-8 sm:px-8">
          <div className="max-w-2xl">
            <Suspense
              fallback={<div aria-busy className="h-96 bg-graphite/[0.05]" />}
            >
              <NewWork />
            </Suspense>
          </div>
        </section>
        <aside
          aria-label="Photos"
          className="order-first min-w-0 keep-light bg-tiffany p-5 text-graphite sm:p-6 lg:order-none"
        >
          <p className="mb-4 text-[11px] text-graphite/80">Photos</p>
          <PickPhotos />
        </aside>
      </div>
    </main>
  );
}
