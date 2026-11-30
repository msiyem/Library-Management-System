"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createStudentAction, type CreateStudentInput } from "./actions";

const EMPTY_FORM: CreateStudentInput = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  registrationNo: "",
  session: "",
  department: "",
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddStudentDialog({ open, onOpenChange }: Props) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const close = (nextOpen: boolean) => {
    if (!nextOpen && !saving) setForm(EMPTY_FORM);
    onOpenChange(nextOpen);
  };

  const update = (key: keyof CreateStudentInput, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = { ...form, email: form.email.trim().toLowerCase() };
    if (!payload.department) {
      toast.error("Please select a department.");
      return;
    }
    if (payload.password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    setSaving(true);
    try {
      const result = await createStudentAction(payload);
      if (!result.success) {
        toast.error(result.message || "Could not create student account.");
        return;
      }
      toast.success("Student account created.");
      setForm(EMPTY_FORM);
      onOpenChange(false);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create student account.");
    } finally {
      setSaving(false);
    }
  };

  const fields: Array<{ key: keyof CreateStudentInput; label: string; type?: string; autoComplete?: string }> = [
    { key: "firstName", label: "First Name", autoComplete: "given-name" },
    { key: "lastName", label: "Last Name", autoComplete: "family-name" },
    { key: "email", label: "Email", type: "email", autoComplete: "email" },
    { key: "password", label: "Password", type: "password", autoComplete: "new-password" },
    { key: "registrationNo", label: "Registration No." },
    { key: "session", label: "Session" },
  ];

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add Individual Student</DialogTitle>
          <DialogDescription>Enter the student details. All fields are required.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map(({ key, label, type = "text", autoComplete }) => (
              <div className="space-y-2" key={key}>
                <Label htmlFor={`student-${key}`}>{label}<span className="text-destructive"> *</span></Label>
                <Input
                  id={`student-${key}`}
                  type={type}
                  autoComplete={autoComplete}
                  required
                  maxLength={key === "firstName" || key === "lastName" ? 74 : key === "email" ? 150 : 100}
                  minLength={key === "password" ? 6 : 1}
                  value={form[key]}
                  onChange={(event) => update(key, event.target.value)}
                  disabled={saving}
                />
              </div>
            ))}
            <div className="space-y-2">
              <Label htmlFor="student-department">Department<span className="text-destructive"> *</span></Label>
              <Select value={form.department} onValueChange={(value) => update("department", value)}>
                <SelectTrigger id="student-department" className="w-full" disabled={saving}>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SWE">SWE</SelectItem>
                  <SelectItem value="CSE">CSE</SelectItem>
                  <SelectItem value="EEE">EEE</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => close(false)} disabled={saving}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}
              {saving ? "Creating…" : "Create Student"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AddStudentButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" className="gap-1.5" onClick={() => setOpen(true)}>
        <UserPlus className="size-4" /> Add Individual Student
      </Button>
      <AddStudentDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
