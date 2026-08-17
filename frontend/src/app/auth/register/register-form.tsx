"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BookMarked, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import TextInput from "@/components/app_inputs/text_input";
import PasswordInput from "@/components/app_inputs/password_input";
import { APP_NAME } from "@/lib/const";
import { registerAction } from "./actions";

export function RegisterForm() {
  const router = useRouter();
  const [data, setData] = useState({ name: "", email: "", phone: "", password: "", confirmPassword: "" });
  const [loading, setLoading] = useState(false);

  const isFormCompleted =
    data.name.trim() !== "" && data.email.trim() !== "" && data.password.trim() !== "" && data.confirmPassword.trim() !== "";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isFormCompleted) return;

    if (data.password !== data.confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const result = await registerAction(data);

      if (result.success && result.data) {
        toast.success("Account created successfully!");
        router.push("/student");
        router.refresh();
      } else {
        toast.error(result.message || "Failed to create account. Please try again.");
      }
    } catch (error) {
      console.error("Unexpected error while registering:", error);
      toast.error(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="space-y-4 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10">
          <BookMarked className="size-6 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Create a student account</h1>
          <p className="text-sm text-muted-foreground">Register to search books and track your borrowing at {APP_NAME}</p>
        </div>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <TextInput
            id="name"
            label="Full Name"
            required
            value={data.name}
            onChange={(value) => setData({ ...data, name: value })}
          />
          <TextInput
            id="email"
            type="email"
            label="Email"
            placeholder="you@iict.edu"
            required
            value={data.email}
            onChange={(value) => setData({ ...data, email: value })}
          />
          <TextInput
            id="phone"
            type="tel"
            label="Phone Number"
            placeholder="Optional"
            value={data.phone}
            onChange={(value) => setData({ ...data, phone: value })}
          />
          <PasswordInput
            id="password"
            label="Password"
            required
            value={data.password}
            onChange={(value) => setData({ ...data, password: value })}
          />
          <PasswordInput
            id="confirmPassword"
            label="Confirm Password"
            required
            displayStrength={false}
            displayRequirements={false}
            value={data.confirmPassword}
            onChange={(value) => setData({ ...data, confirmPassword: value })}
          />

          <Button type="submit" className="mt-2 w-full" disabled={!isFormCompleted || loading}>
            {loading && <Loader2 className="size-4 animate-spin" />}
            {loading ? "Creating account..." : "Create account"}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/auth/login" className="font-medium text-primary underline-offset-4 hover:underline">
            Log in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
