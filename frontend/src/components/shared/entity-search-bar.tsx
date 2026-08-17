"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

interface EntitySearchBarProps {
  placeholder?: string;
  paramKey?: string;
  className?: string;
}

export function EntitySearchBar({
  placeholder = "Search...",
  paramKey = "search",
  className = "max-w-sm",
}: EntitySearchBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get(paramKey) ?? "");
  const debouncedQuery = useDebouncedValue(query, 400);

  useEffect(() => {
    if (debouncedQuery === (searchParams.get(paramKey) ?? "")) return;
    const params = new URLSearchParams(searchParams.toString());
    if (debouncedQuery) {
      params.set(paramKey, debouncedQuery);
    } else {
      params.delete(paramKey);
    }
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery]);

  return (
    <div className={`relative ${className}`}>
      <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={placeholder} className="pl-9" />
    </div>
  );
}
