import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export const metadata: Metadata = { title: "Register" };

export default function RegisterPage() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="text-center">
        <h1 className="text-xl font-semibold tracking-tight">Student registration</h1>
        <p className="text-sm text-muted-foreground">Student accounts are created by a librarian. Please contact the library to get access.</p>
      </CardHeader>
      <CardContent>
        <Button asChild className="w-full">
          <Link href="/auth/login">Go to log in</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
