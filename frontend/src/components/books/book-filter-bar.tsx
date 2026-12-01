"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { DefaultSelect } from "@/components/app_inputs/DefaultSelect";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import type { CategoryResponse } from "@/types/category";

interface BookFilterBarProps {
  categories: CategoryResponse[];
  showMissingFieldFilter?: boolean;
}

const AVAILABILITY_OPTIONS = [
  { label: "All Books", value: "all" },
  { label: "Available Now", value: "available" },
  { label: "Currently Borrowed", value: "borrowed" },
];

export function BookFilterBar({ categories, showMissingFieldFilter = false }: BookFilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const debouncedQuery = useDebouncedValue(query, 400);

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  };

  const updateCategory = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") params.delete("category");
    else params.set("category", value);
    if (value !== "all" && params.get("missing_field") === "category") params.delete("missing_field");
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  };

  const updateMissingField = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") params.delete("missing_field");
    else params.set("missing_field", value);
    if (value === "category") params.delete("category");
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  };

  useEffect(() => {
    if (debouncedQuery === (searchParams.get("q") ?? "")) return;
    updateParam("q", debouncedQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery]);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="relative flex-1 sm:max-w-xs">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search title, ISBN, accession number, author..."
          className="pl-9"
        />
      </div>

      <DefaultSelect
        value={searchParams.get("category") ?? "all"}
        onValueChange={updateCategory}
        placeholder="Category"
        className="w-full sm:w-44"
        options={[{ label: "All Categories", value: "all" }, ...categories.map((c) => ({ label: c.name, value: String(c.id) }))]}
      />

      <DefaultSelect
        value={searchParams.get("availability") ?? "all"}
        onValueChange={(value) => updateParam("availability", value)}
        placeholder="Availability"
        className="w-full sm:w-44"
        options={AVAILABILITY_OPTIONS}
      />

      {showMissingFieldFilter && (
        <DefaultSelect
          value={searchParams.get("missing_field") ?? "all"}
          onValueChange={updateMissingField}
          placeholder="Missing field"
          className="w-full sm:w-52"
          options={[
            { label: "All Fields", value: "all" },
            { label: "ISBN", value: "isbn" },
            { label: "Author", value: "author" },
            { label: "Publisher", value: "publisher" },
            { label: "Category", value: "category" },
            { label: "Edition", value: "edition" },
            { label: "Publication year", value: "publication_year" },
            { label: "Language", value: "language" },
            { label: "Price", value: "price" },
            { label: "Publication place", value: "publication_place" },
            { label: "Call number", value: "call_number" },
            { label: "Shelf number", value: "shelf_number" },
            { label: "Description", value: "description" },
          ]}
        />
      )}
    </div>
  );
}
