import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeftIcon, LockIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { MEMBERS } from "@/lib/members";
import { signInWithGoogle } from "./actions";

export const metadata: Metadata = { title: "Admin sign in" };

/** Google's standard "G" mark, as its sign-in branding guidelines require. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className="size-5">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

const MESSAGES: Record<string, { text: string; alert: boolean }> = {
  "not-member": {
    text: "This Google account isn't on the member list. Sign in with the account Cinemichi registered for you.",
    alert: true,
  },
  oauth: { text: "Google sign-in didn't finish. Try again.", alert: true },
  setup: { text: "Sign-in isn't set up on this server yet.", alert: true },
  "signed-out": { text: "You're signed out.", alert: false },
};

/** Reads ?error= / ?signed-out= inside Suspense, so the rest of the page stays static. */
async function Status({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const params = await searchParams;
  const key =
    typeof params.error === "string"
      ? params.error
      : "signed-out" in params
        ? "signed-out"
        : null;
  const message = key ? MESSAGES[key] : null;
  if (!message) return null;
  return (
    <Alert
      variant={message.alert ? "destructive" : "default"}
      role={message.alert ? "alert" : "status"}
      className="mt-8"
    >
      <AlertDescription>{message.text}</AlertDescription>
    </Alert>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="grid w-full flex-1 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_480px]">
      <section className="flex flex-col px-5 pb-10 pt-6 sm:px-8 sm:pt-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 self-start py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground [&_svg]:size-4"
        >
          <ArrowLeftIcon aria-hidden />
          Back to Commission
        </Link>

        <div className="mt-16 max-w-md sm:mt-24">
          <span className="grid size-10 place-items-center bg-rail text-lychee">
            <LockIcon aria-hidden className="size-4" />
          </span>
          <h1 className="mt-6 font-brand text-[clamp(2.25rem,8vw,4rem)] leading-[0.95] tracking-[-0.02em]">
            Admin sign in
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            For Cinemichi members only. Each member manages the work under their
            own name.
          </p>
          <Suspense fallback={null}>
            <Status searchParams={searchParams} />
          </Suspense>
          <form action={signInWithGoogle}>
            <Button
              type="submit"
              variant="ink"
              size="lg"
              className="mt-8 w-full sm:w-auto"
            >
              <GoogleMark />
              Sign in with Google
            </Button>
          </form>
        </div>
      </section>

      <aside className="border-t border-border keep-light bg-tiffany p-5 text-graphite sm:p-6 lg:border-t-0">
        <div className="flex items-baseline justify-between text-[11px] text-graphite/80">
          <p>Members with access</p>
          <p>{String(MEMBERS.length).padStart(2, "0")}</p>
        </div>
        <ol className="mt-4 border-t border-graphite/20">
          {MEMBERS.map((m, i) => (
            <li
              key={m.slug}
              className="flex items-baseline gap-4 border-b border-graphite/20 py-3"
            >
              <span className="w-5 text-[11px] tabular-nums text-graphite/80">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="text-xl font-medium tracking-[-0.02em]">
                {m.name}
              </span>
            </li>
          ))}
        </ol>
      </aside>
    </main>
  );
}
