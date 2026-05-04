"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { PaymentMethod } from "@/lib/payment-methods";

export async function createPaymentAction(input: {
  contractId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentDate: string | null;
  notes: string | null;
}) {
  const supabase = await createClient();

  const { error } = await supabase.from("payments").insert({
    contract_id: input.contractId,
    amount: input.amount,
    payment_method: input.paymentMethod,
    payment_date: input.paymentDate,
    notes: input.notes?.trim() ? input.notes.trim() : null,
  });

  if (error) {
    return { ok: false as const, error: error.message };
  }

  revalidatePath("/projektet");
  revalidatePath("/bankat");
  revalidatePath(`/kontratat/${input.contractId}`);
  return { ok: true as const };
}

export async function createInstallmentAction(input: {
  contractId: string;
  amountExpected: number;
  triggerEvent: string | null;
  dueDate: string | null;
  notes: string | null;
}) {
  const supabase = await createClient();

  const { error } = await supabase.from("installments").insert({
    contract_id: input.contractId,
    amount_expected: input.amountExpected,
    trigger_event: input.triggerEvent?.trim() ? input.triggerEvent.trim() : null,
    due_date: input.dueDate,
    status: "PENDING",
    notes: input.notes?.trim() ? input.notes.trim() : null,
  });

  if (error) {
    return { ok: false as const, error: error.message };
  }

  revalidatePath("/projektet");
  revalidatePath(`/kontratat/${input.contractId}`);
  return { ok: true as const };
}

export async function markInstallmentPaidAction(installmentId: string, contractId: string) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("installments")
    .update({ status: "PAID" })
    .eq("id", installmentId);

  if (error) {
    return { ok: false as const, error: error.message };
  }

  revalidatePath(`/kontratat/${contractId}`);
  return { ok: true as const };
}
