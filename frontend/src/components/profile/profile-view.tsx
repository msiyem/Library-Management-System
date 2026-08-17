import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { ChangePasswordCard } from "./change-password-card";
import { initials, formatDate } from "@/lib/utils";
import type { UserResponse } from "@/types/user";

export function ProfileView({ user }: { user: UserResponse }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <Card className="h-fit">
        <CardContent className="flex flex-col items-center gap-4 py-8">
          <Avatar className="size-20">
            <AvatarFallback className="text-lg">{initials(user.name)}</AvatarFallback>
          </Avatar>
          <div className="text-center">
            <p className="font-medium">{user.name}</p>
            <p className="text-sm text-muted-foreground">{user.email}</p>
            {user.phone && <p className="text-sm text-muted-foreground">{user.phone}</p>}
            <p className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">{user.role}</p>
            <p className="mt-2 text-xs text-muted-foreground">Member since {formatDate(user.createdAt)}</p>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-6">
        <ChangePasswordCard />
      </div>
    </div>
  );
}
