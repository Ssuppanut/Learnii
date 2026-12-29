// Copies stroke-order data for every character used in the app from the
// hanzi-writer-data package into public/strokes/, so writing works offline
// without the CDN. Also writes lib/data/strokeCounts.ts (used for game pacing).
// The licences of both packages go along with it.
// Runs automatically before `npm run dev` and `npm run build`.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("..", import.meta.url);
const src = fileURLToPath(new URL("node_modules/hanzi-writer-data/", root));
const out = fileURLToPath(new URL("public/strokes/", root));
const countsFile = fileURLToPath(new URL("lib/data/strokeCounts.ts", root));

if (!existsSync(src)) {
  console.warn("hanzi-writer-data not installed — stroke order will load from the CDN instead.");
  process.exit(0);
}

const chars = new Set();
for (const f of ["hsk1.ts", "hsk2.ts", "sentences.ts"]) {
  for (const ch of readFileSync(fileURLToPath(new URL(`lib/data/${f}`, root)), "utf8").split("`")[1]) {
    if (/[一-鿿]/.test(ch)) chars.add(ch);
  }
}
// Characters used by the tone demo on the profile page
for (const ch of "妈麻马骂吗") chars.add(ch);

mkdirSync(out, { recursive: true });
const copied = [];
const counts = [];
const missing = [];
for (const ch of [...chars].sort()) {
  const file = `${src}${ch}.json`;
  if (!existsSync(file)) {
    missing.push(ch);
    continue;
  }
  const name = `${ch.codePointAt(0).toString(16)}.json`;
  copyFileSync(file, `${out}${name}`);
  copied.push(name);
  counts.push(ch + JSON.parse(readFileSync(file, "utf8")).medians.length);
}
// The Arphic Public License requires its text, unchanged, with every copy of the stroke data.
// /credits shows both files.
const licence = `${src}ARPHICPL.TXT`;
if (!existsSync(licence)) throw new Error("hanzi-writer-data has no ARPHICPL.TXT: the stroke data must not be shipped without its licence");
copyFileSync(licence, `${out}ARPHICPL.TXT`);
copyFileSync(fileURLToPath(new URL("node_modules/hanzi-writer/LICENSE", root)), `${out}HANZI-WRITER-LICENSE.txt`);

// The service worker reads this list to keep stroke data available offline.
writeFileSync(`${out}index.json`, JSON.stringify(copied));

const ts = `// สร้างอัตโนมัติโดย scripts/copy-strokes.mjs อย่าแก้เอง: จำนวนขีดของแต่ละตัวอักษร
export const STROKE_COUNTS = \`${counts.join(" ")}\`;
`;
if (!existsSync(countsFile) || readFileSync(countsFile, "utf8") !== ts) writeFileSync(countsFile, ts);
console.log(`stroke data: ${copied.length} characters copied to public/strokes${missing.length ? `, missing: ${missing.join("")}` : ""}`);
