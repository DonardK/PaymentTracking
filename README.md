# Arketimet e Banesave (PWA)

Next.js + Supabase PWA për ndjekjen e pagesave të apartamenteve.

## Konfigurimi

1. Krijoni projekt në Supabase dhe ekzekutoni SQL nga [`supabase/migrations/20250504000000_init.sql`](supabase/migrations/20250504000000_init.sql).
2. Në Authentication, krijoni një përdorues (email/fjalëkalim) për motrën tuaj.
3. Kopjoni `.env.local.example` → `.env.local` dhe plotësoni URL + çelësin anon.

## Import nga Excel

```bash
# provë (nuk shkruan në bazë)
npx tsx scripts/migrate-excel.ts --dry-run

# përdorni service role key në .env.local, pastaj:
npx tsx scripts/migrate-excel.ts --wipe --file="Arketimet Prizren.xlsx"
```

`--wipe` fshin të gjitha `contracts`, `payments`, `installments` (projektet mbeten). Hiqeni nëse dëshironi vetëm shtim.

## Zhvillimi / Build

```bash
npm run dev
npm run build
```

Build përdor `--webpack` sepse `@ducanh2912/next-pwa` shton konfigurim webpack; në Vercel përdorni të njëjtin `npm run build`.

## PWA në iOS

- Hapni sajtin në Safari → Share → **Add to Home Screen**.
- Ikona: `/icons/icon-192.png`, `manifest.json` në `public/`.
