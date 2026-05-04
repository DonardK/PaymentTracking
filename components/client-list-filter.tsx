"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { ChevronRight } from "lucide-react";

export function ClientListFilter({
  items,
}: {
  items: { id: string; label: string; sublabel: string; pct: number }[];
}) {
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter((i) => i.label.toLowerCase().includes(s));
  }, [items, q]);

  return (
    <div className="flex flex-col gap-3">
      <Input
        type="search"
        placeholder="Kërko klientin…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Kërko klientin"
        className="rounded-xl"
      />
      <ul className="flex flex-col gap-3">
        {filtered.map((i) => (
          <li key={i.id}>
            <Link
              href={`/kontratat/${i.id}`}
              className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Card className="transition-colors hover:bg-muted/50">
                <CardHeader className="space-y-3">
                  <div className="flex flex-row items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <CardTitle className="truncate text-base">{i.label}</CardTitle>
                      <CardDescription>{i.sublabel}</CardDescription>
                    </div>
                    <ChevronRight className="text-muted-foreground size-6 shrink-0" aria-hidden />
                  </div>
                  <Progress value={i.pct} className="h-2" />
                </CardHeader>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
      {filtered.length === 0 && (
        <p className="text-muted-foreground text-center text-sm">Nuk u gjet asnjë klient.</p>
      )}
    </div>
  );
}
