import { createClient } from "@/lib/supabase/server";
import { ProjektetClient } from "@/components/projektet-client";

export default async function ProjectsPage() {
  const supabase = await createClient();

  const [{ data: projects, error }, { data: contracts }] = await Promise.all([
    supabase.from("projects").select("id, name, created_at").order("name"),
    supabase.from("contracts").select("id, project_id"),
  ]);

  if (error) {
    return <p className="text-destructive text-sm">Gabim: {error.message}</p>;
  }

  const clientCountByProject = (contracts ?? []).reduce<Record<string, number>>((acc, c) => {
    acc[c.project_id] = (acc[c.project_id] ?? 0) + 1;
    return acc;
  }, {});

  const items = (projects ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    clientCount: clientCountByProject[p.id] ?? 0,
  }));

  return <ProjektetClient items={items} />;
}
