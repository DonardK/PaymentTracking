import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronRight } from "lucide-react";
import { LogoutButton } from "@/components/logout-button";

export default async function ProjectsPage() {
  const supabase = await createClient();
  const { data: projects, error } = await supabase
    .from("projects")
    .select("id, name")
    .order("name");

  if (error) {
    return (
      <p className="text-destructive text-sm">
        Gabim në leximin e projekteve: {error.message}
      </p>
    );
  }

  if (!projects?.length) {
    return (
      <p className="text-muted-foreground text-sm">
        Nuk ka projekte. Ekzekutoni migrimin SQL në Supabase.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4 pb-4">
      <header className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projektet</h1>
          <p className="text-muted-foreground mt-1 text-sm">Zgjidhni një projekt për të parë klientët</p>
        </div>
        <LogoutButton />
      </header>

      <ul className="flex flex-col gap-3">
        {projects.map((p) => (
          <li key={p.id}>
            <Link href={`/projektet/${p.id}`} className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Card className="transition-colors hover:bg-muted/50">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <div>
                    <CardTitle className="text-lg">{p.name}</CardTitle>
                    <CardDescription>Klientët dhe pagesat</CardDescription>
                  </div>
                  <ChevronRight className="text-muted-foreground size-6 shrink-0" aria-hidden />
                </CardHeader>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
