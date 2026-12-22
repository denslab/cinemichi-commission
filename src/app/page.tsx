import { Showcase } from "@/components/showcase";
import { featuredSlides, isSketch, listWorks } from "@/lib/catalog";

export default async function Home() {
  return (
    <main className="w-full">
      <Showcase
        works={await listWorks()}
        featured={await featuredSlides()}
        sketch={isSketch()}
      />
    </main>
  );
}
