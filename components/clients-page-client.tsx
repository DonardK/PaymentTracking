"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { ChevronRight, Pencil, Trash2, X } from "lucide-react";

import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { parseMoney } from "@/lib/money";
import { updateContractAction, deleteContractAction } from "@/app/actions/records";

interface ClientItem {
  id: string;
  clientName: string;
  contractNumber: string | null;
  totalPrice: number | null;
  notes: string | null;
  projectId: string;
  projectName: string;
  paid: number;
  pct: number;
  paidLabel: string;
}

interface Project {
  id: string;
  name: string;
}

const editSchema = z.object({
  clientName: z.string().min(1, "Emri është i detyrueshëm"),
  contractNumber: z.string().optional(),
  totalPrice: z.preprocess(
    (v) => {
      const n = parseMoney(v as string | number | null | undefined);
      return n > 0 ? n : undefined;
    },
    z.number().positive().optional(),
  ),
  notes: z.string().optional(),
});

export function ClientsPageClient({
  items,
  projects,
}: {
  items: ClientItem[];
  projects: Project[];
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [filterProject, setFilterProject] = useState<string>("all");
  const [editItem, setEditItem] = useState<ClientItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<ClientItem | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items.filter((i) => {
      const matchSearch = !s || i.clientName.toLowerCase().includes(s) || i.contractNumber?.toLowerCase().includes(s) || i.projectName.toLowerCase().includes(s);
      const matchProject = filterProject === "all" || i.projectId === filterProject;
      return matchSearch && matchProject;
    });
  }, [items, q, filterProject]);

  function handleDelete(item: ClientItem) {
    startTransition(async () => {
      const res = await deleteContractAction(item.id);
      if (res.ok) {
        toast.success("Klienti u fshi");
        setDeleteItem(null);
        router.refresh();
      } else {
        toast.error("Gabim", { description: res.error });
      }
    });
  }

  return (
    <div className="flex flex-col gap-4 pb-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Klientet</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {items.length} klientë gjithsej
        </p>
      </header>

      {/* Filters */}
      <div className="flex flex-col gap-2">
        <Input
          type="search"
          placeholder="Kërko klientin, nr. kontratës…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="rounded-xl"
        />
        <Select value={filterProject} onValueChange={(v) => setFilterProject(v ?? "all")}>
          <SelectTrigger className="w-full rounded-xl">
            <SelectValue placeholder="Të gjitha projektet" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Të gjitha projektet</SelectItem>
            {projects.map((p) => (
              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* List */}
      <ul className="flex flex-col gap-3">
        {filtered.map((item) => (
          <li key={item.id} className="flex items-stretch gap-2">
            <Link
              href={`/kontratat/${item.id}`}
              className="min-w-0 flex-1 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Card className="h-full transition-colors hover:bg-muted/50">
                <CardHeader className="space-y-3 pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <CardTitle className="truncate text-base">{item.clientName}</CardTitle>
                      <CardDescription className="truncate">
                        {item.projectName}
                        {item.contractNumber ? ` · ${item.contractNumber}` : ""}
                      </CardDescription>
                      <p className="text-muted-foreground mt-0.5 text-xs tabular-nums">{item.paidLabel}</p>
                    </div>
                    <ChevronRight className="text-muted-foreground size-5 shrink-0 mt-0.5" aria-hidden />
                  </div>
                  <Progress value={item.pct} className="h-1.5" />
                </CardHeader>
              </Card>
            </Link>
            <div className="flex flex-col gap-1.5 justify-center">
              <Button
                size="icon"
                variant="ghost"
                className="size-9 rounded-xl text-muted-foreground hover:text-primary hover:bg-primary/10"
                onClick={() => setEditItem(item)}
                aria-label="Ndrysho klientin"
              >
                <Pencil className="size-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="size-9 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                onClick={() => setDeleteItem(item)}
                aria-label="Fshi klientin"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </li>
        ))}
      </ul>

      {filtered.length === 0 && (
        <p className="text-muted-foreground text-center text-sm py-8">Nuk u gjet asnjë klient.</p>
      )}

      {/* Edit dialog */}
      <Dialog open={!!editItem} onOpenChange={(o) => !o && setEditItem(null)}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle>Ndrysho klientin</DialogTitle>
          </DialogHeader>
          {editItem && (
            <EditClientForm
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
            <DialogTitle>Fshi klientin</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Jeni i sigurt që doni të fshini{" "}
            <strong>{deleteItem?.clientName}</strong>? Të gjitha pagesat dhe këstet do të fshihen gjithashtu.
          </p>
          <div className="flex gap-2 mt-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setDeleteItem(null)}
            >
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

function EditClientForm({
  item,
  onSuccess,
}: {
  item: ClientItem;
  onSuccess: () => void;
}) {
  const form = useForm<z.infer<typeof editSchema>>({
    resolver: zodResolver(editSchema) as Resolver<z.infer<typeof editSchema>>,
    defaultValues: {
      clientName: item.clientName,
      contractNumber: item.contractNumber ?? "",
      totalPrice: item.totalPrice ?? undefined,
      notes: item.notes ?? "",
    },
  });

  async function onSubmit(values: z.infer<typeof editSchema>) {
    const res = await updateContractAction(item.id, {
      clientName: values.clientName,
      contractNumber: values.contractNumber || null,
      totalPrice: values.totalPrice ?? null,
      notes: values.notes || null,
    });
    if (res.ok) {
      toast.success("Klienti u ndryshua");
      onSuccess();
    } else {
      toast.error("Gabim", { description: res.error });
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4 mt-2">
      <div className="space-y-2">
        <Label htmlFor="edit-name">Emri</Label>
        <Input id="edit-name" {...form.register("clientName")} />
        {form.formState.errors.clientName && (
          <p className="text-xs text-destructive">{form.formState.errors.clientName.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="edit-nr">Nr. Kontratës</Label>
        <Input id="edit-nr" {...form.register("contractNumber")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="edit-price">Çmimi total (EUR)</Label>
        <Input id="edit-price" type="text" inputMode="decimal" {...form.register("totalPrice")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="edit-notes">Shënime</Label>
        <Input id="edit-notes" {...form.register("notes")} />
      </div>
      <Separator />
      <Button type="submit" disabled={form.formState.isSubmitting} className="w-full">
        {form.formState.isSubmitting ? "Duke ruajtur…" : "Ruaj ndryshimet"}
      </Button>
    </form>
  );
}
