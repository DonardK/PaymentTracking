import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ClientListFilter } from "@/components/client-list-filter";
import { formatEur, parseMoney } from "@/lib/money";

export default async function ProjectClientsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: projectId } = await params;
  const supabase = await createClient();

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, name")
    .eq("id", projectId)
    .maybeSingle();

  if (projectError || !project) {
    notFound();
  }

  const { data: contracts, error: contractsError } = await supabase
    .from("contracts")
    .select("id, client_name, contract_number, total_price")
    .eq("project_id", projectId)
    .order("client_name");

  if (contractsError || !contracts) {
    return <p className="text-destructive text-sm">{contractsError?.message}</p>;
  }

  const ids = contracts.map((c) => c.id);
  let paidByContract: Record<string, number> = {};
  if (ids.length > 0) {
    const { data: payments } = await supabase
      .from("payments")
      .select("contract_id, amount")
      .in("contract_id", ids);

    paidByContract = (payments ?? []).reduce<Record<string, number>>((acc, row) => {
      const cid = row.contract_id;
      acc[cid] = (acc[cid] ?? 0) + parseMoney(row.amount);
      return acc;
    }, {});
  }

  const items = contracts.map((c) => {
    const paid = paidByContract[c.id] ?? 0;
    const total = c.total_price != null ? parseMoney(c.total_price) : null;
    const pct =
      total != null && total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : paid > 0 ? 100 : 0;
    return {
      id: c.id,
      clientName: c.client_name,
      contractNumber: c.contract_number,
      paid,
      total,
      pct,
    };
  });

  return (
    <div className="flex flex-col gap-4 pb-4">
      <div>
        <Link href="/projektet" className="text-primary text-sm font-medium hover:underline">
          ← Projektet
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{project.name}</h1>
        <p className="text-muted-foreground mt-1 text-sm">Klientët në këtë projekt</p>
      </div>

      <ClientListFilter
        items={items.map((i) => ({
          id: i.id,
          label: `${i.clientName}${i.contractNumber ? ` · ${i.contractNumber}` : ""}`,
          sublabel:
            i.total != null
              ? `${formatEur(i.paid)} / ${formatEur(i.total)}`
              : `${formatEur(i.paid)} e paguar`,
          pct: i.pct,
        }))}
      />
    </div>
  );
}
