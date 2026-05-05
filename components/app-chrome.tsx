"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Landmark, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCallback, useState } from "react";
import { AddRecordForms } from "@/components/add-record-forms";

function NavLink({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: typeof Building2;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors",
        active ? "text-[var(--nav-active)]" : "text-white/80",
      )}
    >
      <Icon className="size-6" aria-hidden />
      {label}
    </Link>
  );
}

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const onLogin = pathname.startsWith("/login");

  const contractMatch = pathname.match(/^\/kontratat\/([^/]+)/);
  const defaultContractId = contractMatch?.[1];

  const handleAdded = useCallback(() => {
    setOpen(false);
  }, []);

  if (onLogin) {
    return <>{children}</>;
  }

  const projektActive =
    pathname.startsWith("/projektet") || pathname.startsWith("/kontratat");

  return (
    <div className="flex min-h-full flex-col">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
        {children}
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          render={
            <Button
              type="button"
              size="icon"
              className={cn(
                "fixed z-50 flex size-16 items-center justify-center rounded-full border-4 border-[var(--fab-ring)] shadow-xl",
                "bg-primary text-primary-foreground",
                "bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2",
              )}
              aria-label="Shto regjistrim të ri"
            />
          }
        >
          <Plus className="size-9" strokeWidth={2.5} />
        </SheetTrigger>
        <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto rounded-t-2xl px-4 pb-8">
          <SheetHeader className="text-left">
            <SheetTitle>Shto regjistër</SheetTitle>
          </SheetHeader>
          <AddRecordForms defaultContractId={defaultContractId} onSuccess={handleAdded} />
        </SheetContent>
      </Sheet>

      <nav
        className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-stretch border-t border-white/10 bg-[var(--nav-bg)] text-[var(--nav-fg)] pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_24px_oklch(0.25_0.08_155_/_0.25)]"
        aria-label="Navigimi kryesor"
      >
        <NavLink
          href="/projektet"
          icon={Building2}
          label="Projektet"
          active={projektActive}
        />
        <div className="flex w-14 shrink-0 items-center justify-center" aria-hidden />
        <NavLink href="/bankat" icon={Landmark} label="Bankat" active={pathname.startsWith("/bankat")} />
      </nav>
    </div>
  );
}
