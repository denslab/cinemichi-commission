import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowUpIcon,
  ArrowUpRightIcon,
  ImageIcon,
} from "lucide-react";
import { DeleteWork } from "@/components/admin/delete-work";
import { UploadPhotos } from "@/components/admin/upload-photos";
import { WorkForm } from "@/components/admin/work-form";
import type { WorkFormValues } from "@/components/admin/work-values";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireMember } from "@/lib/admin";
import { renditionUrl } from "@/lib/media/url";
import { deleteWork, moveAsset, setCover, updateWork } from "../../actions";

export const metadata = { title: "Edit work" };

type WorkRow = Omit<
  WorkFormValues,
  "client_name" | "summary" | "shot_on" | "place" | "camera" | "lenses"
> & {
  id: string;
  client_name: string | null;
  summary: string | null;
  shot_on: string | null;
  place: string | null;
  camera: string | null;
  lenses: string[];
  cover_asset_id: string | null;
};

type AssetRow = {
  id: string;
  kind: "image" | "video";
  status: "processing" | "ready" | "failed";
  width: number | null;
  height: number | null;
  variants: { w: number; file_id: string }[];
};

const STATUS: Record<AssetRow["status"], string> = {
  ready: "Ready",
  processing: "Processing",
  failed: "Failed",
};

function Photos({ work, assets }: { work: WorkRow; assets: AssetRow[] }) {
  if (!assets.length) {
    return (
      <p className="text-sm leading-relaxed text-graphite/85">
        No photos yet. Upload them above, or post the full-size files to the
        Cinemichi Photos channel on Telegram with{" "}
        <span className="font-mono">#{work.slug}</span> in the caption.
      </p>
    );
  }
  return (
    <ol className="border-t border-graphite/20">
      {assets.map((a, i) => {
        const thumb = [...a.variants].sort((x, y) => x.w - y.w)[0];
        const isCover = work.cover_asset_id === a.id;
        return (
          <li
            key={a.id}
            className="flex items-center gap-3 border-b border-graphite/20 py-2.5"
          >
            <span className="w-5 text-[11px] tabular-nums text-graphite/80">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="grid size-14 shrink-0 place-items-center overflow-hidden bg-graphite/10">
              {thumb ? (
                // eslint-disable-next-line @next/next/no-img-element -- smallest pre-made rendition, see src/components/photo.tsx
                <img
                  src={renditionUrl(thumb.file_id)}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover"
                />
              ) : (
                <ImageIcon aria-hidden className="size-4 text-graphite/60" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm">
                {a.width && a.height
                  ? `${a.width} × ${a.height}`
                  : a.kind === "video"
                    ? "Video"
                    : "Photo"}
              </span>
              <span className="mt-0.5 flex flex-wrap gap-1.5">
                {a.status !== "ready" && (
                  <Badge variant="secondary">{STATUS[a.status]}</Badge>
                )}
                {isCover && <Badge variant="default">Cover</Badge>}
              </span>
            </span>
            <span className="flex shrink-0 items-center">
              {!isCover && a.status === "ready" && (
                <form action={setCover.bind(null, work.id, a.id)}>
                  <Button type="submit" variant="ghost" size="sm">
                    Set cover
                  </Button>
                </form>
              )}
              <form action={moveAsset.bind(null, work.id, a.id, "up")}>
                <Button
                  type="submit"
                  variant="ghost"
                  size="icon-sm"
                  disabled={i === 0}
                  aria-label={`Move photo ${i + 1} up`}
                >
                  <ArrowUpIcon aria-hidden />
                </Button>
              </form>
              <form action={moveAsset.bind(null, work.id, a.id, "down")}>
                <Button
                  type="submit"
                  variant="ghost"
                  size="icon-sm"
                  disabled={i === assets.length - 1}
                  aria-label={`Move photo ${i + 1} down`}
                >
                  <ArrowDownIcon aria-hidden />
                </Button>
              </form>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

async function EditWork({
  params,
  searchParams,
}: Pick<PageProps<"/admin/works/[id]">, "params" | "searchParams">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const { supabase } = await requireMember();

  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [{ data: work }, { data: assets }] = await Promise.all([
    supabase
      .from("works")
      .select(
        "id, slug, kind, title, client_name, summary, shot_on, place, camera, lenses, published, cover_asset_id",
      )
      .eq("id", id)
      .maybeSingle<WorkRow>(),
    supabase
      .from("assets")
      .select("id, kind, status, width, height, variants")
      .eq("work_id", id)
      .order("sort_order")
      .order("created_at")
      .returns<AssetRow[]>(),
  ]);
  if (!work) notFound();

  const initial: WorkFormValues = {
    title: work.title,
    slug: work.slug,
    kind: work.kind,
    client_name: work.client_name ?? "",
    summary: work.summary ?? "",
    shot_on: work.shot_on ?? "",
    place: work.place ?? "",
    camera: work.camera ?? "",
    lenses: work.lenses.join("\n"),
    published: work.published,
  };

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4 px-5 pb-8 pt-8 sm:px-8">
        <h1 className="font-brand text-[clamp(2rem,5vw,3.25rem)] leading-[0.95] tracking-[-0.02em]">
          {work.title}
        </h1>
        {work.published && (
          <Button asChild variant="outline" size="sm">
            <Link href={`/works/${work.slug}`} target="_blank">
              View on site
              <ArrowUpRightIcon aria-hidden />
            </Link>
          </Button>
        )}
      </header>
      {"saved" in query && (
        <p
          role="status"
          className="border-y border-border bg-tiffany/35 px-5 py-3 text-sm sm:px-8"
        >
          Saved. The site updates within a minute.
        </p>
      )}
      <div className="grid border-t border-border lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_480px]">
        <section aria-label="Details" className="px-5 pb-16 pt-8 sm:px-8">
          <div className="max-w-2xl">
            <WorkForm
              action={updateWork.bind(null, work.id)}
              initial={initial}
              submitLabel="Save changes"
            />
            <div className="mt-12 border-t border-border pt-6">
              <DeleteWork
                action={deleteWork.bind(null, work.id)}
                title={work.title}
              />
            </div>
          </div>
        </section>
        <aside
          id="photos"
          aria-label="Photos"
          className="min-w-0 keep-light bg-tiffany p-5 text-graphite sm:p-6"
        >
          <div className="mb-4 flex items-baseline justify-between text-[11px] text-graphite/80">
            <p>Photos</p>
            <p>{String(assets?.length ?? 0).padStart(2, "0")}</p>
          </div>
          <UploadPhotos endpoint={`/api/admin/works/${work.id}/photos`} />
          <Photos work={work} assets={assets ?? []} />
        </aside>
      </div>
    </>
  );
}

export default function EditWorkPage({
  params,
  searchParams,
}: PageProps<"/admin/works/[id]">) {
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
      <Suspense
        fallback={
          <div aria-busy className="m-5 h-96 bg-graphite/[0.05] sm:m-8" />
        }
      >
        <EditWork params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
