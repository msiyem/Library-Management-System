"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import TextInput from "@/components/app_inputs/text_input";
import { ActionResult } from "@/types/api";

export interface SimpleEntity {
  id: number;
  name: string;
}

interface SimpleEntityManagerProps<T extends SimpleEntity, TInput extends { name: string }> {
  entities: T[];
  entityLabel: string;
  secondaryField: { key: string; label: string; textArea?: boolean };
  createAction: (input: TInput) => Promise<ActionResult<T>>;
  updateAction: (id: number, input: TInput) => Promise<ActionResult<T>>;
  deleteAction: (id: number) => Promise<ActionResult<null>>;
}

export function SimpleEntityManager<T extends SimpleEntity, TInput extends { name: string }>({
  entities,
  entityLabel,
  secondaryField,
  createAction,
  updateAction,
  deleteAction,
}: SimpleEntityManagerProps<T, TInput>) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [form, setForm] = useState({ name: "", secondary: "" });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<T | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: "", secondary: "" });
    setDialogOpen(true);
  };

  const openEdit = (entity: T) => {
    setEditing(entity);
    setForm({ name: entity.name, secondary: ((entity as Record<string, unknown>)[secondaryField.key] as string) ?? "" });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("Name is required.");
      return;
    }
    setSaving(true);
    try {
      const payload = { name: form.name.trim(), [secondaryField.key]: form.secondary.trim() || undefined } as TInput;
      const result = editing ? await updateAction(editing.id, payload) : await createAction(payload);

      if (result.success) {
        toast.success(`${entityLabel} ${editing ? "updated" : "created"} successfully.`);
        setDialogOpen(false);
        router.refresh();
      } else {
        toast.error(result.message || `Failed to ${editing ? "update" : "create"} ${entityLabel.toLowerCase()}.`);
      }
    } catch (error) {
      console.error(`Unexpected error while saving ${entityLabel.toLowerCase()}:`, error);
      toast.error(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await deleteAction(deleteTarget.id);
      if (result.success) {
        toast.success(`${entityLabel} deleted.`);
        setDeleteTarget(null);
        router.refresh();
      } else {
        toast.error(result.message || `Failed to delete ${entityLabel.toLowerCase()}.`);
      }
    } catch (error) {
      console.error(`Unexpected error while deleting ${entityLabel.toLowerCase()}:`, error);
      toast.error(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button className="gap-1.5" onClick={openCreate}>
          <Plus className="size-4" />
          Add {entityLabel}
        </Button>
      </div>

      {entities.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          No {entityLabel.toLowerCase()}s yet. Add your first one to get started.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>{secondaryField.label}</TableHead>
                <TableHead className="w-28 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entities.map((entity) => (
                <TableRow key={entity.id}>
                  <TableCell className="font-medium">{entity.name}</TableCell>
                  <TableCell className="max-w-md truncate text-muted-foreground">
                    {String((entity as unknown as Record<string, unknown>)[secondaryField.key] || "-")}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="size-8" onClick={() => openEdit(entity)}>
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(entity)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${entityLabel}` : `Add ${entityLabel}`}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <TextInput
              id="entity-name"
              label="Name"
              required
              value={form.name}
              onChange={(value) => setForm({ ...form, name: value })}
            />
            <TextInput
              id="entity-secondary"
              label={secondaryField.label}
              textArea={secondaryField.textArea}
              value={form.secondary}
              onChange={(value) => setForm({ ...form, secondary: value })}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {saving ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        variant="destructive"
        title={`Delete ${entityLabel.toLowerCase()}?`}
        description={`This will permanently remove "${deleteTarget?.name}". This action cannot be undone.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
