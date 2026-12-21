import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Photo } from "@/components/photo";
import { getPublishedWorks, getWork } from "@/lib/data";

// Infrastructure check page only. Replaced in the design phase.

export async function generateStaticParams() {
  const works = await getPublishedWorks();
  // Cache Components needs at least one param at build time; an unknown slug just 404s.
  return works.length ? works.map((w) => ({ slug: w.slug })) : [{ slug: "_" }];
}

export async function generateMetadata({ params }: PageProps<"/works/[slug]">): Promise<Metadata> {
  const work = await getWork((await params).slug);
  return work ? { title: work.title, description: work.summary ?? undefined } : {};
}

export default async function WorkPage({ params }: PageProps<"/works/[slug]">) {
  const work = await getWork((await params).slug);
  if (!work) notFound();

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-16">
      <h1 className="text-2xl font-semibold">{work.title}</h1>
      {work.summary && <p className="mt-3 max-w-prose opacity-80">{work.summary}</p>}
      <div className="mt-10 grid gap-6">
        {work.assets.map((asset, i) => (
          <figure key={asset.id}>
            <Photo asset={asset} sizes="(min-width: 1024px) 976px, 100vw" priority={i === 0} className="h-auto w-full" />
            {asset.caption && <figcaption className="mt-2 text-sm opacity-70">{asset.caption}</figcaption>}
          </figure>
        ))}
      </div>
    </main>
  );
}
