// Copies stroke-order data for every character used in the app from the
// hanzi-writer-data package into public/strokes/, so writing works offline
// without the CDN. Runs automatically before `npm run dev` and `npm run build`.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("..", import.meta.url);
const src = fileURLToPath(new URL("node_modules/hanzi-writer-data/", root));
const out = fileURLToPath(new URL("public/strokes/", root));

if (!existsSync(src)) {
  console.warn("hanzi-writer-data not installed — stroke order will load from the CDN instead.");
  process.exit(0);
}

const chars = new Set();
for (const f of readdirSync(fileURLToPath(new URL("lib/data/", root)))) {
  for (const ch of readFileSync(fileURLToPath(new URL(`lib/data/${f}`, root)), "utf8")) {
    if (/[一-鿿]/.test(ch)) chars.add(ch);
  }
}
// Characters used by the tone demo on the profile page
for (const ch of "妈麻马骂吗") chars.add(ch);

mkdirSync(out, { recursive: true });
let copied = 0;
const missing = [];
for (const ch of chars) {
  const file = `${src}${ch}.json`;
  if (!existsSync(file)) {
    missing.push(ch);
    continue;
  }
  copyFileSync(file, `${out}${ch.codePointAt(0).toString(16)}.json`);
  copied++;
}
console.log(`stroke data: ${copied} characters copied to public/strokes${missing.length ? `, missing: ${missing.join("")}` : ""}`);
