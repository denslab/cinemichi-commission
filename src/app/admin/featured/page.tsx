import { Suspense } from "react";
import Link from "next/link";
import { ArrowDownIcon, ArrowLeftIcon, ArrowUpIcon, ImageIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { DeletePhoto } from "@/components/admin/delete-photo";
import { FeaturedUpload } from "@/components/admin/featured-upload";
import { MemberPicker } from "@/components/admin/member-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requireCurator } from "@/lib/admin";
import { renditionUrl } from "@/lib/media/url";
import { MEMBERS } from "@/lib/members";
import { cn } from "@/lib/utils";
import { addSlide, deletePhoto, moveSlide, removeSlide, updateSlide } from "./actions";

export const metadata = { title: "Featured" };

type Variant = { w: number; h: number; file_id: string };
type Slide = {
  id: string;
  photographer: string;
  client: string | null;
  asset: { id: string; width: number | null; height: number | null; variants: Variant[] } | null;
};
type Pick = {
  id: string;
  work_id: string | null;
  width: number | null;
  height: number | null;
  variants: Variant[];
  work: { title: string; member_slug: string } | null;
};

const NOTES: Record<string, string> = {
  added: "Added to the slideshow.",
  saved: "Slide saved.",
  removed: "Slide removed. The photo stays in Telegram and in its work.",
  deleted: "Photo deleted. Its copies in Telegram stay.",
  "not-deleted": "That photo wasn't deleted: only photos with no work, or in your own works, can be.",
};

/** Smallest rendition at least `min` wide: enough for a thumbnail. */
function thumb(variants: Variant[], min = 480) {
  const sorted = [...variants].sort((a, b) => a.w - b.w);
  const v = sorted.find((x) => x.w >= min) ?? sorted.at(-1);
  return v ? renditionUrl(v.file_id) : null;
}

function Thumb({ src, className }: { src: string | null; className?: string }) {
  return (
    <span className={cn("grid shrink-0 place-items-center overflow-hidden bg-graphite/10", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- pre-made rendition, see src/components/photo.tsx
        <img src={src} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <ImageIcon aria-hidden className="size-4 text-graphite/60" />
      )}
    </span>
  );
}

async function Note({ searchParams }: { searchParams: PageProps<"/admin/featured">["searchParams"] }) {
  const params = await searchParams;
  const key = Object.keys(NOTES).find((k) => k in params);
  if (!key) return null;
  return (
    <p role="status" className="border-b border-border bg-tiffany/35 px-5 py-3 text-sm sm:px-8">
      {NOTES[key]}
    </p>
  );
}

async function Curator() {
  const { supabase, member } = await requireCurator();
  const [{ data: slideRows }, { data: pickRows }] = await Promise.all([
    supabase
      .from("featured_slides")
      .select("id, photographer, client, asset:assets(id, width, height, variants)")
      .order("sort_order")
      .order("created_at"),
    supabase
      .from("assets")
      .select("id, work_id, width, height, variants, work:works!assets_work_id_fkey(title, member_slug)")
      .eq("status", "ready")
      .eq("kind", "image")
      .order("created_at", { ascending: false }),
  ]);
  const slides = (slideRows ?? []) as unknown as Slide[];
  const taken = new Set(slides.map((s) => s.asset?.id));
  const picks = ((pickRows ?? []) as unknown as Pick[]).filter((p) => !taken.has(p.id));
  const memberName = (slug: string) => MEMBERS.find((m) => m.slug === slug)?.name ?? slug;

  return (
    <>
      <header className="grid border-b border-border lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_480px]">
        <div className="flex flex-col justify-end gap-4 px-5 pb-8 pt-10 sm:px-8 sm:pt-14">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 self-start py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground [&_svg]:size-4"
          >
            <ArrowLeftIcon aria-hidden />
            Your works
          </Link>
          <h1 className="font-brand text-[clamp(2.25rem,6vw,4rem)] leading-[0.95] tracking-[-0.02em]">
            Featured
          </h1>
          <p className="max-w-[56ch] text-sm leading-relaxed text-muted-foreground">
            The portrait slideshow beside the work on the home page. Each slide names its
            photographer and client, without links. Only you can change it.
          </p>
        </div>
        <section aria-labelledby="upload-title" className="keep-light bg-tiffany p-5 text-graphite sm:p-6">
          <h2 id="upload-title" className="text-[11px] text-graphite/80">
            Upload new
          </h2>
          <div className="mt-4">
            <FeaturedUpload />
          </div>
        </section>
      </header>

      <section aria-labelledby="slides-title" className="border-b border-border px-5 py-8 sm:px-8">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="slides-title" className="font-brand text-2xl">
            Slides
          </h2>
          <p className="text-xs tabular-nums text-muted-foreground">
            {String(slides.length).padStart(2, "0")} in the slideshow
          </p>
        </div>
        {slides.length === 0 ? (
          <p className="mt-4 max-w-[56ch] text-sm text-muted-foreground">
            No slides yet, so the home page shows an empty frame. Upload a photo or add one
            from the photos below.
          </p>
        ) : (
          <ol className="mt-5 divide-y divide-border border-y border-border">
            {slides.map((s, i) => (
              <li key={s.id} className="flex flex-wrap items-end gap-x-4 gap-y-3 py-4 sm:flex-nowrap">
                <span className="w-5 self-center text-[11px] tabular-nums text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <Thumb src={s.asset ? thumb(s.asset.variants) : null} className="aspect-[4/5] w-16" />
                <form action={updateSlide} className="order-last grid min-w-0 basis-full gap-3 sm:order-none sm:flex-1 sm:basis-auto sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:items-end">
                  <input type="hidden" name="id" value={s.id} />
                  <div className="grid gap-1.5">
                    <Label htmlFor={`p-${s.id}`}>Photographer</Label>
                    <MemberPicker id={`p-${s.id}`} name="photographer" defaultValue={s.photographer} />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor={`c-${s.id}`}>Client</Label>
                    <Input
                      id={`c-${s.id}`}
                      name="client"
                      defaultValue={s.client ?? ""}
                      placeholder="Instagram username, no @"
                      maxLength={120}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                    />
                  </div>
                  <Button type="submit" variant="secondary">
                    Save
                  </Button>
                </form>
                <div className="ml-auto flex items-center gap-1 self-center sm:ml-0 sm:self-end">
                  {[
                    { dir: "up", label: "Move earlier", Icon: ArrowUpIcon, off: i === 0 },
                    { dir: "down", label: "Move later", Icon: ArrowDownIcon, off: i === slides.length - 1 },
                  ].map(({ dir, label, Icon, off }) => (
                    <form key={dir} action={moveSlide}>
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="dir" value={dir} />
                      <Button type="submit" variant="ghost" size="icon" disabled={off} aria-label={label}>
                        <Icon aria-hidden />
                      </Button>
                    </form>
                  ))}
                  <form action={removeSlide}>
                    <input type="hidden" name="id" value={s.id} />
                    <Button type="submit" variant="ghost" size="icon" aria-label="Remove from slideshow">
                      <Trash2Icon aria-hidden />
                    </Button>
                  </form>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby="pick-title" className="px-5 py-8 sm:px-8">
        <h2 id="pick-title" className="font-brand text-2xl">
          Add from photos
        </h2>
        <p className="mt-2 max-w-[56ch] text-sm text-muted-foreground">
          Every ready photo, whoever&apos;s work it is. Adding one credits its work&apos;s
          member and client; change them above after.
        </p>
        {picks.length === 0 ? (
          <p className="mt-6 text-sm text-muted-foreground">Every photo is already in the slideshow.</p>
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
            {picks.map((p) => (
              <li key={p.id} className="border border-border bg-card">
                <Thumb src={thumb(p.variants)} className="aspect-[4/5] w-full" />
                <div className="flex items-center gap-2 p-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{p.work?.title ?? "No work"}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {p.work ? memberName(p.work.member_slug) : "Featured upload"}
                      {p.width && p.height ? ` · ${p.width}×${p.height}` : ""}
                    </span>
                  </span>
                  <div className="flex shrink-0 gap-1">
                    <form action={addSlide}>
                      <input type="hidden" name="asset_id" value={p.id} />
                      <Button type="submit" variant="ink" size="icon" aria-label={`Add ${p.work?.title ?? "photo"} to the slideshow`}>
                        <PlusIcon aria-hidden />
                      </Button>
                    </form>
                    {/* Only photos that are the curator's to remove: no work, or their own work. */}
                    {(!p.work_id || p.work?.member_slug === member.slug) && (
                      <DeletePhoto
                        action={deletePhoto}
                        assetId={p.id}
                        label={p.work ? `"${p.work.title}"` : "the featured uploads"}
                      />
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function FeaturedPage({ searchParams }: PageProps<"/admin/featured">) {
  return (
    <main className="w-full flex-1">
      <Suspense fallback={null}>
        <Note searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<p className="px-5 py-16 text-sm text-muted-foreground sm:px-8">Loading…</p>}>
        <Curator />
      </Suspense>
    </main>
  );
}
