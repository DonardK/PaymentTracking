import { CsvImportClient } from "@/components/csv-import-client";

export default function CsvImportPage() {
  return (
    <div className="flex flex-col gap-5 pb-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Importo CSV</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Ngarkoni të dhëna nga një skedar CSV ose Excel
        </p>
      </header>
      <CsvImportClient />
    </div>
  );
}
