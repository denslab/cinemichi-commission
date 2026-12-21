import Link from "next/link";
import { Photo } from "@/components/photo";
import { getPublishedWorks } from "@/lib/data";

// Infrastructure check page only: proves the data and media path end to end.
// Replaced in the design phase.
export default async function Home() {
  const works = await getPublishedWorks();

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-16">
      <h1 className="text-2xl font-semibold">Commission by Cinemichi Production</h1>
      {works.length === 0 ? (
        <p className="mt-4 opacity-70">Belum ada karya yang dipublikasikan.</p>
      ) : (
        <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {works.map((work, i) => (
            <li key={work.id}>
              <Link href={`/works/${work.slug}`} className="block">
                {work.cover && (
                  <Photo
                    asset={work.cover}
                    sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw"
                    priority={i < 3}
                    className="aspect-[4/5] w-full object-cover"
                  />
                )}
                <p className="mt-3 font-medium">{work.title}</p>
                <p className="text-sm opacity-70">{work.kind === "commission" ? "Commission" : "Kolaborasi"}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
