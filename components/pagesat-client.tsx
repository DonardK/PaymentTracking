"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, Calendar, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { markInstallmentPaidAction } from "@/app/actions/records";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatEur } from "@/lib/money";

interface InstallmentItem {
  id: string;
  contractId: string;
  clientName: string;
  contractNumber: string | null;
  projectName: string;
  amount: number;
  amountLabel: string;
  triggerEvent: string | null;
  dueDateRaw: string | null;
  dueDate: string | null;
  daysUntilDue: number | null;
  isOverdue: boolean;
  notes: string | null;
}

const FILTERS = [
  { label: "1 javë", days: 7 },
  { label: "1 muaj", days: 30 },
  { label: "3 muaj", days: 90 },
  { label: "6 muaj", days: 180 },
  { label: "1 vit", days: 365 },
  { label: "Të gjitha", days: Infinity },
] as const;

type FilterKey = (typeof FILTERS)[number]["label"];

function formatDateSq(iso: string | null) {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("sq-AL", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function DueChip({ daysUntilDue, isOverdue }: { daysUntilDue: number | null; isOverdue: boolean }) {
  if (daysUntilDue === null) return null;

  if (isOverdue) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
        <AlertTriangle className="size-3" />
        E vonuar {Math.abs(daysUntilDue)}d
      </span>
    );
  }
  if (daysUntilDue <= 7) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
        <Calendar className="size-3" />
        {daysUntilDue}d
      </span>
    );
  }
  if (daysUntilDue <= 30) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2 py-0.5 text-xs font-semibold text-purple-700">
        <Calendar className="size-3" />
        {daysUntilDue}d
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">
      <Calendar className="size-3" />
      {daysUntilDue}d
    </span>
  );
}

function InstallmentCard({
  item,
  onMarkedPaid,
}: {
  item: InstallmentItem;
  onMarkedPaid: (id: string) => void;
}) {
  const [pending, startTransition] = useTransition();

  function markPaid() {
    startTransition(async () => {
      const res = await markInstallmentPaidAction(item.id, item.contractId);
      if (res.ok) {
        toast.success("Kësti u shënua si i paguar");
        onMarkedPaid(item.id);
      } else {
        toast.error("Gabim", { description: res.error });
      }
    });
  }

  return (
    <Card
      className={cn(
        "border",
        item.isOverdue
          ? "border-red-200 bg-red-50/50"
          : item.daysUntilDue !== null && item.daysUntilDue <= 7
            ? "border-amber-200 bg-amber-50/30"
            : "",
      )}
    >
      <CardContent className="p-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <Link href={`/kontratat/${item.contractId}`} className="hover:underline">
                <p className="font-semibold text-sm truncate">{item.clientName}</p>
              </Link>
              <p className="text-muted-foreground text-xs truncate">
                {item.projectName}
                {item.contractNumber ? ` · ${item.contractNumber}` : ""}
              </p>
            </div>
            <p className="font-bold text-base tabular-nums shrink-0 text-primary">
              {item.amountLabel}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <DueChip daysUntilDue={item.daysUntilDue} isOverdue={item.isOverdue} />
              {item.dueDateRaw && (
                <span className="text-xs text-muted-foreground">{formatDateSq(item.dueDateRaw)}</span>
              )}
              {item.triggerEvent && (
                <span className="text-xs text-muted-foreground italic">{item.triggerEvent}</span>
              )}
            </div>
            <Button
              size="sm"
              variant="outline"
              className="shrink-0 h-8 text-xs gap-1 border-green-200 text-green-700 hover:bg-green-50"
              disabled={pending}
              onClick={markPaid}
            >
              <CheckCircle2 className="size-3.5" />
              {pending ? "…" : "Paguar"}
            </Button>
          </div>

          {item.notes && (
            <p className="text-xs text-muted-foreground border-l-2 border-primary/20 pl-2">{item.notes}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function PagesatClient({ items: initialItems }: { items: InstallmentItem[] }) {
  const router = useRouter();
  const [activeFilter, setActiveFilter] = useState<FilterKey>("1 muaj");
  const [paidIds, setPaidIds] = useState<Set<string>>(new Set());

  const items = useMemo(
    () => initialItems.filter((i) => !paidIds.has(i.id)),
    [initialItems, paidIds],
  );

  const overdue = useMemo(() => items.filter((i) => i.isOverdue), [items]);

  const upcoming = useMemo(() => {
    const filter = FILTERS.find((f) => f.label === activeFilter);
    const maxDays = filter?.days ?? 30;
    return items.filter(
      (i) =>
        !i.isOverdue &&
        (i.daysUntilDue === null
          ? maxDays === Infinity
          : i.daysUntilDue <= maxDays),
    );
  }, [items, activeFilter]);

  const upcomingTotal = useMemo(() => upcoming.reduce((s, i) => s + i.amount, 0), [upcoming]);
  const overdueTotal = useMemo(() => overdue.reduce((s, i) => s + i.amount, 0), [overdue]);

  function handleMarkedPaid(id: string) {
    setPaidIds((prev) => new Set([...prev, id]));
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4 pb-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Pagesat</h1>
        <p className="text-muted-foreground mt-1 text-sm">Këstet dhe detyrimet</p>
      </header>

      {/* Overdue section — always visible */}
      {overdue.length > 0 && (
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-red-700 flex items-center gap-1.5">
              <AlertTriangle className="size-4" />
              Të vonuara ({overdue.length})
            </h2>
            <span className="text-xs font-semibold tabular-nums text-red-700">
              {formatEur(overdueTotal)}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            {overdue.map((item) => (
              <InstallmentCard key={item.id} item={item} onMarkedPaid={handleMarkedPaid} />
            ))}
          </div>
        </section>
      )}

      {/* Filter tabs */}
      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            <Calendar className="size-4" />
            Të ardhshme
          </h2>
          {upcomingTotal > 0 && (
            <span className="text-xs font-semibold tabular-nums text-primary">
              {formatEur(upcomingTotal)}
            </span>
          )}
        </div>

        {/* Period selector */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {FILTERS.map((f) => (
            <button
              key={f.label}
              type="button"
              onClick={() => setActiveFilter(f.label)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                activeFilter === f.label
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted text-muted-foreground hover:bg-muted/80",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {upcoming.length > 0 ? (
        <div className="flex flex-col gap-2">
          {upcoming.map((item) => (
            <InstallmentCard key={item.id} item={item} onMarkedPaid={handleMarkedPaid} />
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground text-center text-sm py-6">
          Nuk ka këste për periudhën e zgjedhur.
        </p>
      )}
    </div>
  );
}
