/**
 * Import legacy Excel (Arketimet Prizren.xlsx) into Supabase.
 *
 * Prerequisites:
 *   - Run supabase/migrations SQL on your project.
 *   - .env.local with NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
 *
 * Usage:
 *   npx tsx scripts/migrate-excel.ts [--wipe] [--dry-run] [--file="Arketimet Prizren.xlsx"]
 */

import * as fs from "node:fs";
import * as path from "node:path";

import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as XLSX from "xlsx";

import type { Database } from "../lib/database.types";
import { parseMoneyString } from "../lib/money";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

type PaymentRow = Database["public"]["Tables"]["payments"]["Insert"];
type InstallmentRow = Database["public"]["Tables"]["installments"]["Insert"];

const args = new Set(process.argv.slice(2));
const WIPE = args.has("--wipe");
const DRY = args.has("--dry-run");
const fileArg = process.argv.find((a) => a.startsWith("--file="));
const FILE = fileArg
  ? fileArg.split("=", 2)[1]!.replace(/^"|"$/g, "")
  : process.env.EXCEL_PATH || "Arketimet Prizren.xlsx";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!DRY && (!url || !serviceKey)) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase =
  url && serviceKey
    ? createClient<Database>(url, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

function toStr(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string") return v.trim();
  if (typeof v === "number") return String(v);
  return String(v).trim();
}

function toNum(v: unknown): number | null {
  if (v == null || v === "") return null;
  if (typeof v === "number" && Number.isFinite(v)) return v;
  const s = toStr(v);
  if (!s) return null;
  const n = parseMoneyString(s.replace(/\s/g, ""));
  return Number.isFinite(n) ? n : null;
}

function parseDdMmYyyy(cell: unknown): string | null {
  if (cell == null || cell === "") return null;
  if (cell instanceof Date && !Number.isNaN(cell.getTime())) {
    return cell.toISOString().slice(0, 10);
  }
  const s = toStr(cell).replace(/\.$/, "");
  const m = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{2,4})/);
  if (!m) return null;
  let y = Number.parseInt(m[3]!, 10);
  if (m[3]!.length === 2) y += y >= 70 ? 1900 : 2000;
  const mo = m[2]!.padStart(2, "0");
  const d = m[1]!.padStart(2, "0");
  return `${String(y).padStart(4, "0")}-${mo}-${d}`;
}

function parseTotalContract(cell: unknown): { price: number | null; notes: string | null } {
  const raw = toStr(cell);
  if (!raw) return { price: null, notes: null };
  const leading = raw.match(/^[\d.,\s]+/);
  const numericPart = leading ? leading[0].replace(/\s/g, "") : "";
  const n = numericPart ? parseMoneyString(numericPart) : Number.NaN;
  const price = Number.isFinite(n) ? n : null;
  const hasExtraText = /[^\d.,\s]/.test(raw);
  const notes = hasExtraText || (price == null && raw.length > 0) ? raw : null;
  return { price, notes };
}

function normalizeProjectName(sheetName: string): string {
  return sheetName.trim().replace(/\s+/g, " ").toUpperCase();
}

function normalizePaymentMethod(bankaRaw: unknown): PaymentRow["payment_method"] | null {
  const s = toStr(bankaRaw).toUpperCase();
  if (!s) return null;
  if (s.includes("PCB")) return "PCB";
  if (s.includes("NLB")) return "NLB";
  if (s.includes("BKT")) return "BKT";
  if (s.includes("KESH")) return "KESH";
  if (s.includes("KOMPENZIM") || s.includes("BMW")) return "KOMPENZIM";
  return null;
}

function isHeaderRow(row: unknown[] | undefined): boolean {
  if (!row?.length) return false;
  const c0 = toStr(row[0]).toLowerCase();
  return c0.includes("te arketu") || c0.includes("pagesa");
}

function isTotalsRow(row: unknown[] | undefined, width: number): boolean {
  if (!row?.length) return false;
  let matches = 0;
  let blocks = 0;
  for (let k = 0; 4 * k + 2 < width; k += 1) {
    blocks += 1;
    const base = 4 * k;
    const bankCell = row[base + 1];
    const totalCell = row[base + 2];
    const bankEmpty = bankCell == null || toStr(bankCell) === "";
    const totalNum = toNum(totalCell);
    if (bankEmpty && totalNum != null && totalNum > 0) {
      matches += 1;
    }
  }
  // Avoid treating the header row as a totals row
  const looksLikeHeader = toStr(row[0]).toLowerCase().includes("te arketu");
  if (looksLikeHeader) return false;
  return matches >= Math.max(2, Math.min(3, blocks));
}

type BlockReport = {
  clients: number;
  payments: number;
  installments: number;
  skippedRows: number;
};

async function wipeData(): Promise<void> {
  if (!supabase) return;
  const sentinel = "00000000-0000-0000-0000-000000000000";
  const tables = ["installments", "payments", "contracts"] as const;
  for (const t of tables) {
    const { error } = await supabase.from(t).delete().neq("id", sentinel);
    if (error) throw new Error(`${t}: ${error.message}`);
  }
}

function padRows(matrix: unknown[][], minCols: number): unknown[][] {
  return matrix.map((row) => {
    const r = [...row];
    while (r.length < minCols) r.push(null);
    return r;
  });
}

function isBlankRow(row: unknown[]): boolean {
  return row.every((c) => c == null || toStr(c) === "");
}

