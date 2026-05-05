import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { formatEur, parseMoney } from "@/lib/money";
import { PAYMENT_METHOD_LABELS } from "@/lib/payment-methods";
import { InstallmentRowActions } from "@/components/installment-row-actions";
import type { PaymentMethod } from "@/lib/payment-methods";

function formatDate(d: string | null) {
  if (!d) return "—";
  try {
    return new Intl.DateTimeFormat("sq-AL", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(d));
  } catch {
    return d;
  }
}

export default async function ContractDashboardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: contractId } = await params;
  const supabase = await createClient();

  const { data: contract, error: cErr } = await supabase
    .from("contracts")
    .select("id, client_name, contract_number, total_price, notes, project_id, projects(name)")
    .eq("id", contractId)
    .maybeSingle();

  if (cErr || !contract) {
    notFound();
  }

  const projectName =
    contract.projects && typeof contract.projects === "object" && "name" in contract.projects
      ? (contract.projects as { name: string }).name
      : null;

  const { data: payments, error: pErr } = await supabase
    .from("payments")
    .select("id, amount, payment_method, payment_date, notes")
    .eq("contract_id", contractId)
    .order("payment_date", { ascending: false });

  if (pErr) {
    return <p className="text-destructive text-sm">{pErr.message}</p>;
  }

  const { data: installments, error: iErr } = await supabase
    .from("installments")
    .select("id, amount_expected, trigger_event, due_date, status, notes")
    .eq("contract_id", contractId)
    .order("due_date", { ascending: true });

  if (iErr) {
    return <p className="text-destructive text-sm">{iErr.message}</p>;
  }

  const totalPaid = (payments ?? []).reduce((acc, p) => acc + parseMoney(p.amount), 0);
  const totalPrice =
    contract.total_price != null ? parseMoney(contract.total_price) : null;
  const remaining =
    totalPrice != null ? Math.max(0, totalPrice - totalPaid) : null;
  const progressPct =
    totalPrice != null && totalPrice > 0
      ? Math.min(100, Math.round((totalPaid / totalPrice) * 100))
      : totalPaid > 0
        ? 100
        : 0;

  const pendingInstallments = (installments ?? []).filter((i) => i.status === "PENDING");

  return (
    <div className="flex flex-col gap-6 pb-4">
      <div>
        <div className="flex items-center gap-3">
          <Link
            href="/klientet"
            className="text-primary text-sm font-medium hover:underline"
          >
            ← Klientet
          </Link>
          <span className="text-muted-foreground text-sm">·</span>
          <Link
            href={`/projektet/${contract.project_id}`}
            className="text-muted-foreground text-sm hover:underline"
          >
            {projectName ?? "Projekti"}
          </Link>
        </div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{contract.client_name}</h1>
        {contract.contract_number && (
          <p className="text-muted-foreground mt-1 text-sm">{contract.contract_number}</p>
        )}
        {contract.notes && (
          <p className="text-muted-foreground mt-2 border-l-4 border-primary pl-3 text-sm">
            {contract.notes}
          </p>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Përparimi</CardTitle>
          <CardDescription>
            {totalPrice != null
              ? `${formatEur(totalPaid)} nga ${formatEur(totalPrice)}`
              : `I paguar: ${formatEur(totalPaid)}`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Progress value={progressPct} className="h-3" />
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center rounded-full border-2 border-[color:var(--brand-dark-green)] bg-secondary px-3 py-1 text-sm font-semibold text-[color:var(--brand-dark-green)]">
              Bilanci:{" "}
              {remaining != null ? (
                <span className="ml-1 tabular-nums text-destructive">{formatEur(remaining)}</span>
              ) : (
                <span className="ml-1">Kontrata pa total të fiksuar</span>
              )}
            </span>
          </div>
        </CardContent>
      </Card>

      <section
        aria-labelledby="payments-heading"
      >
        <h2 id="payments-heading" className="mb-2 text-lg font-semibold">
          Pagesat (historiku)
        </h2>
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y">
              {(payments ?? []).length === 0 && (
                <li className="text-muted-foreground p-4 text-sm">Nuk ka pagesa të regjistruara.</li>
              )}
              {(payments ?? []).map((p) => {
                const method = p.payment_method as PaymentMethod;
                const label = PAYMENT_METHOD_LABELS[method] ?? p.payment_method;
                return (
                  <li key={p.id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-semibold">{formatEur(parseMoney(p.amount))}</p>
                      <p className="text-muted-foreground text-sm">
                        {label} · {formatDate(p.payment_date)}
                      </p>
                      {p.notes && (
                        <p className="text-muted-foreground mt-1 text-xs">{p.notes}</p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      </section>

      <Separator />

      <section aria-labelledby="installments-heading">
        <h2 id="installments-heading" className="mb-2 text-lg font-semibold">
          Këstet në pritje
        </h2>
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y">
              {pendingInstallments.length === 0 && (
                <li className="text-muted-foreground p-4 text-sm">Nuk ka këste të hapura.</li>
              )}
              {pendingInstallments.map((i) => (
                <InstallmentRowActions
                  key={i.id}
                  installmentId={i.id}
                  contractId={contractId}
                  amount={formatEur(parseMoney(i.amount_expected))}
                  trigger={i.trigger_event}
                  due={formatDate(i.due_date)}
                  notes={i.notes}
                />
              ))}
            </ul>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
