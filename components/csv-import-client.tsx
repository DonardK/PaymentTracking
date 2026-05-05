"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Upload, FileText, CheckCircle2, AlertCircle, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { importCsvAction, type CsvImportRow } from "@/app/actions/records";
import { parseMoney } from "@/lib/money";

const REQUIRED_COLS = ["projekti", "klienti"] as const;
const COL_MAP: Record<string, keyof CsvImportRow> = {
  projekti: "projectName",
  projekt: "projectName",
  project: "projectName",
  klienti: "clientName",
  emri: "clientName",
  client: "clientName",
  "nr. kontrates": "contractNumber",
  "nr_kontrates": "contractNumber",
  contract_number: "contractNumber",
  "cmimi total": "totalPrice",
  cmimi_total: "totalPrice",
  total_price: "totalPrice",
  total: "totalPrice",
  shuma: "paymentAmount",
  pagesa: "paymentAmount",
  amount: "paymentAmount",
  payment_amount: "paymentAmount",
  metoda: "paymentMethod",
  banka: "paymentMethod",
  payment_method: "paymentMethod",
  "data pageses": "paymentDate",
  data: "paymentDate",
  payment_date: "paymentDate",
  date: "paymentDate",
  shenime: "notes",
  notes: "notes",
};

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  for (const line of lines) {
    const row: string[] = [];
    let col = "";
    let inQuote = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuote && line[i + 1] === '"') { col += '"'; i++; }
        else inQuote = !inQuote;
      } else if (ch === "," && !inQuote) {
        row.push(col.trim());
        col = "";
      } else {
        col += ch;
      }
    }
    row.push(col.trim());
    rows.push(row);
  }
  return rows;
}

function csvToRows(text: string): CsvImportRow[] {
  const table = parseCsv(text);
  if (table.length < 2) return [];

  const headers = table[0].map((h) => h.toLowerCase().replace(/\s+/g, " ").trim());
  const fieldMap: Record<number, keyof CsvImportRow> = {};
  for (const [i, h] of headers.entries()) {
    const field = COL_MAP[h];
    if (field) fieldMap[i] = field;
  }

  return table.slice(1).map((row) => {
    const obj: Partial<CsvImportRow> = {};
    for (const [idxStr, field] of Object.entries(fieldMap)) {
      const idx = Number(idxStr);
      const val = row[idx]?.trim() ?? "";
      if (!val) continue;
      if (field === "totalPrice" || field === "paymentAmount") {
        const n = parseMoney(val);
        if (n > 0) (obj as Record<string, unknown>)[field] = n;
      } else {
        (obj as Record<string, unknown>)[field] = val;
      }
    }
    return obj as CsvImportRow;
  }).filter((r) => r.projectName && r.clientName);
}

