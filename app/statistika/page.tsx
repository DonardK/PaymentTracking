import { createClient } from "@/lib/supabase/server";
import { parseMoney, formatEur } from "@/lib/money";
import { PAYMENT_METHOD_LABELS } from "@/lib/payment-methods";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, PieChartLegend, type PieSlice } from "@/components/pie-chart";
import { LogoutButton } from "@/components/logout-button";
import { TrendingUp, Users, Building2, AlertCircle, CheckCircle2 } from "lucide-react";

const CHART_COLORS = [
  "#7C3AED", // purple
  "#15803D", // dark green
  "#DC2626", // red
  "#1D4ED8", // blue
  "#B45309", // amber
  "#6D28D9", // violet
  "#047857", // emerald
  "#BE123C", // rose
  "#7E22CE", // purple-dark
  "#166534", // green-dark
];

function StatCard({
  title,
  value,
  sub,
  icon: Icon,
  color,
}: {
  title: string;
  value: string;
  sub?: string;
  icon: typeof TrendingUp;
  color: "purple" | "green" | "red";
}) {
  const colors = {
    purple: "bg-purple-50 text-purple-700 border-purple-100",
    green: "bg-green-50 text-green-700 border-green-100",
    red: "bg-red-50 text-red-700 border-red-100",
  };
  const iconColors = {
    purple: "text-purple-600",
    green: "text-green-600",
    red: "text-red-600",
  };
  return (
    <Card className={`border ${colors[color]}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide opacity-70">{title}</p>
            <p className="mt-1 text-xl font-bold tabular-nums truncate">{value}</p>
            {sub && <p className="mt-0.5 text-xs opacity-60">{sub}</p>}
          </div>
          <Icon className={`size-5 shrink-0 mt-0.5 ${iconColors[color]}`} aria-hidden />
        </div>
      </CardContent>
    </Card>
  );
}

export default async function StatistikaPage() {
  const supabase = await createClient();

  const [
    { data: paymentsRaw },
    { data: contracts },
    { data: installments },
    { data: projects },
  ] = await Promise.all([
    supabase
      .from("payments")
      .select("amount, payment_method, contracts(project_id, projects(id, name))"),
    supabase.from("contracts").select("id, total_price, project_id"),
    supabase.from("installments").select("amount_expected, status"),
    supabase.from("projects").select("id, name"),
  ]);

  // ── Aggregate payments by project ──────────────────────────────────────────
  const projectMap: Record<string, { name: string; amount: number }> = {};
  for (const p of paymentsRaw ?? []) {
    const proj = (p.contracts as { projects: { id: string; name: string } | null } | null)?.projects;
    if (!proj) continue;
    if (!projectMap[proj.id]) projectMap[proj.id] = { name: proj.name, amount: 0 };
    projectMap[proj.id].amount += parseMoney(p.amount);
  }

  // ── Aggregate payments by method ───────────────────────────────────────────
  const methodMap: Record<string, number> = {};
  for (const p of paymentsRaw ?? []) {
    const m = p.payment_method as string;
    methodMap[m] = (methodMap[m] ?? 0) + parseMoney(p.amount);
  }

  // ── Overall stats ──────────────────────────────────────────────────────────
  const totalPaid = (paymentsRaw ?? []).reduce((s, p) => s + parseMoney(p.amount), 0);
  const totalContractValue = (contracts ?? []).reduce((s, c) => s + parseMoney(c.total_price), 0);
  const totalRemaining = Math.max(0, totalContractValue - totalPaid);
  const totalPendingInstallments = (installments ?? [])
    .filter((i) => i.status === "PENDING")
    .reduce((s, i) => s + parseMoney(i.amount_expected), 0);

  const clientCount = contracts?.length ?? 0;
  const projectCount = projects?.length ?? 0;
  const progressPct = totalContractValue > 0
    ? Math.min(100, Math.round((totalPaid / totalContractValue) * 100))
    : 0;

  // ── Build chart data ───────────────────────────────────────────────────────
  const projectSlices: PieSlice[] = Object.values(projectMap)
    .filter((p) => p.amount > 0)
    .sort((a, b) => b.amount - a.amount)
    .map((p, i) => ({
      label: p.name,
      value: p.amount,
      color: CHART_COLORS[i % CHART_COLORS.length],
    }));

  const methodSlices: PieSlice[] = Object.entries(methodMap)
    .filter(([, v]) => v > 0)
    .sort(([, a], [, b]) => b - a)
    .map(([method, amount], i) => ({
      label: PAYMENT_METHOD_LABELS[method as keyof typeof PAYMENT_METHOD_LABELS] ?? method,
      value: amount,
      color: CHART_COLORS[i % CHART_COLORS.length],
    }));

  const paidVsDueSlices: PieSlice[] = [
    { label: "E paguar", value: totalPaid, color: "#15803D" },
    { label: "Mbetur", value: totalRemaining, color: "#DC2626" },
  ].filter((s) => s.value > 0);

  const paidVsPendingSlices: PieSlice[] = [
    { label: "E paguar", value: totalPaid, color: "#15803D" },
    { label: "Këste në pritje", value: totalPendingInstallments, color: "#7C3AED" },
  ].filter((s) => s.value > 0);

  return (
    <div className="flex flex-col gap-5 pb-4">
      <header className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Statistika</h1>
          <p className="text-muted-foreground mt-1 text-sm">Pasqyra e pagesave dhe projekteve</p>
        </div>
        <LogoutButton />
      </header>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard
          title="Gjithsej paguar"
          value={formatEur(totalPaid)}
          sub={`${progressPct}% e plotësuar`}
          icon={TrendingUp}
          color="green"
        />
        <StatCard
          title="Bilanci mbetur"
          value={formatEur(totalRemaining)}
          sub="nga kontratat"
          icon={AlertCircle}
          color="red"
        />
        <StatCard
          title="Klientë"
          value={clientCount.toString()}
          sub={`në ${projectCount} projekte`}
          icon={Users}
          color="purple"
        />
        <StatCard
          title="Këste në pritje"
          value={formatEur(totalPendingInstallments)}
          sub="detyrime aktive"
          icon={CheckCircle2}
          color="purple"
        />
      </div>

      {/* Payments by project */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Pagesat sipas Projektit</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          {projectSlices.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">Nuk ka të dhëna ende.</p>
          ) : (
            <>
              <PieChart data={projectSlices} size={200} innerRadius={55} />
              <div className="w-full">
                <PieChartLegend data={projectSlices} />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Payments by method */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Pagesat sipas Mënyrës</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          {methodSlices.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">Nuk ka të dhëna ende.</p>
          ) : (
            <>
              <PieChart data={methodSlices} size={200} innerRadius={55} />
              <div className="w-full">
                <PieChartLegend data={methodSlices} />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Paid vs remaining (contract value) */}
      {totalContractValue > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Paguar kundrejt Bilancit</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <PieChart data={paidVsDueSlices} size={200} innerRadius={55} />
            <div className="w-full">
              <PieChartLegend data={paidVsDueSlices} />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Paid vs pending installments */}
      {totalPendingInstallments > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Paguar kundrejt Kësteve</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <PieChart data={paidVsPendingSlices} size={200} innerRadius={55} />
            <div className="w-full">
              <PieChartLegend data={paidVsPendingSlices} />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Projects breakdown */}
      {projectSlices.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Detajet sipas Projektit</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y">
              {Object.values(projectMap)
                .sort((a, b) => b.amount - a.amount)
                .map((proj, i) => {
                  const projContracts = contracts?.filter((c) => {
                    const pid = Object.keys(projectMap).find(
                      (k) => projectMap[k].name === proj.name,
                    );
                    return c.project_id === pid;
                  });
                  const projTotal = (projContracts ?? []).reduce(
                    (s, c) => s + parseMoney(c.total_price),
                    0,
                  );
                  const pct = projTotal > 0
                    ? Math.min(100, Math.round((proj.amount / projTotal) * 100))
                    : 0;
                  return (
                    <li key={i} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="inline-block size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                        />
                        <span className="font-medium truncate text-sm">{proj.name}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 text-sm tabular-nums">
                        <span className="text-muted-foreground">{formatEur(proj.amount)}</span>
                        {projTotal > 0 && (
                          <span className="text-xs font-semibold text-green-700 bg-green-50 px-1.5 py-0.5 rounded-full">
                            {pct}%
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
