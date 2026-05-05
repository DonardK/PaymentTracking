"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      toast.error("Hyrja dështoi", { description: error.message });
      return;
    }
    router.push("/statistika");
    router.refresh();
  }

  return (
    <div className="relative mx-auto flex min-h-full w-full max-w-sm flex-1 flex-col justify-center px-6 py-12">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-primary"
        aria-hidden
      />
      <div className="mb-8 space-y-2 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-[color:var(--brand-dark-green)]">
          Arketimet e Banesave
        </h1>
        <p className="text-sm text-[color:var(--brand-dark-green)]/75">Hyni me email dhe fjalëkalim</p>
      </div>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Fjalëkalimi</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Duke hyrë…" : "Hyr"}
        </Button>
      </form>
    </div>
  );
}
