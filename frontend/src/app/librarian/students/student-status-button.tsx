"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setStudentActiveAction } from "./actions";

export function StudentStatusButton({ id, isActive }: { id: number; isActive: boolean }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const toggle = async () => {
    setSaving(true);
    const result = await setStudentActiveAction(id, !isActive);
    setSaving(false);
    if (!result.success) return toast.error(result.message || "Could not update student account.");
    toast.success(isActive ? "Student account deactivated." : "Student account activated.");
    router.refresh();
  };
  return <Button size="sm" variant="outline" disabled={saving} onClick={toggle}>{saving ? "Saving..." : isActive ? "Deactivate" : "Activate"}</Button>;
}