async function insertPayment(contractId: string, row: PaymentRow): Promise<boolean> {
  if (DRY) return true;
  if (!supabase) return true;
  const { error } = await supabase.from("payments").insert(row);
  if (error) {
    console.error("payment insert", error.message, row);
    return false;
  }
  return true;
}

async function insertInstallment(contractId: string, row: InstallmentRow): Promise<boolean> {
  if (DRY) return true;
  if (!supabase) return true;
  const { error } = await supabase.from("installments").insert(row);
  if (error) {
    console.error("installment insert", error.message, row);
    return false;
  }
  return true;
}

async function main() {
  const fp = path.resolve(process.cwd(), FILE);
  if (!fs.existsSync(fp)) {
    console.error(`File not found: ${fp}`);
    process.exit(1);
  }

  const workbook = XLSX.readFile(fp, { type: "binary", cellDates: true });
  console.log("Sheets:", workbook.SheetNames.join(", "));

  if (!DRY && WIPE) {
    console.log("Wiping installments, payments, contracts…");
    await wipeData();
  }

  const report: Record<string, BlockReport> = {};
  const projectCache = new Map<string, string>();

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;

    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: null,
      raw: false,
    });

    const width = Math.max(0, ...matrix.map((r) => r.length));
    const rows = padRows(matrix, width);

    const projectName = normalizeProjectName(sheetName);
    if (!report[projectName]) {
      report[projectName] = { clients: 0, payments: 0, installments: 0, skippedRows: 0 };
    }

    let pid = projectCache.get(projectName);
    if (!DRY && !pid && supabase) {
      const { data, error } = await supabase
        .from("projects")
        .select("id")
        .ilike("name", projectName)
        .maybeSingle();
      if (error) throw error;
      if (!data?.id) {
        console.warn(`No project matching sheet "${sheetName}" (${projectName}). Skipping sheet.`);
        continue;
      }
      pid = data.id;
      projectCache.set(projectName, pid);
    }

    if (DRY && !pid) {
      pid = "00000000-0000-0000-0000-000000000001";
      projectCache.set(projectName, pid);
    }

    let r = 0;
    while (r < rows.length) {
      if (!isHeaderRow(rows[r])) {
        r += 1;
        continue;
      }
      const headerRow = r;
      const clientRowIdx = r - 1;
      if (clientRowIdx < 0) {
        r += 1;
        continue;
      }

      let sumRow = -1;
      for (let j = headerRow + 1; j < rows.length; j += 1) {
        if (isTotalsRow(rows[j], width)) {
          sumRow = j;
          break;
        }
      }
      if (sumRow === -1) {
        console.warn(`No SUM row found after header at row ${headerRow} in ${sheetName}`);
        break;
      }

      const clientsRow = rows[clientRowIdx] ?? [];
      const totalsRow = rows[sumRow] ?? [];

      for (let k = 0; 4 * k + 2 < width; k += 1) {
        const base = 4 * k;
        const clientName = toStr(clientsRow[base]);
        if (!clientName) continue;
        const contractNumber = toStr(clientsRow[base + 2]) || null;
        const totalParsed = parseTotalContract(totalsRow[base + 2]);

        report[projectName].clients += 1;

        let contractId: string;
        if (DRY) {
          contractId = `(dry-run-${projectName}-${k}-${clientName.slice(0, 8)})`;
          console.log(
            `[dry-run] ${sheetName} | ${clientName} | total=${totalParsed.price} | note=${totalParsed.notes} | contract=${contractNumber}`,
          );
        } else {
          const { data: inserted, error: insErr } = await supabase!
            .from("contracts")
            .insert({
              project_id: pid!,
              client_name: clientName,
              contract_number: contractNumber,
              total_price: totalParsed.price,
              notes: totalParsed.notes,
            })
            .select("id")
            .single();
          if (insErr) {
            console.error(insErr.message, clientName);
            report[projectName].skippedRows += 1;
            continue;
          }
          contractId = inserted!.id;
        }

        for (let dr = headerRow + 1; dr < sumRow; dr += 1) {
          const row = rows[dr] ?? [];
          if (isBlankRow(row)) continue;

          const amtCell = row[base];
          const bankaCell = row[base + 1];
          const dataCell = row[base + 2];
          const noteCell = row[base + 3];

          const amt = toNum(amtCell);
          const bankaNum = toNum(bankaCell);

          if (amt != null && amt > 0) {
            const method = normalizePaymentMethod(bankaCell);
            const payDate = parseDdMmYyyy(dataCell);
            const notes = toStr(noteCell) || null;
            if (!method) {
              report[projectName].skippedRows += 1;
              continue;
            }
            const ok = await insertPayment(contractId, {
              contract_id: contractId,
              amount: amt,
              payment_method: method,
              payment_date: payDate,
              notes,
            });
            if (ok) report[projectName].payments += 1;
            else report[projectName].skippedRows += 1;
            continue;
          }

          if (amt == null && bankaNum != null && bankaNum > 0) {
            const trigger = toStr(dataCell) || null;
            const due = parseDdMmYyyy(trigger);
            const notes = toStr(noteCell) || null;
            const ok = await insertInstallment(contractId, {
              contract_id: contractId,
              amount_expected: bankaNum,
              trigger_event: trigger,
              due_date: due,
              status: "PENDING",
              notes,
            });
            if (ok) report[projectName].installments += 1;
            else report[projectName].skippedRows += 1;
          }
        }
      }

      r = sumRow + 1;
    }
  }

  console.log("\n=== Migration report ===");
  for (const [k, v] of Object.entries(report)) {
    console.log(`${k}:`, v);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
