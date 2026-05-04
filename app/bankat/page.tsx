import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from "@/lib/payment-methods";
import { parseMoney, formatEur } from "@/lib/money";

export default async function BanksOverviewPage() {
  const supabase = await createClient();
  const { data: payments, error } = await supabase
    .from("payments")
    .select("amount, payment_method");

  if (error) {
    return <p className="text-destructive text-sm">{error.message}</p>;
  }

  const totals: Record<string, number> = {};
  for (const m of PAYMENT_METHODS) {
    totals[m] = 0;
  }

  for (const row of payments ?? []) {
    const method = row.payment_method as string;
    totals[method] = (totals[method] ?? 0) + parseMoney(row.amount);
  }

  const grand = Object.values(totals).reduce((a, b) => a + b, 0);

  return (
    <div className="flex flex-col gap-4 pb-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Bankat dhe mënyrat</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Shumat e arketuara sipas bankës (të gjitha projektet)
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Totali</CardTitle>
          <CardDescription>{formatEur(grand)}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {PAYMENT_METHODS.map((m) => (
            <div
              key={m}
              className="flex items-center justify-between gap-4 rounded-lg border px-3 py-2"
            >
              <span className="font-medium">{PAYMENT_METHOD_LABELS[m]}</span>
              <span className="tabular-nums">{formatEur(totals[m] ?? 0)}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
