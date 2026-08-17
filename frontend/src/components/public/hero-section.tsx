import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-primary/5 to-background">
      <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
          <BookOpen className="size-3.5" />
          Institute of Information and Communication Technology
        </span>

        <h1 className="mt-6 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
          IICT <span className="text-primary">Library</span> Management System
        </h1>

        <p className="mx-auto mt-4 max-w-xl text-balance text-lg text-muted-foreground">
          Search books, track availability, and manage borrowing - built for librarians and
          students alike.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button size="lg" className="gap-2" asChild>
            <Link href="/auth/login">
              Log in
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/auth/register">Create a student account</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
