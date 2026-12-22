import { Suspense } from "react";
import Link from "next/link";
import { ArrowRightIcon, GalleryHorizontalIcon, PlusIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { canFeature, requireMember } from "@/lib/admin";

export const metadata = { title: "Your works" };

type Row = {
  id: string;
  slug: string;
  title: string;
  kind: "commission" | "collaboration";
  published: boolean;
  updated_at: string;
  assets: { id: string }[];
};

const date = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

async function Notice({
  searchParams,
}: {
  searchParams: PageProps<"/admin">["searchParams"];
}) {
  const params = await searchParams;
  if (!("deleted" in params)) return null;
  return (
    <p
      role="status"
      className="border-b border-border bg-tiffany/35 px-5 py-3 text-sm sm:px-8"
    >
      Work deleted. Its photos stay in Telegram and can be attached to another
      work.
    </p>
  );
}

async function Works() {
  const { supabase, member } = await requireMember();
  const { data, error } = await supabase
    .from("works")
    .select(
      "id, slug, title, kind, published, updated_at, assets:assets!assets_work_id_fkey(id)",
    )
    .eq("member_slug", member.slug)
    .order("updated_at", { ascending: false });
  const works = (data ?? []) as Row[];
  const curator = await canFeature(supabase);
  const published = works.filter((w) => w.published).length;

  return (
    <>
      <header className="grid border-b border-border lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_480px]">
        <div className="flex flex-col justify-end gap-6 px-5 pb-8 pt-10 sm:px-8 sm:pt-14">
          <h1 className="font-brand text-[clamp(2.25rem,6vw,4rem)] leading-[0.95] tracking-[-0.02em]">
            {member.name}&apos;s works
          </h1>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="ink" size="lg">
              <Link href="/admin/works/new">
                <PlusIcon aria-hidden />
                New work
              </Link>
            </Button>
            {curator && (
              <Button asChild variant="secondary" size="lg">
                <Link href="/admin/featured">
                  <GalleryHorizontalIcon aria-hidden />
                  Featured slideshow
                </Link>
              </Button>
            )}
          </div>
        </div>
        <dl className="grid grid-cols-3 content-end gap-4 keep-light bg-tiffany p-5 text-graphite sm:p-6">
          {[
            ["Works", works.length],
            ["Published", published],
            ["Drafts", works.length - published],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-[11px] text-graphite/80">{label}</dt>
              <dd className="mt-1 text-[28px] font-medium tabular-nums">
                {String(value).padStart(2, "0")}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      {error ? (
        <p role="alert" className="px-5 py-16 text-sm sm:px-8">
          Couldn&apos;t load your works. Reload the page to try again.
        </p>
      ) : works.length === 0 ? (
        <div className="px-5 py-20 sm:px-8">
          <p className="font-brand text-2xl">No works yet.</p>
          <p className="mt-2 max-w-[52ch] text-sm text-muted-foreground">
            Create a work first, then post its photos to the Cinemichi Telegram
            channel with the work&apos;s{" "}
            <span className="font-mono">#slug</span> in the caption.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border border-b border-border">
          {works.map((w) => {
            const photos = w.assets.length; // PostgREST aggregates (count) are off by default
            return (
              <li key={w.id}>
                <Link
                  href={`/admin/works/${w.id}`}
                  className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 px-5 py-4 transition-colors hover:bg-tiffany/25 focus-visible:bg-tiffany/25 focus-visible:outline-none sm:grid-cols-[minmax(0,1fr)_9rem_6rem_7rem_auto] sm:px-8"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {w.title}
                    </span>
                    <span className="block truncate font-mono text-xs text-muted-foreground">
                      /works/{w.slug}
                    </span>
                  </span>
                  <span className="hidden text-sm capitalize text-muted-foreground sm:block">
                    {w.kind}
                  </span>
                  <span className="hidden text-sm tabular-nums text-muted-foreground sm:block">
                    {photos} {photos === 1 ? "photo" : "photos"}
                  </span>
                  <span className="hidden text-xs text-muted-foreground sm:block">
                    {date.format(new Date(w.updated_at))}
                  </span>
                  <span className="flex items-center gap-3">
                    <Badge variant={w.published ? "highlight" : "secondary"}>
                      {w.published ? "Published" : "Draft"}
                    </Badge>
                    <ArrowRightIcon
                      aria-hidden
                      className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function WorksSkeleton() {
  return (
    <div
      aria-busy
      className="grid border-b border-border lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_480px]"
    >
      <div className="px-5 pb-8 pt-10 sm:px-8 sm:pt-14">
        <div className="h-14 w-2/3 bg-graphite/[0.07]" />
        <div className="mt-6 h-12 w-36 bg-graphite/[0.07]" />
      </div>
      <div className="min-h-32 bg-tiffany" />
    </div>
  );
}

export default function AdminHome({ searchParams }: PageProps<"/admin">) {
  return (
    <main className="w-full">
      <Suspense fallback={null}>
        <Notice searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<WorksSkeleton />}>
        <Works />
      </Suspense>
    </main>
  );
}
