import { Showcase } from "@/components/showcase";
import { PLACEHOLDER_WORKS } from "@/lib/placeholder-works";

// Sketch: tiles are placeholders until real works from Supabase are wired in (src/lib/data.ts).
export default function Home() {
  return (
    <main className="w-full">
      <Showcase works={PLACEHOLDER_WORKS} />
    </main>
  );
}
