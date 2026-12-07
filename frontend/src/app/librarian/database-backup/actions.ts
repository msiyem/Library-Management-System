"use server";

import { private_api_call } from "@/actions/private_api_call";
import type { ActionResult } from "@/types/api";

export interface DatabaseBackup {
  id: number;
  filename: string | null;
  databaseName: string;
  fileSize: number;
  status: "running" | "success" | "failed" | "deleting";
  failureMessage: string | null;
  createdAt: string;
  finishedAt: string | null;
}

export interface DatabaseBackupHistory {
  databaseName: string;
  summary: { totalBackups: number; totalBytes: number; latestSuccessfulAt: string | null };
  backups: DatabaseBackup[];
}

export async function getDatabaseBackupsAction(): Promise<ActionResult<DatabaseBackupHistory>> {
  return private_api_call<DatabaseBackupHistory>({ path: "database-backups", method: "GET" });
}

export async function createDatabaseBackupAction(): Promise<ActionResult<DatabaseBackup>> {
  return private_api_call<DatabaseBackup>({ path: "database-backups", method: "POST" });
}

export async function deleteDatabaseBackupAction(id: number): Promise<ActionResult<null>> {
  return private_api_call<null>({ path: `database-backups/${id}`, method: "DELETE" });
}
