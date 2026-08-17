"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { DefaultSelect } from "@/components/app_inputs/DefaultSelect";

interface StatusFilterSelectProps {
  options: { label: string; value: string }[];
  paramKey?: string;
  className?: string;
}

export function StatusFilterSelect({ options, paramKey = "status", className = "w-full sm:w-52" }: StatusFilterSelectProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "all") {
      params.delete(paramKey);
    } else {
      params.set(paramKey, value);
    }
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <DefaultSelect
      value={searchParams.get(paramKey) ?? "all"}
      onValueChange={handleChange}
      className={className}
      options={options}
    />
  );
}
