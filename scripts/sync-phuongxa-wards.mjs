#!/usr/bin/env node
/**
 * Đọc phuongxa.md (repo root) → ghi frontend/src/lib/phuongxa-wards.ts
 * Chạy: node scripts/sync-phuongxa-wards.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const mdPath = path.join(root, "phuongxa.md");
const outPath = path.join(root, "frontend/src/lib/phuongxa-wards.ts");

const lines = fs
  .readFileSync(mdPath, "utf8")
  .split(/\n/)
  .map((l) => l.trim())
  .filter(Boolean);
const nfc = lines.map((l) => l.normalize("NFC"));
const sorted = [...new Set(nfc)].sort((a, b) => a.localeCompare(b, "vi"));
const body = sorted.map((s) => `  ${JSON.stringify(s)},`).join("\n");
const ts = `/**
 * Phường / xã TP.HCM — nguồn: phuongxa.md (repo root). NFC + sort vi.
 * Đồng bộ: node scripts/sync-phuongxa-wards.mjs
 */
export const PHUONG_XA_LIST = [
${body}
] as const;
`;
fs.writeFileSync(outPath, ts, "utf8");
console.log(`Wrote ${sorted.length} wards → ${outPath}`);
