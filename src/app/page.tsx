import { Showcase } from "@/components/showcase";
import { isSketch, listWorks } from "@/lib/catalog";

export default async function Home() {
  return (
    <main className="w-full">
      <Showcase works={await listWorks()} sketch={isSketch()} />
    </main>
  );
}
