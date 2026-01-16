import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getUser } from '@/lib/supabase/server';

export default async function Home() {
  const user = await getUser();

  // If user is logged in, redirect to feed
  if (user) {
    redirect('/feed');
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background">
      <main className="flex flex-col items-center gap-8 text-center px-4">
        {/* Logo */}
        <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-brand-primary">
          <span className="text-3xl font-bold text-brand-primary-foreground">N</span>
        </div>

        {/* Headline */}
        <div className="space-y-4">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            High-Signal Knowledge
          </h1>
          <p className="mx-auto max-w-md text-lg text-muted-foreground">
            A curation platform for Finance, Tech, and Geopolitics. Capture, organize, and
            broadcast valuable insights.
          </p>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col gap-4 sm:flex-row">
          <Link
            href="/signup"
            className="inline-flex h-12 items-center justify-center rounded-lg bg-brand-primary px-8 text-sm font-medium text-brand-primary-foreground transition-colors hover:opacity-90"
          >
            Get Started
          </Link>
          <Link
            href="/login"
            className="inline-flex h-12 items-center justify-center rounded-lg border border-input bg-background px-8 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            Sign In
          </Link>
        </div>

        {/* Features preview */}
        <div className="mt-8 grid gap-4 text-left sm:grid-cols-3">
          <div className="rounded-lg border bg-card p-4">
            <h3 className="font-semibold">Capture</h3>
            <p className="text-sm text-muted-foreground">
              Save charts, tweets, and YouTube clips with one click.
            </p>
          </div>
          <div className="rounded-lg border bg-card p-4">
            <h3 className="font-semibold">Organize</h3>
            <p className="text-sm text-muted-foreground">
              Tag and sort into collections for easy retrieval.
            </p>
          </div>
          <div className="rounded-lg border bg-card p-4">
            <h3 className="font-semibold">Broadcast</h3>
            <p className="text-sm text-muted-foreground">
              Share insights with your community instantly.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
