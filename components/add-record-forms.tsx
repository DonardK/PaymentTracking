"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";

import { createClient } from "@/lib/supabase/client";
import { PAYMENT_METHOD_LABELS, PAYMENT_METHODS } from "@/lib/payment-methods";
import {
  createInstallmentAction,
  createPaymentAction,
  createContractAction,
  createProjectAction,
} from "@/app/actions/records";
import { parseMoney } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

type ContractOption = {
  id: string;
  client_name: string;
  project_id: string;
  projects: { name: string } | null;
};

type ProjectOption = { id: string; name: string };

const positiveMoney = z.preprocess(
  (val) => parseMoney(val as string | number | null | undefined),
  z.number().positive("Shuma duhet të jetë pozitive"),
);

const optionalMoney = z.preprocess(
  (val) => {
    const n = parseMoney(val as string | number | null | undefined);
    return n > 0 ? n : undefined;
  },
  z.number().positive().optional(),
);

const paymentSchema = z.object({
  contractId: z.string().min(1, "Zgjidhni klientin").uuid("Kontrata e pavlefshme"),
  amount: positiveMoney,
  paymentMethod: z.enum(PAYMENT_METHODS),
  paymentDate: z.string().optional(),
  notes: z.string().optional(),
});

const installmentSchema = z.object({
  contractId: z.string().min(1, "Zgjidhni klientin").uuid("Kontrata e pavlefshme"),
  amountExpected: positiveMoney,
  triggerEvent: z.string().optional(),
  dueDate: z.string().optional(),
  notes: z.string().optional(),
});

const clientSchema = z.object({
  projectId: z.string().min(1, "Zgjidhni projektin").uuid("Projekti i pavlefshëm"),
  clientName: z.string().min(1, "Emri i klientit është i detyrueshëm"),
  contractNumber: z.string().optional(),
  totalPrice: optionalMoney,
  notes: z.string().optional(),
});

const projectSchema = z.object({
  name: z.string().min(1, "Emri i projektit është i detyrueshëm"),
});

type Step = "choose" | "payment" | "installment" | "client" | "project";

