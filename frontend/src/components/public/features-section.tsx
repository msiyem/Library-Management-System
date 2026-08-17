import { BookOpen, ClipboardList, Search, Users2 } from "lucide-react";

const features = [
  {
    icon: Search,
    title: "Search the Catalog",
    description: "Find books by title, ISBN, author, publisher or category in seconds.",
  },
  {
    icon: BookOpen,
    title: "Track Availability",
    description: "See exactly how many copies of a book are available right now.",
  },
  {
    icon: ClipboardList,
    title: "Borrowing History",
    description: "Students can review everything they've currently and previously borrowed.",
  },
  {
    icon: Users2,
    title: "Built for Librarians",
    description: "Issue and receive books, manage the catalog, and generate quick reports.",
  },
];

export function FeaturesSection() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="grid gap-6 sm:grid-cols-2">
        {features.map((feature) => (
          <div key={feature.title} className="rounded-xl border border-border bg-card p-6">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <feature.icon className="size-5" />
            </div>
            <h3 className="mt-4 font-semibold text-foreground">{feature.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{feature.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
