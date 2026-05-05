# Arketimet e Banesave (PWA)

Next.js + Supabase PWA për ndjekjen e pagesave të apartamenteve.

## Konfigurimi

1. Krijoni projekt në Supabase dhe ekzekutoni SQL nga [`supabase/migrations/20250504000000_init.sql`](supabase/migrations/20250504000000_init.sql) (dhe migrimet e tjera në [`supabase/migrations/`](supabase/migrations/), nëse duhen).
2. Në Authentication, krijoni një përdorues (email/fjalëkalim).
3. Kopjoni `.env.local.example` → `.env.local` dhe plotësoni `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Për import nga Excel: në Supabase Dashboard → Settings → API, kopjoni **service_role** dhe shtoni në `.env.local` si `SUPABASE_SERVICE_ROLE_KEY=...` (**mos e ekspozoni kurrë në Vercel ose në repo**). Pastaj:

```bash
# provë
npx tsx scripts/migrate-excel.ts --dry-run --file="Arketimet Prizren.xlsx"

# import
npm run migrate:excel -- --wipe --file="Arketimet Prizren.xlsx"
```

Pa `SUPABASE_SERVICE_ROLE_KEY`, importi dështon (duhet për të anashkaluar RLS). `--wipe` fshin `contracts`, `payments`, `installments` (projektet mbeten).

## Zhvillimi / Build

```bash
npm run dev
npm run build
```

Build përdor `--webpack` sepse `@ducanh2912/next-pwa` shton konfigurim webpack; në Vercel përdorni të njëjtin `npm run build`.

## PWA në iOS

- Hapni sajtin në Safari → Share → **Add to Home Screen**.
- Ikona: `/icons/icon-192.png`, `manifest.json` në `public/`.
