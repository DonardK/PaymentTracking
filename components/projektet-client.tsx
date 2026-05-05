"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { Building2, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";

import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createProjectAction, updateProjectAction, deleteProjectAction } from "@/app/actions/records";

interface ProjectItem {
  id: string;
  name: string;
  clientCount: number;
}

const projectSchema = z.object({
  name: z.string().min(1, "Emri është i detyrueshëm"),
});

export function ProjektetClient({ items }: { items: ProjectItem[] }) {
  const router = useRouter();
  const [showAdd, setShowAdd] = useState(false);
  const [editItem, setEditItem] = useState<ProjectItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<ProjectItem | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleDelete(item: ProjectItem) {
    startTransition(async () => {
      const res = await deleteProjectAction(item.id);
      if (res.ok) {
        toast.success("Projekti u fshi");
        setDeleteItem(null);
        router.refresh();
      } else {
        toast.error("Gabim", { description: res.error });
      }
    });
  }

  return (
    <div className="flex flex-col gap-4 pb-4">
      <header className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Projektet</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {items.length} projekte gjithsej
          </p>
        </div>
        <Button
          size="sm"
          className="gap-1.5 rounded-xl"
          onClick={() => setShowAdd(true)}
        >
          <Plus className="size-4" />
          Shto
        </Button>
      </header>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <Building2 className="size-12 text-muted-foreground/40" />
          <p className="text-muted-foreground text-sm">Nuk ka projekte. Shtoni projektin e parë!</p>
          <Button onClick={() => setShowAdd(true)} className="gap-1.5">
            <Plus className="size-4" />
            Shto projektin e parë
          </Button>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.id} className="flex items-stretch gap-2">
              <Link
                href={`/projektet/${item.id}`}
                className="min-w-0 flex-1 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Card className="h-full transition-colors hover:bg-muted/50">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0">
                    <div className="min-w-0 flex-1">
                      <CardTitle className="text-lg truncate">{item.name}</CardTitle>
                      <CardDescription>
                        {item.clientCount} klientë
                      </CardDescription>
                    </div>
                    <ChevronRight className="text-muted-foreground size-6 shrink-0" aria-hidden />
                  </CardHeader>
                </Card>
              </Link>
              <div className="flex flex-col gap-1.5 justify-center">
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-9 rounded-xl text-muted-foreground hover:text-primary hover:bg-primary/10"
                  onClick={() => setEditItem(item)}
                  aria-label="Ndrysho projektin"
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-9 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  onClick={() => setDeleteItem(item)}
                  aria-label="Fshi projektin"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Add dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle>Shto projekt të ri</DialogTitle>
          </DialogHeader>
          <ProjectForm
            onSuccess={() => { setShowAdd(false); router.refresh(); }}
          />
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editItem} onOpenChange={(o) => !o && setEditItem(null)}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle>Ndrysho projektin</DialogTitle>
          </DialogHeader>
          {editItem && (
            <EditProjectForm
              item={editItem}
              onSuccess={() => { setEditItem(null); router.refresh(); }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirm dialog */}
      <Dialog open={!!deleteItem} onOpenChange={(o) => !o && setDeleteItem(null)}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle>Fshi projektin</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Jeni i sigurt që doni të fshini{" "}
            <strong>{deleteItem?.name}</strong>? Të gjithë klientët, pagesat dhe këstet do të fshihen gjithashtu.
          </p>
          <div className="flex gap-2 mt-2">
            <Button variant="outline" className="flex-1" onClick={() => setDeleteItem(null)}>
              Anulo
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              disabled={isPending}
              onClick={() => deleteItem && handleDelete(deleteItem)}
            >
              {isPending ? "Duke fshirë…" : "Fshi"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProjectForm({ onSuccess }: { onSuccess: () => void }) {
  const form = useForm<z.infer<typeof projectSchema>>({
    resolver: zodResolver(projectSchema) as Resolver<z.infer<typeof projectSchema>>,
    defaultValues: { name: "" },
  });

  async function onSubmit(values: z.infer<typeof projectSchema>) {
    const res = await createProjectAction(values.name);
    if (res.ok) {
      toast.success("Projekti u shtua");
      onSuccess();
    } else {
      toast.error("Gabim", { description: res.error });
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4 mt-2">
      <div className="space-y-2">
        <Label htmlFor="add-proj-name">Emri i projektit</Label>
        <Input id="add-proj-name" {...form.register("name")} placeholder="p.sh. Arketimet Prizren" autoFocus />
        {form.formState.errors.name && (
          <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
        )}
      </div>
      <Separator />
      <Button type="submit" disabled={form.formState.isSubmitting} className="w-full">
        {form.formState.isSubmitting ? "Duke shtuar…" : "Shto projektin"}
      </Button>
    </form>
  );
}

function EditProjectForm({ item, onSuccess }: { item: ProjectItem; onSuccess: () => void }) {
  const form = useForm<z.infer<typeof projectSchema>>({
    resolver: zodResolver(projectSchema) as Resolver<z.infer<typeof projectSchema>>,
    defaultValues: { name: item.name },
  });

  async function onSubmit(values: z.infer<typeof projectSchema>) {
    const res = await updateProjectAction(item.id, values.name);
    if (res.ok) {
      toast.success("Projekti u ndryshua");
      onSuccess();
    } else {
      toast.error("Gabim", { description: res.error });
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4 mt-2">
      <div className="space-y-2">
        <Label htmlFor="edit-proj-name">Emri i projektit</Label>
        <Input id="edit-proj-name" {...form.register("name")} autoFocus />
        {form.formState.errors.name && (
          <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
        )}
      </div>
      <Separator />
      <Button type="submit" disabled={form.formState.isSubmitting} className="w-full">
        {form.formState.isSubmitting ? "Duke ruajtur…" : "Ruaj ndryshimet"}
      </Button>
    </form>
  );
}
