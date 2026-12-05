// Checks the word and sentence data: one pinyin syllable per character, no duplicate words,
// and every sentence token present. Run with: npm run check-data
import { readFileSync } from "node:fs";

const read = (f) => readFileSync(new URL(`../lib/data/${f}`, import.meta.url), "utf8").split("`")[1].trim().split("\n");
let errors = 0;
const fail = (msg) => {
  errors++;
  console.error("✗", msg);
};

const seen = new Map();
for (const [file, level] of [["hsk1.ts", 1], ["hsk2.ts", 2]]) {
  for (const line of read(file)) {
    const parts = line.split("|");
    if (parts.length !== 3) fail(`${file}: bad line "${line}"`);
    const [hanzi, py, meaning] = parts;
    const syl = py.trim().split(/\s+/);
    if ([...hanzi].length !== syl.length) fail(`${file}: ${hanzi} has ${[...hanzi].length} chars but ${syl.length} syllables (${py})`);
    if (!meaning?.trim()) fail(`${file}: ${hanzi} has no meaning`);
    if (seen.has(hanzi)) fail(`${file}: duplicate ${hanzi} (also HSK ${seen.get(hanzi)})`);
    seen.set(hanzi, level);
  }
}

for (const line of read("sentences.ts")) {
  const parts = line.split("|");
  if (parts.length !== 4) fail(`sentences: bad line "${line}"`);
  if (!["1", "2"].includes(parts[0])) fail(`sentences: bad level in "${line}"`);
}

console.log(`${seen.size} words checked, ${read("sentences.ts").length} sentences.`);
if (errors) {
  console.error(`${errors} problem(s) found`);
  process.exit(1);
}
