"use client";

import { useState } from "react";
import { toast } from "sonner";
import { KeyRound, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import PasswordInput from "@/components/app_inputs/password_input";
import { changePasswordAction } from "@/actions/profile-actions";

export function ChangePasswordCard() {
  const [data, setData] = useState({ currentPassword: "", newPassword: "", confirmNewPassword: "" });
  const [saving, setSaving] = useState(false);

  const isFormCompleted =
    data.currentPassword.trim() !== "" && data.newPassword.trim() !== "" && data.confirmNewPassword.trim() !== "";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isFormCompleted) return;

    if (data.newPassword !== data.confirmNewPassword) {
      toast.error("New passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      const result = await changePasswordAction({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });

      if (result.success) {
        toast.success("Password changed successfully.");
        setData({ currentPassword: "", newPassword: "", confirmNewPassword: "" });
      } else {
        toast.error(result.message || "Failed to change password.");
      }
    } catch (error) {
      console.error("Unexpected error while changing password:", error);
      toast.error(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Change Password</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4 sm:max-w-md" onSubmit={handleSubmit}>
          <PasswordInput
            id="currentPassword"
            label="Current Password"
            required
            displayStrength={false}
            displayRequirements={false}
            value={data.currentPassword}
            onChange={(value) => setData({ ...data, currentPassword: value })}
          />
          <PasswordInput
            id="newPassword"
            label="New Password"
            required
            value={data.newPassword}
            onChange={(value) => setData({ ...data, newPassword: value })}
          />
          <PasswordInput
            id="confirmNewPassword"
            label="Confirm New Password"
            required
            displayStrength={false}
            displayRequirements={false}
            value={data.confirmNewPassword}
            onChange={(value) => setData({ ...data, confirmNewPassword: value })}
          />
          <Button type="submit" className="w-fit gap-2" disabled={!isFormCompleted || saving}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
            {saving ? "Updating..." : "Update Password"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
