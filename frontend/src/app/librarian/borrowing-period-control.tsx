"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateBorrowingPeriod } from "./actions";

export function BorrowingPeriodControl({ days }: { days: number }) {
  const router = useRouter();
  const [value, setValue] = useState(String(days));
  const [saving, setSaving] = useState(false);
  const save = async () => {
    const number = Number(value);
    if (!Number.isInteger(number) || number < 1 || number > 365) return toast.error("Enter a borrowing period from 1 to 365 days.");
    setSaving(true);
    const result = await updateBorrowingPeriod(number);
    setSaving(false);
    if (!result.success) return toast.error(result.message || "Could not update borrowing period.");
    toast.success("Borrowing period updated.");
    router.refresh();
  };
  return <section className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4"><div className="flex-1"><p className="font-medium">Standard borrowing period</p><p className="text-sm text-muted-foreground">New loans receive a due date this many days after issue.</p></div><Input aria-label="Borrowing period in days" className="w-24" type="number" min={1} max={365} value={value} onChange={(event) => setValue(event.target.value)} /><span className="text-sm text-muted-foreground">days</span><Button onClick={save} disabled={saving}>{saving ? "Saving..." : "Save"}</Button></section>;
}
