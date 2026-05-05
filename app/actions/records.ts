"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { PaymentMethod } from "@/lib/payment-methods";

// ─── Payments ────────────────────────────────────────────────────────────────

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

  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/projektet");
  revalidatePath("/bankat");
  revalidatePath("/statistika");
  revalidatePath("/klientet");
  revalidatePath(`/kontratat/${input.contractId}`);
  return { ok: true as const };
}

// ─── Installments ─────────────────────────────────────────────────────────────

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

  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/projektet");
  revalidatePath("/pagesat");
  revalidatePath(`/kontratat/${input.contractId}`);
  return { ok: true as const };
}

export async function markInstallmentPaidAction(installmentId: string, contractId: string) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("installments")
    .update({ status: "PAID" })
    .eq("id", installmentId);

  if (error) return { ok: false as const, error: error.message };

  revalidatePath(`/kontratat/${contractId}`);
  revalidatePath("/pagesat");
  revalidatePath("/statistika");
  return { ok: true as const };
}

// ─── Projects ─────────────────────────────────────────────────────────────────

export async function createProjectAction(name: string) {
  const supabase = await createClient();
  const trimmed = name.trim();
  if (!trimmed) return { ok: false as const, error: "Emri nuk mund të jetë bosh" };

  const { error } = await supabase.from("projects").insert({ name: trimmed });
  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/projektet");
  revalidatePath("/statistika");
  return { ok: true as const };
}

export async function updateProjectAction(id: string, name: string) {
  const supabase = await createClient();
  const trimmed = name.trim();
  if (!trimmed) return { ok: false as const, error: "Emri nuk mund të jetë bosh" };

  const { error } = await supabase.from("projects").update({ name: trimmed }).eq("id", id);
  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/projektet");
  revalidatePath(`/projektet/${id}`);
  revalidatePath("/statistika");
  return { ok: true as const };
}

export async function deleteProjectAction(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/projektet");
  revalidatePath("/statistika");
  return { ok: true as const };
}

// ─── Contracts / Clients ──────────────────────────────────────────────────────

export async function createContractAction(input: {
  projectId: string;
  clientName: string;
  contractNumber?: string | null;
  totalPrice?: number | null;
  notes?: string | null;
}) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contracts")
    .insert({
      project_id: input.projectId,
      client_name: input.clientName.trim(),
      contract_number: input.contractNumber?.trim() || null,
      total_price: input.totalPrice ?? null,
      notes: input.notes?.trim() || null,
    })
    .select("id")
    .single();

  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/klientet");
  revalidatePath(`/projektet/${input.projectId}`);
  revalidatePath("/statistika");
  return { ok: true as const, id: data.id };
}

export async function updateContractAction(
  id: string,
  input: {
    clientName: string;
    contractNumber?: string | null;
    totalPrice?: number | null;
    notes?: string | null;
  },
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("contracts")
    .update({
      client_name: input.clientName.trim(),
      contract_number: input.contractNumber?.trim() || null,
      total_price: input.totalPrice ?? null,
      notes: input.notes?.trim() || null,
    })
    .eq("id", id);

  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/klientet");
  revalidatePath(`/kontratat/${id}`);
  revalidatePath("/statistika");
  return { ok: true as const };
}

export async function deleteContractAction(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("contracts").delete().eq("id", id);
  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/klientet");
  revalidatePath("/statistika");
  return { ok: true as const };
}

// ─── CSV / Bulk Import ────────────────────────────────────────────────────────

export interface CsvImportRow {
  projectName: string;
  clientName: string;
  contractNumber?: string;
  totalPrice?: number;
  paymentAmount?: number;
  paymentMethod?: string;
  paymentDate?: string;
  notes?: string;
}

export async function importCsvAction(rows: CsvImportRow[]) {
  const supabase = await createClient();

  const projectCache: Record<string, string> = {};
  const contractCache: Record<string, string> = {};
  let imported = 0;
  const errors: string[] = [];

  for (const [idx, row] of rows.entries()) {
    const lineLabel = `Rreshti ${idx + 2}`;
    if (!row.projectName?.trim() || !row.clientName?.trim()) {
      errors.push(`${lineLabel}: Projekti dhe klienti janë të detyrueshëm`);
      continue;
    }

    // Resolve project
    const pKey = row.projectName.trim().toLowerCase();
    if (!projectCache[pKey]) {
      const { data: existing } = await supabase
        .from("projects")
        .select("id")
        .ilike("name", row.projectName.trim())
        .maybeSingle();

      if (existing) {
        projectCache[pKey] = existing.id;
      } else {
        const { data: created, error: pErr } = await supabase
          .from("projects")
          .insert({ name: row.projectName.trim() })
          .select("id")
          .single();
        if (pErr) { errors.push(`${lineLabel}: ${pErr.message}`); continue; }
        projectCache[pKey] = created.id;
      }
    }
    const projectId = projectCache[pKey];

    // Resolve contract (client)
    const cKey = `${projectId}::${row.clientName.trim().toLowerCase()}`;
    if (!contractCache[cKey]) {
      const { data: existing } = await supabase
        .from("contracts")
        .select("id")
        .eq("project_id", projectId)
        .ilike("client_name", row.clientName.trim())
        .maybeSingle();

      if (existing) {
        contractCache[cKey] = existing.id;
      } else {
        const { data: created, error: cErr } = await supabase
          .from("contracts")
          .insert({
            project_id: projectId,
            client_name: row.clientName.trim(),
            contract_number: row.contractNumber?.trim() || null,
            total_price: row.totalPrice ?? null,
            notes: row.notes?.trim() || null,
          })
          .select("id")
          .single();
        if (cErr) { errors.push(`${lineLabel}: ${cErr.message}`); continue; }
        contractCache[cKey] = created.id;
      }
    }
    const contractId = contractCache[cKey];

    // Insert payment if provided
    if (row.paymentAmount && row.paymentAmount > 0) {
      const { error: payErr } = await supabase.from("payments").insert({
        contract_id: contractId,
        amount: row.paymentAmount,
        payment_method: row.paymentMethod?.trim() || "KESH",
        payment_date: row.paymentDate || null,
        notes: row.notes?.trim() || null,
      });
      if (payErr) { errors.push(`${lineLabel}: ${payErr.message}`); continue; }
    }

    imported++;
  }

  revalidatePath("/projektet");
  revalidatePath("/klientet");
  revalidatePath("/statistika");
  revalidatePath("/pagesat");

  return { ok: true as const, imported, errors };
}
