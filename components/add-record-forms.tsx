"use client";

import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";

import { createClient } from "@/lib/supabase/client";
import { PAYMENT_METHOD_LABELS, PAYMENT_METHODS } from "@/lib/payment-methods";
import { createInstallmentAction, createPaymentAction } from "@/app/actions/records";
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

const positiveMoney = z.preprocess(
  (val) => parseMoney(val as string | number | null | undefined),
  z.number().positive("Shuma duhet të jetë pozitive"),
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

type Step = "choose" | "payment" | "installment";

export function AddRecordForms({
  defaultContractId,
  onSuccess,
}: {
  defaultContractId?: string;
  onSuccess: () => void;
}) {
  const [step, setStep] = useState<Step>("choose");
  const [contracts, setContracts] = useState<ContractOption[]>([]);
  const [loadingContracts, setLoadingContracts] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    (async () => {
      const { data, error } = await supabase
        .from("contracts")
        .select("id, client_name, project_id, projects(name)")
        .order("client_name");
      if (error) {
        toast.error("Nuk u ngarkuan kontratat", { description: error.message });
        setContracts([]);
      } else {
        setContracts((data ?? []) as unknown as ContractOption[]);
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

  return (
    <div className="mt-4 flex flex-col gap-4">
      {step === "choose" && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            Zgjidhni llojin e regjistrit. Mos përzieni pagesat e arketuara me këstet e
            ardhshëm.
          </p>
          <Button
            type="button"
            size="lg"
            className="h-auto min-h-14 justify-start px-4 py-4 text-base"
            onClick={() => setStep("payment")}
          >
            Pagesë e arketuar (bankë / kesh)
          </Button>
          <Button
            type="button"
            size="lg"
            variant="secondary"
            className="h-auto min-h-14 justify-start px-4 py-4 text-base"
            onClick={() => setStep("installment")}
          >
            Këst i ardhshëm (detyrim)
          </Button>
        </div>
      )}

      {step === "payment" && (
        <>
          <Button type="button" variant="ghost" className="self-start -mt-2 px-0" onClick={() => setStep("choose")}>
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
          <Button type="button" variant="ghost" className="self-start -mt-2 px-0" onClick={() => setStep("choose")}>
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
    </div>
  );
}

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
    if (defaultContractId) {
      form.setValue("contractId", defaultContractId);
    }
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
      form.reset({
        contractId: defaultContractId ?? "",
        amount: undefined as unknown as number,
        paymentMethod: "PCB",
        paymentDate: new Date().toISOString().slice(0, 10),
        notes: "",
      });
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
          onValueChange={(v) =>
            form.setValue("contractId", (v ?? "") as string, { shouldValidate: true })
          }
          disabled={loadingContracts}
        >
          <SelectTrigger id="pay-contract" className="w-full">
            <SelectValue placeholder={loadingContracts ? "Duke ngarkuar..." : "Zgjidhni klientin"} />
          </SelectTrigger>
          <SelectContent>
            {contractItems.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.label}
              </SelectItem>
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
          onValueChange={(v) =>
            form.setValue("paymentMethod", v as z.infer<typeof paymentSchema>["paymentMethod"])
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PAYMENT_METHODS.map((m) => (
              <SelectItem key={m} value={m}>
                {PAYMENT_METHOD_LABELS[m]}
              </SelectItem>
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
    if (defaultContractId) {
      form.setValue("contractId", defaultContractId);
    }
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
      form.reset({
        contractId: defaultContractId ?? "",
        amountExpected: undefined as unknown as number,
        triggerEvent: "",
        dueDate: "",
        notes: "",
      });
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
          onValueChange={(v) =>
            form.setValue("contractId", (v ?? "") as string, { shouldValidate: true })
          }
          disabled={loadingContracts}
        >
          <SelectTrigger id="in-contract" className="w-full">
            <SelectValue placeholder={loadingContracts ? "Duke ngarkuar..." : "Zgjidhni klientin"} />
          </SelectTrigger>
          <SelectContent>
            {contractItems.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.label}
              </SelectItem>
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
        <Input
          id="in-trigger"
          {...form.register("triggerEvent")}
          placeholder="p.sh. QELSAT, deri me 30.11.2025"
        />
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