function TemplateDownload() {
  function download() {
    const header = "Projekti,Klienti,Nr. Kontrates,Cmimi Total,Shuma,Metoda,Data Pageses,Shenime";
    const example = "Arketimet Prizren,Burim Krasniqi,ARK-001,95000,20000,PCB,2024-01-15,Pagesa e pare";
    const blob = new Blob([header + "\n" + example], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "template-import.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <Button variant="outline" size="sm" className="gap-1.5" onClick={download}>
      <Download className="size-4" />
      Shkarko Template CSV
    </Button>
  );
}

type ImportState = "idle" | "preview" | "importing" | "done";

export function CsvImportClient() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<ImportState>("idle");
  const [rows, setRows] = useState<CsvImportRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<{ imported: number; errors: string[] } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  async function processFile(file: File) {
    setFileName(file.name);
    const text = await file.text();
    const parsed = csvToRows(text);
    if (parsed.length === 0) {
      toast.error("Skedari nuk ka të dhëna të vlefshme ose kolonat nuk u njohën.");
      return;
    }
    setRows(parsed);
    setState("preview");
  }

  async function handleImport() {
    setState("importing");
    const res = await importCsvAction(rows);
    setResult({ imported: res.imported, errors: res.errors });
    setState("done");
    if (res.imported > 0) {
      toast.success(`U importuan ${res.imported} rreshta`);
    }
  }

  function reset() {
    setState("idle");
    setRows([]);
    setFileName("");
    setResult(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Instructions */}
      <Card className="border-purple-100 bg-purple-50/40">
        <CardContent className="p-4 space-y-2">
          <p className="text-sm font-medium text-purple-800">Si të importoni</p>
          <ol className="text-sm text-purple-700 space-y-1 list-decimal list-inside">
            <li>Shkarkoni template-in CSV</li>
            <li>Plotësoni të dhënat (projekti dhe klienti janë të detyrueshëm)</li>
            <li>Ngarkoni skedarin</li>
            <li>Rishikoni të dhënat dhe konfirmoni importin</li>
          </ol>
          <TemplateDownload />
        </CardContent>
      </Card>

      {state === "idle" && (
        <div
          className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center gap-3 text-center transition-colors ${isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/20"}`}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={async (e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files[0];
            if (file) await processFile(file);
          }}
        >
          <Upload className="size-10 text-muted-foreground/40" />
          <div>
            <p className="font-medium text-sm">Tërhiqni skedarin këtu</p>
            <p className="text-xs text-muted-foreground mt-1">ose klikoni për të zgjedhur (.csv)</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => inputRef.current?.click()}
          >
            <FileText className="size-4" />
            Zgjidhni skedarin
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) await processFile(file);
            }}
          />
        </div>
      )}

      {state === "preview" && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="size-4 text-primary" />
              <span className="text-sm font-medium truncate">{fileName}</span>
            </div>
            <span className="text-xs text-muted-foreground shrink-0">{rows.length} rreshta</span>
          </div>

          <div className="overflow-x-auto rounded-xl border">
            <table className="min-w-full text-xs">
              <thead>
                <tr className="bg-muted/50">
                  <th className="px-3 py-2 text-left font-medium">Projekti</th>
                  <th className="px-3 py-2 text-left font-medium">Klienti</th>
                  <th className="px-3 py-2 text-right font-medium">Shuma</th>
                  <th className="px-3 py-2 text-left font-medium">Metoda</th>
                  <th className="px-3 py-2 text-left font-medium">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.slice(0, 10).map((row, i) => (
                  <tr key={i} className="hover:bg-muted/30">
                    <td className="px-3 py-2 max-w-[100px] truncate">{row.projectName}</td>
                    <td className="px-3 py-2 max-w-[120px] truncate">{row.clientName}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{row.paymentAmount ? row.paymentAmount.toLocaleString() : "—"}</td>
                    <td className="px-3 py-2">{row.paymentMethod ?? "—"}</td>
                    <td className="px-3 py-2">{row.paymentDate ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length > 10 && (
              <p className="px-3 py-2 text-xs text-muted-foreground">… dhe {rows.length - 10} rreshta të tjerë</p>
            )}
          </div>

          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={reset}>Anulo</Button>
            <Button className="flex-1 gap-1.5" onClick={handleImport}>
              <Upload className="size-4" />
              Konfirmo importin
            </Button>
          </div>
        </div>
      )}

      {state === "importing" && (
        <div className="flex flex-col items-center gap-3 py-8">
          <div className="size-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="text-sm text-muted-foreground">Duke importuar…</p>
        </div>
      )}

      {state === "done" && result && (
        <div className="flex flex-col gap-4">
          <div className={`rounded-2xl p-4 flex items-start gap-3 ${result.imported > 0 ? "bg-green-50 border border-green-200" : "bg-red-50 border border-red-200"}`}>
            {result.imported > 0 ? (
              <CheckCircle2 className="size-5 text-green-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="size-5 text-red-600 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-medium text-sm">
                {result.imported > 0 ? `U importuan ${result.imported} rreshta me sukses!` : "Asnjë rresht nuk u importua"}
              </p>
              {result.errors.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {result.errors.map((e, i) => (
                    <li key={i} className="text-xs text-red-700">{e}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <Button variant="outline" onClick={reset} className="w-full">
            Importo skedar tjetër
          </Button>
        </div>
      )}
    </div>
  );
}