export function AddRecordForms({
  defaultContractId,
  onSuccess,
}: {
  defaultContractId?: string;
  onSuccess: () => void;
}) {
  const [step, setStep] = useState<Step>("choose");
  const [contracts, setContracts] = useState<ContractOption[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [loadingContracts, setLoadingContracts] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    (async () => {
      const [contractsRes, projectsRes] = await Promise.all([
        supabase.from("contracts").select("id, client_name, project_id, projects(name)").order("client_name"),
        supabase.from("projects").select("id, name").order("name"),
      ]);
      if (contractsRes.error) {
        toast.error("Nuk u ngarkuan kontratat", { description: contractsRes.error.message });
      } else {
        setContracts((contractsRes.data ?? []) as unknown as ContractOption[]);
      }
      if (!projectsRes.error) {
        setProjects(projectsRes.data ?? []);
      }
      setLoadingContracts(false);
    })();
  }, []);

  const contractItems = useMemo(
    () =>
      contracts.map((c) => ({
        ...c,
        label: `${c.client_name} — ${c.projects?.name ?? ""}`.trim(),
      })),
    [contracts],
  );

  const back = () => setStep("choose");

  return (
    <div className="mt-4 flex flex-col gap-4">
      {step === "choose" && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            Zgjidhni llojin e regjistrit.
          </p>
          <Button
            type="button"
            size="lg"
            className="h-auto min-h-14 justify-start px-4 py-4 text-base bg-primary text-primary-foreground"
            onClick={() => setStep("payment")}
          >
            💰 Pagesë e arketuar (bankë / kesh)
          </Button>
          <Button
            type="button"
            size="lg"
            variant="secondary"
            className="h-auto min-h-14 justify-start px-4 py-4 text-base"
            onClick={() => setStep("installment")}
          >
            📅 Këst i ardhshëm (detyrim)
          </Button>
          <Button
            type="button"
            size="lg"
            variant="outline"
            className="h-auto min-h-14 justify-start px-4 py-4 text-base border-primary/30 text-primary hover:bg-primary/5"
            onClick={() => setStep("client")}
          >
            👤 Klient i ri
          </Button>
          <Button
            type="button"
            size="lg"
            variant="outline"
            className="h-auto min-h-14 justify-start px-4 py-4 text-base border-primary/30 text-primary hover:bg-primary/5"
            onClick={() => setStep("project")}
          >
            🏢 Projekt i ri
          </Button>
          <Link
            href="/csv-import"
            className="flex h-14 items-center justify-start rounded-md border border-input bg-background px-4 text-base font-medium hover:bg-muted transition-colors"
            onClick={onSuccess}
          >
            📂 Importo CSV / Excel
          </Link>
        </div>
      )}

      {step === "payment" && (
        <>
          <Button type="button" variant="ghost" className="self-start -mt-2 px-0" onClick={back}>
            ← Mbrapa
          </Button>
          <PaymentForm
            contractItems={contractItems}
            loadingContracts={loadingContracts}
            defaultContractId={defaultContractId}
            onSuccess={onSuccess}
          />
        </>
      )}

      {step === "installment" && (
        <>
          <Button type="button" variant="ghost" className="self-start -mt-2 px-0" onClick={back}>
            ← Mbrapa
          </Button>
          <InstallmentForm
            contractItems={contractItems}
            loadingContracts={loadingContracts}
            defaultContractId={defaultContractId}
            onSuccess={onSuccess}
          />
        </>
      )}

      {step === "client" && (
        <>
          <Button type="button" variant="ghost" className="self-start -mt-2 px-0" onClick={back}>
            ← Mbrapa
          </Button>
          <ClientForm projects={projects} loadingProjects={loadingContracts} onSuccess={onSuccess} />
        </>
      )}

      {step === "project" && (
        <>
          <Button type="button" variant="ghost" className="self-start -mt-2 px-0" onClick={back}>
            ← Mbrapa
          </Button>
          <ProjectForm onSuccess={onSuccess} />
        </>
      )}
    </div>
  );
}

// ─── Payment Form ──────────────────────────────────────────────────────────────

