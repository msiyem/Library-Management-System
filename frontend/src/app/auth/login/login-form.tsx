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
import { ROLE_HOME, APP_NAME } from "@/lib/const";
import { loginAction } from "./actions";

export function LoginForm({ redirectTo }: { redirectTo?: string }) {
  const router = useRouter();
  const [data, setData] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const isFormCompleted = data.email.trim() !== "" && data.password.trim() !== "";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isFormCompleted) return;

    setLoading(true);
    try {
      const result = await loginAction(data);

      if (result.success && result.data) {
        toast.success("Welcome back!");
        const destination = redirectTo || ROLE_HOME[result.data.user.role] || "/";
        router.push(destination);
        router.refresh();
      } else {
        toast.error(result.message || "Failed to log in. Please check your credentials.");
      }
    } catch (error) {
      console.error("Unexpected error while logging in:", error);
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
          <h1 className="text-xl font-semibold tracking-tight">{APP_NAME}</h1>
          <p className="text-sm text-muted-foreground">Log in with your librarian or student account</p>
        </div>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <TextInput
            id="email"
            type="email"
            label="Email"
            placeholder="you@iict.edu"
            required
            value={data.email}
            onChange={(value) => setData({ ...data, email: value })}
          />
          <PasswordInput
            id="password"
            label="Password"
            placeholder="Enter your password"
            required
            displayStrength={false}
            displayRequirements={false}
            value={data.password}
            onChange={(value) => setData({ ...data, password: value })}
          />

          <Button type="submit" className="w-full mt-2" disabled={!isFormCompleted || loading}>
            {loading && <Loader2 className="size-4 animate-spin" />}
            {loading ? "Logging in..." : "Log in"}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
         Don't have any account ?{" "}
          <Link href="/auth/register" className="font-medium text-primary underline-offset-4 hover:underline">
            Register 
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
