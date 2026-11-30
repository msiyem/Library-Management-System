import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";

export function HeroSection() {
  return (
    <section className="relative isolate flex min-h-[560px] items-center overflow-hidden bg-slate-950 sm:min-h-[620px]">
      <Image
        src="/iict.png"
        alt="The IICT campus building surrounded by palm trees"
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover object-center"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/90 via-slate-950/70 to-slate-950/20" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950/45 via-transparent to-slate-950/10" />

      <div className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8 lg:px-12">
        <div className="max-w-3xl text-white">
          <span className="inline-flex -mt-5 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium tracking-wide text-white/90 shadow-sm backdrop-blur-sm sm:text-sm">
            <BookOpen className="size-4 text-sky-300" />
            Institute of Information and Communication Technology
          </span>

          <h1 className="mt-7 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
            Knowledge for
            <span className="block text-sky-300">what comes next.</span>
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-7 text-white/80 sm:text-lg sm:leading-8">
            Discover the IICT Library. Search the collection, check availability, and manage your
            borrowing in one convenient place.
          </p>

          <div className="mt-9 flex flex-wrap gap-3">
            <Button size="lg" className="gap-2 bg-sky-500 text-white shadow-lg shadow-sky-950/25 hover:bg-sky-400" asChild>
              <Link href="/auth/login">
                Log in to the library
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-white/45 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20 hover:text-white"
              asChild
            >
              <Link href="/auth/register">Create an account</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
