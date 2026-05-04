"use client";

import { useTransition } from "react";
import { markInstallmentPaidAction } from "@/app/actions/records";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function InstallmentRowActions({
  installmentId,
  contractId,
  amount,
  trigger,
  due,
  notes,
}: {
  installmentId: string;
  contractId: string;
  amount: string;
  trigger: string | null;
  due: string;
  notes: string | null;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <li className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{amount}</p>
        <p className="text-muted-foreground text-sm">
          {trigger || "—"}
          {due && due !== "—" ? ` · ${due}` : ""}
        </p>
        {notes && <p className="text-muted-foreground mt-1 text-xs">{notes}</p>}
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="shrink-0 self-start sm:self-center"
        disabled={pending}
        onClick={() => {
          startTransition(async () => {
            const res = await markInstallmentPaidAction(installmentId, contractId);
            if (res.ok) {
              toast.success("Kësti u shënua si i paguar");
            } else {
              toast.error("Gabim", { description: res.error });
            }
          });
        }}
      >
        Shëno si të paguar
      </Button>
    </li>
  );
}
