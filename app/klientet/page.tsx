import { createClient } from "@/lib/supabase/server";
import { parseMoney, formatEur } from "@/lib/money";
import { ClientsPageClient } from "@/components/clients-page-client";

export default async function KlientetPage() {
  const supabase = await createClient();

  const { data: contracts, error } = await supabase
    .from("contracts")
    .select("id, client_name, contract_number, total_price, notes, project_id, projects(id, name)")
    .order("client_name");

  if (error) {
    return <p className="text-destructive text-sm">Gabim: {error.message}</p>;
  }

  const ids = (contracts ?? []).map((c) => c.id);
  let paidByContract: Record<string, number> = {};
  if (ids.length > 0) {
    const { data: payments } = await supabase
      .from("payments")
      .select("contract_id, amount")
      .in("contract_id", ids);

    paidByContract = (payments ?? []).reduce<Record<string, number>>((acc, row) => {
      acc[row.contract_id] = (acc[row.contract_id] ?? 0) + parseMoney(row.amount);
      return acc;
    }, {});
  }

  const { data: projects } = await supabase.from("projects").select("id, name").order("name");

  const items = (contracts ?? []).map((c) => {
    const paid = paidByContract[c.id] ?? 0;
    const total = c.total_price != null ? parseMoney(c.total_price) : null;
    const pct = total != null && total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : paid > 0 ? 100 : 0;
    const project = c.projects as { id: string; name: string } | null;
    return {
      id: c.id,
      clientName: c.client_name,
      contractNumber: c.contract_number,
      totalPrice: total,
      notes: c.notes,
      projectId: c.project_id,
      projectName: project?.name ?? "",
      paid,
      pct,
      paidLabel: total != null
        ? `${formatEur(paid)} / ${formatEur(total)}`
        : `${formatEur(paid)} e paguar`,
    };
  });

  return (
    <ClientsPageClient
      items={items}
      projects={projects ?? []}
    />
  );
}