function PaymentForm({
  contractItems,
  loadingContracts,
  defaultContractId,
  onSuccess,
}: {
  contractItems: { id: string; label: string }[];
  loadingContracts: boolean;
  defaultContractId?: string;
  onSuccess: () => void;
}) {
  const form = useForm<z.infer<typeof paymentSchema>>({
    resolver: zodResolver(paymentSchema) as Resolver<z.infer<typeof paymentSchema>>,
    defaultValues: {
      contractId: defaultContractId ?? "",
      amount: undefined as unknown as number,
      paymentMethod: "PCB",
      paymentDate: new Date().toISOString().slice(0, 10),
      notes: "",
    },
  });

  useEffect(() => {
    if (defaultContractId) form.setValue("contractId", defaultContractId);
  }, [defaultContractId, form]);

  async function onSubmit(values: z.infer<typeof paymentSchema>) {
    const res = await createPaymentAction({
      contractId: values.contractId,
      amount: values.amount,
      paymentMethod: values.paymentMethod,
      paymentDate: values.paymentDate || null,
      notes: values.notes || null,
    });
    if (res.ok) {
      toast.success("Pagesa u ruajt");
      onSuccess();
      form.reset({ contractId: defaultContractId ?? "", amount: undefined as unknown as number, paymentMethod: "PCB", paymentDate: new Date().toISOString().slice(0, 10), notes: "" });
    } else {
      toast.error("Gabim", { description: res.error });
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <div className="space-y-2">
        <Label htmlFor="pay-contract">Klienti</Label>
        <Select
          value={form.watch("contractId") || undefined}
          onValueChange={(v) => form.setValue("contractId", (v ?? "") as string, { shouldValidate: true })}
          disabled={loadingContracts}
        >
          <SelectTrigger id="pay-contract" className="w-full">
            <SelectValue placeholder={loadingContracts ? "Duke ngarkuar..." : "Zgjidhni klientin"} />
          </SelectTrigger>
          <SelectContent>
            {contractItems.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {form.formState.errors.contractId && (
          <p className="text-sm text-destructive">{form.formState.errors.contractId.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="pay-amount">Shuma (EUR)</Label>
        <Input id="pay-amount" type="text" inputMode="decimal" autoComplete="off" placeholder="p.sh. 12000 ose 12,000" {...form.register("amount")} />
        {form.formState.errors.amount && (
          <p className="text-sm text-destructive">{form.formState.errors.amount.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label>Banka / mënyra</Label>
        <Select
          value={form.watch("paymentMethod")}
          onValueChange={(v) => form.setValue("paymentMethod", v as z.infer<typeof paymentSchema>["paymentMethod"])}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PAYMENT_METHODS.map((m) => (
              <SelectItem key={m} value={m}>{PAYMENT_METHOD_LABELS[m]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="pay-date">Data e pagesës</Label>
        <Input id="pay-date" type="date" {...form.register("paymentDate")} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="pay-notes">Shënime (opsionale)</Label>
        <Input id="pay-notes" {...form.register("notes")} placeholder="p.sh. R, Teuta Thaqi…" />
      </div>

      <Separator />
      <Button type="submit" disabled={form.formState.isSubmitting} className="w-full">
        {form.formState.isSubmitting ? "Duke ruajtur…" : "Ruaj pagesën"}
      </Button>
    </form>
  );
}

// ─── Installment Form ──────────────────────────────────────────────────────────

function InstallmentForm({
  contractItems,
  loadingContracts,
  defaultContractId,
  onSuccess,
}: {
  contractItems: { id: string; label: string }[];
  loadingContracts: boolean;
  defaultContractId?: string;
  onSuccess: () => void;
}) {
  const form = useForm<z.infer<typeof installmentSchema>>({
    resolver: zodResolver(installmentSchema) as Resolver<z.infer<typeof installmentSchema>>,
    defaultValues: {
      contractId: defaultContractId ?? "",
      amountExpected: undefined as unknown as number,
      triggerEvent: "",
      dueDate: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (defaultContractId) form.setValue("contractId", defaultContractId);
  }, [defaultContractId, form]);

  async function onSubmit(values: z.infer<typeof installmentSchema>) {
    const res = await createInstallmentAction({
      contractId: values.contractId,
      amountExpected: values.amountExpected,
      triggerEvent: values.triggerEvent || null,
      dueDate: values.dueDate || null,
      notes: values.notes || null,
    });
    if (res.ok) {
      toast.success("Kësti u ruajt");
      onSuccess();
      form.reset({ contractId: defaultContractId ?? "", amountExpected: undefined as unknown as number, triggerEvent: "", dueDate: "", notes: "" });
    } else {
      toast.error("Gabim", { description: res.error });
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <div className="space-y-2">
        <Label htmlFor="in-contract">Klienti</Label>
        <Select
          value={form.watch("contractId") || undefined}
          onValueChange={(v) => form.setValue("contractId", (v ?? "") as string, { shouldValidate: true })}
          disabled={loadingContracts}
        >
          <SelectTrigger id="in-contract" className="w-full">
            <SelectValue placeholder={loadingContracts ? "Duke ngarkuar..." : "Zgjidhni klientin"} />
          </SelectTrigger>
          <SelectContent>
            {contractItems.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {form.formState.errors.contractId && (
          <p className="text-sm text-destructive">{form.formState.errors.contractId.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="in-amount">Shuma e pritur (EUR)</Label>
        <Input id="in-amount" type="text" inputMode="decimal" autoComplete="off" placeholder="p.sh. 12000 ose 12,000" {...form.register("amountExpected")} />
        {form.formState.errors.amountExpected && (
          <p className="text-sm text-destructive">{form.formState.errors.amountExpected.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="in-trigger">Ngjarja / afati (opsionale)</Label>
        <Input id="in-trigger" {...form.register("triggerEvent")} placeholder="p.sh. QELSAT, deri me 30.11.2025" />
      </div>

      <div className="space-y-2">
        <Label htmlFor="in-due">Data (nëse e dini)</Label>
        <Input id="in-due" type="date" {...form.register("dueDate")} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="in-notes">Shënime (opsionale)</Label>
        <Input id="in-notes" {...form.register("notes")} />
      </div>

      <Separator />
      <Button type="submit" disabled={form.formState.isSubmitting} className="w-full">
        {form.formState.isSubmitting ? "Duke ruajtur…" : "Ruaj këstin"}
      </Button>
    </form>
  );
}

// ─── Client Form ───────────────────────────────────────────────────────────────

function ClientForm({
  projects,
  loadingProjects,
  onSuccess,
}: {
  projects: ProjectOption[];
  loadingProjects: boolean;
  onSuccess: () => void;
}) {
  const form = useForm<z.infer<typeof clientSchema>>({
    resolver: zodResolver(clientSchema) as Resolver<z.infer<typeof clientSchema>>,
    defaultValues: { projectId: "", clientName: "", contractNumber: "", totalPrice: undefined, notes: "" },
  });

  async function onSubmit(values: z.infer<typeof clientSchema>) {
    const res = await createContractAction({
      projectId: values.projectId,
      clientName: values.clientName,
      contractNumber: values.contractNumber || null,
      totalPrice: values.totalPrice ?? null,
      notes: values.notes || null,
    });
    if (res.ok) {
      toast.success("Klienti u shtua");
      onSuccess();
      form.reset();
    } else {
      toast.error("Gabim", { description: res.error });
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <div className="space-y-2">
        <Label>Projekti</Label>
        <Select
          value={form.watch("projectId") || undefined}
          onValueChange={(v) => form.setValue("projectId", v ?? "", { shouldValidate: true })}
          disabled={loadingProjects}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder={loadingProjects ? "Duke ngarkuar..." : "Zgjidhni projektin"} />
          </SelectTrigger>
          <SelectContent>
            {projects.map((p) => (
              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {form.formState.errors.projectId && (
          <p className="text-sm text-destructive">{form.formState.errors.projectId.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="cl-name">Emri i klientit</Label>
        <Input id="cl-name" {...form.register("clientName")} placeholder="p.sh. Burim Krasniqi" />
        {form.formState.errors.clientName && (
          <p className="text-sm text-destructive">{form.formState.errors.clientName.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="cl-nr">Nr. kontratës (opsionale)</Label>
        <Input id="cl-nr" {...form.register("contractNumber")} placeholder="p.sh. ARK-001" />
      </div>

      <div className="space-y-2">
        <Label htmlFor="cl-price">Çmimi total i kontratës (EUR, opsionale)</Label>
        <Input id="cl-price" type="text" inputMode="decimal" {...form.register("totalPrice")} placeholder="p.sh. 95000" />
      </div>

      <div className="space-y-2">
        <Label htmlFor="cl-notes">Shënime (opsionale)</Label>
        <Input id="cl-notes" {...form.register("notes")} />
      </div>

      <Separator />
      <Button type="submit" disabled={form.formState.isSubmitting} className="w-full">
        {form.formState.isSubmitting ? "Duke ruajtur…" : "Shto klientin"}
      </Button>
    </form>
  );
}

// ─── Project Form ──────────────────────────────────────────────────────────────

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
      form.reset();
    } else {
      toast.error("Gabim", { description: res.error });
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <div className="space-y-2">
        <Label htmlFor="pr-name">Emri i projektit</Label>
        <Input id="pr-name" {...form.register("name")} placeholder="p.sh. Arketimet Prizren" />
        {form.formState.errors.name && (
          <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>
        )}
      </div>

      <Separator />
      <Button type="submit" disabled={form.formState.isSubmitting} className="w-full">
        {form.formState.isSubmitting ? "Duke ruajtur…" : "Shto projektin"}
      </Button>
    </form>
  );
}
