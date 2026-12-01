"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DefaultSelect } from "@/components/app_inputs/DefaultSelect";

export function StudentDirectoryFilters({ departments, sessions }: { departments: string[]; sessions: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const updateFilter = (key: "department" | "session", value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "all") params.delete(key);
    else params.set(key, value);
    params.delete("page");
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  return (
    <>
      <DefaultSelect
        value={searchParams.get("department") ?? "all"}
        onValueChange={(value) => updateFilter("department", value)}
        className="w-full sm:w-52"
        options={[{ label: "All departments", value: "all" }, ...departments.map((value) => ({ label: value, value }))]}
      />
      <DefaultSelect
        value={searchParams.get("session") ?? "all"}
        onValueChange={(value) => updateFilter("session", value)}
        className="w-full sm:w-52"
        options={[{ label: "All sessions", value: "all" }, ...sessions.map((value) => ({ label: value, value }))]}
      />
    </>
  );
}
