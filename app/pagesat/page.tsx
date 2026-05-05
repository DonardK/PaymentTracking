import { createClient } from "@/lib/supabase/server";
import { parseMoney, formatEur } from "@/lib/money";
import { PagesatClient } from "@/components/pagesat-client";

export default async function PagesatPage() {
  const supabase = await createClient();

  const { data: installments, error } = await supabase
    .from("installments")
    .select("id, amount_expected, trigger_event, due_date, status, notes, contracts(id, client_name, contract_number, project_id, projects(id, name))")
    .eq("status", "PENDING")
    .order("due_date", { ascending: true, nullsFirst: false });

  if (error) {
    return <p className="text-destructive text-sm">Gabim: {error.message}</p>;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const items = (installments ?? []).map((i) => {
    const contract = i.contracts as {
      id: string;
      client_name: string;
      contract_number: string | null;
      project_id: string;
      projects: { id: string; name: string } | null;
    } | null;

    const dueDateRaw = i.due_date;
    const dueDate = dueDateRaw ? new Date(dueDateRaw) : null;
    if (dueDate) dueDate.setHours(0, 0, 0, 0);

    const isOverdue = dueDate ? dueDate < today : false;
    const daysUntilDue = dueDate ? Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)) : null;

    return {
      id: i.id,
      contractId: contract?.id ?? "",
      clientName: contract?.client_name ?? "—",
      contractNumber: contract?.contract_number ?? null,
      projectName: contract?.projects?.name ?? "—",
      amount: parseMoney(i.amount_expected),
      amountLabel: formatEur(parseMoney(i.amount_expected)),
      triggerEvent: i.trigger_event,
      dueDateRaw,
      dueDate: dueDate ? dueDate.toISOString() : null,
      daysUntilDue,
      isOverdue,
      notes: i.notes,
    };
  });

  return <PagesatClient items={items} />;
}
