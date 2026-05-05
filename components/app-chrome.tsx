"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Building2, Calendar, Plus, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCallback, useState } from "react";
import { AddRecordForms } from "@/components/add-record-forms";

const NAV_ITEMS = [
  { href: "/statistika", icon: BarChart3, label: "Statistika" },
  { href: "/klientet", icon: Users, label: "Klientet" },
  { href: "/pagesat", icon: Calendar, label: "Pagesat" },
  { href: "/projektet", icon: Building2, label: "Projektet" },
] as const;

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
        "flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-semibold tracking-tight transition-colors touch-manipulation select-none min-w-0",
        active
          ? "text-[var(--nav-active)]"
          : "text-[var(--nav-fg)]",
      )}
    >
      <Icon
        className={cn("shrink-0 transition-all", active ? "size-6" : "size-5")}
        aria-hidden
        strokeWidth={active ? 2.5 : 2}
      />
      <span className="truncate leading-none">{label}</span>
    </Link>
  );
}

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const onLogin = pathname.startsWith("/login");

  const contractMatch = pathname.match(/^\/kontratat\/([^/]+)/);
  const klientMatch = pathname.match(/^\/klientet\/([^/]+)/);
  const defaultContractId = contractMatch?.[1] ?? klientMatch?.[1];

  const handleAdded = useCallback(() => {
    setOpen(false);
  }, []);

  if (onLogin) {
    return <>{children}</>;
  }

  const activeRoute = (prefix: string) => pathname.startsWith(prefix);

  return (
    <div className="flex min-h-full flex-col">
      {/* Main content — padding bottom = nav height + safe area */}
      <div
        className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pt-4"
        style={{ paddingBottom: "calc(5rem + env(safe-area-inset-bottom) + 1rem)" }}
      >
        {children}
      </div>

      {/* Floating Action Button — above nav, bottom-right */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          render={
            <Button
              type="button"
              size="icon"
              className={cn(
                "fixed z-50 flex size-14 items-center justify-center rounded-full shadow-2xl",
                "bg-primary text-primary-foreground",
                "border-2 border-white/20",
              )}
              style={{
                bottom: "calc(5.5rem + env(safe-area-inset-bottom))",
                right: "1rem",
              }}
              aria-label="Shto regjistrim të ri"
            />
          }
        >
          <Plus className="size-7" strokeWidth={2.5} />
        </SheetTrigger>
        <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto rounded-t-2xl px-4 pb-8">
          <SheetHeader className="text-left">
            <SheetTitle>Shto regjistër</SheetTitle>
          </SheetHeader>
          <AddRecordForms defaultContractId={defaultContractId} onSuccess={handleAdded} />
        </SheetContent>
      </Sheet>

      {/* Bottom Navigation Bar */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 flex items-stretch border-t border-white/10 bg-[var(--nav-bg)] shadow-[0_-4px_24px_oklch(0.2_0.15_303_/_0.3)]"
        style={{ height: "calc(4.5rem + env(safe-area-inset-bottom))", paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="Navigimi kryesor"
      >
        {NAV_ITEMS.map(({ href, icon, label }) => {
          let active = activeRoute(href);
          // Also highlight Klientet for /kontratat routes
          if (href === "/klientet" && (activeRoute("/kontratat") || activeRoute("/klientet"))) {
            active = true;
          }
          // Also highlight Projektet for /projektet sub-routes but NOT /klientet/kontratat
          if (href === "/projektet" && activeRoute("/projektet")) {
            active = true;
          }
          return (
            <NavLink
              key={href}
              href={href}
              icon={icon}
              label={label}
              active={active}
            />
          );
        })}
      </nav>
    </div>
  );
}
