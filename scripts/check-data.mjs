// Checks the word and sentence data. Run with: npm run check-data
//  - words: one pinyin syllable per character, no duplicates, stroke counts known
//  - sentences: other accepted orders use exactly the same words, and a sentence whose time
//    word can move in front of the subject lists that order
//  - lessons: every word is in exactly one lesson
//  - parts, look-alikes and pinyin lessons: characters, words and pinyin exist in the word list
//  - tone game: no wrong option is a reading that people really use
import { readFileSync } from "node:fs";
import ts from "typescript";

const text = (f) => readFileSync(new URL(`../lib/${f}`, import.meta.url), "utf8");
const read = (f) => text(`data/${f}`).split("`")[1].trim().split("\n");
let errors = 0;
const fail = (msg) => {
  errors++;
  console.error("✗", msg);
};

// Load the real tone code instead of repeating its rules here.
const asModule = (code) => {
  const js = ts.transpileModule(code, { compilerOptions: { module: "ESNext", target: "ES2020" } }).outputText;
  return "data:text/javascript;base64," + Buffer.from(js).toString("base64");
};
const pinyin = await import(asModule(text("pinyin.ts").replace('"./data/readings"', JSON.stringify(asModule(text("data/readings.ts"))))));

const strokes = new Map(read("strokeCounts.ts")[0].split(" ").map((x) => [[...x][0], Number([...x].slice(1).join(""))]));

const words = new Map();
for (const [file, level] of [["hsk1.ts", 1], ["hsk2.ts", 2]]) {
  for (const line of read(file)) {
    const parts = line.split("|");
    if (parts.length !== 3) fail(`${file}: bad line "${line}"`);
    const [hanzi, py, meaning] = parts;
    const syl = py.trim().split(/\s+/);
    if ([...hanzi].length !== syl.length) fail(`${file}: ${hanzi} has ${[...hanzi].length} chars but ${syl.length} syllables (${py})`);
    if (!meaning?.trim()) fail(`${file}: ${hanzi} has no meaning`);
    if (words.has(hanzi)) fail(`${file}: duplicate ${hanzi} (also HSK ${words.get(hanzi).level})`);
    for (const c of hanzi) if (!strokes.get(c)) fail(`${file}: no stroke count for ${c} — run: node scripts/copy-strokes.mjs`);
    words.set(hanzi, { level, syl });
  }
}

// ---- lessons ----
const { FIRST_LESSON } = await import(asModule(text("data/starter.ts")));
const inLesson = new Map();
const place = (w, where) => {
  if (!words.has(w)) fail(`lessons: ${w} in ${where} is not in the word list`);
  if (inLesson.has(w)) fail(`lessons: ${w} is in ${where} and in ${inLesson.get(w)}`);
  inLesson.set(w, where);
};
for (const w of FIRST_LESSON) place(w, "the first lesson");
const lessonLines = read("lessons.ts");
lessonLines.forEach((line, i) => {
  const [title, list, extra] = line.split("|");
  if (!title || !list || extra !== undefined) return fail(`lessons: bad line "${line}"`);
  const ws = list.split(" ");
  if (ws.length < 5 || ws.length > 6) fail(`lessons: lesson ${i + 1} has ${ws.length} words`);
  for (const w of ws) place(w, `lesson ${i + 1}`);
  const level = i < 30 ? 1 : 2;
  for (const w of ws) if (words.get(w) && words.get(w).level !== level) fail(`lessons: ${w} in lesson ${i + 1} is not HSK ${level}`);
});
for (const w of words.keys()) if (!inLesson.has(w)) fail(`lessons: ${w} is in no lesson`);

// ---- parts and look-alikes ----
const allChars = new Set([...words.keys()].join(""));
const seenParts = new Set();
for (const line of read("parts.ts")) {
  const [char, meaning, sound, hint, layout, extra] = line.split("|");
  const bad = (msg) => fail(`parts: ${msg} in "${line}"`);
  if (hint === undefined || extra !== undefined) bad("wrong number of fields");
  if (layout !== undefined) {
    // The placed parts must be the same two parts the meaning and sound columns name.
    const named = [...meaning.split(" ").filter(Boolean).map((m) => m[0]), ...(sound ? [sound[0]] : [])];
    if (!/^[⿱⿴⿵⿺]..$/.test(layout) || [...layout.slice(1)].sort().join("") !== named.sort().join("")) bad("bad layout");
  }
  if (!allChars.has(char)) bad("character not in the word list");
  if (seenParts.has(char)) bad("character listed twice");
  seenParts.add(char);
  if (!meaning && !sound) bad("no parts");
  for (const m of meaning.split(" ").filter(Boolean)) if (!/^\p{Script=Han}=[\u0e00-\u0e7f]+$/u.test(m)) bad(`bad part "${m}"`);
  if (sound && !/^\p{Script=Han} [a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+$/u.test(sound)) bad("bad sound part");
}
const seenAlike = new Set();
for (const line of read("lookalikes.ts")) {
  const [chars, note] = line.split("|");
  if (!note || chars.split(" ").length < 2) fail(`lookalikes: bad line "${line}"`);
  for (const c of chars.split(" ")) {
    if (!allChars.has(c)) fail(`lookalikes: ${c} is not in the word list`);
    if (seenAlike.has(c)) fail(`lookalikes: ${c} is in two groups`);
    seenAlike.add(c);
  }
}

// ---- pinyin lessons ----
const { SOUND_LESSONS } = await import(asModule(text("data/sounds.ts")));
for (const l of SOUND_LESSONS) {
  if (!/^[a-z]+$/.test(l.id) || !(l.after >= 1 && l.after <= lessonLines.length)) fail(`sounds: bad id or place for "${l.title}"`);
  for (const x of [...l.groups.flatMap((g) => g.items), ...l.questions]) {
    const plain = x.py.replace(/[[\]]/g, "");
    if (!words.has(x.zh)) fail(`sounds: ${x.zh} is not in the word list`);
    else if (pinyin.joinSyllables(words.get(x.zh).syl) !== plain) fail(`sounds: ${x.zh} is written ${plain}`);
    if (!/^[^[\]]*\[[^[\]]+\][^[\]]*$/.test(x.py)) fail(`sounds: ${x.py} needs one part in brackets`);
  }
  for (const q of l.questions) if (!q.options[q.answer] || new Set(q.options).size !== q.options.length) fail(`sounds: bad options for ${q.zh}`);
}

// ---- sentences ----
const TIME = ["今天", "明天", "昨天", "今年", "去年", "每天", "早上", "上午", "中午", "下午", "晚上"];
const SUBJECT = ["我", "你", "他", "她", "我们", "女儿", "儿子", "爸爸", "妈妈", "妹妹", "弟弟", "姐姐", "哥哥", "朋友", "老师"];
const PUNCT = /^[。？！，、?!,.]$/;
let altCount = 0;
for (const line of read("sentences.ts")) {
  const parts = line.split("|");
  if (parts.length !== 4 && parts.length !== 5) fail(`sentences: bad line "${line}"`);
  if (!["1", "2"].includes(parts[0])) fail(`sentences: bad level in "${line}"`);
  const list = parts[1].trim().split(/\s+/).filter((t) => !PUNCT.test(t));
  const orders = [list.join(" ")];
  for (const alt of parts[4] ? parts[4].split(" / ") : []) {
    const a = alt.trim().split(/\s+/);
    altCount++;
    if ([...a].sort().join(" ") !== [...list].sort().join(" ")) fail(`sentences: "${alt}" does not use the same words as "${list.join(" ")}"`);
    if (orders.includes(a.join(" "))) fail(`sentences: "${alt}" is listed twice`);
    orders.push(a.join(" "));
  }
  // A run of time words may stand before or after the subject; both must be accepted.
  const from = list.findIndex((w) => TIME.includes(w));
  if (from >= 0) {
    let to = from;
    while (TIME.includes(list[to])) to++;
    const time = list.slice(from, to);
    const rest = [...list.slice(0, from), ...list.slice(to)];
    const subj = rest.findIndex((w) => SUBJECT.includes(w));
    if (subj >= 0) {
      const end = rest[subj + 1] && SUBJECT.includes(rest[subj + 1]) ? subj + 2 : subj + 1; // 我 女儿
      for (const at of [0, end]) {
        const o = [...rest.slice(0, at), ...time, ...rest.slice(at)].join(" ");
        if (!orders.includes(o)) fail(`sentences: "${o}" is also correct but is not listed for "${list.join(" ")}"`);
      }
    }
  }
}

// ---- tone game ----
for (const line of read("readings.ts")) {
  const [w, i, tones] = line.split("|");
  const syl = words.get(w)?.syl[Number(i)];
  if (!syl) fail(`readings: ${w} has no syllable ${i}`);
  else if (!/^[1-4](,[1-4])*$/.test(tones) || tones.split(",").includes(String(pinyin.toneOf(syl)))) fail(`readings: bad tones in "${line}"`);
}
// How tones sound when spoken, worked out separately from lib/pinyin.ts: 3+3 is said 2+3, and in
// a longer run of 3s the earlier ones may be 2 or 3.
const spoken = (tones) => {
  const [t, ...rest] = tones;
  if (t === undefined) return [""];
  const heads = t === 3 && rest[0] === 3 ? (rest[1] === 3 ? ["2", "3"] : ["2"]) : [String(t)];
  return heads.flatMap((h) => spoken(rest).map((r) => h + r));
};
let quizzable = 0;
let options = 0;
const skipped = [];
for (const [hanzi, { syl }] of words) {
  const { one, two } = pinyin.allToneVariants(hanzi, syl);
  const real = syl.join(" ").toLowerCase();
  // Which reading makes each sound. Every option is compared with the answer, with the word's
  // other accepted readings, and with every other option that could be shown beside it.
  const sounds = new Map();
  let right = [[]];
  syl.forEach((s, i) => {
    const own = pinyin.toneOf(s);
    const ok = own === 5 ? [5] : pinyin.acceptedTones(hanzi, syl, i);
    right = right.flatMap((r) => ok.map((x) => [...r, x]));
  });
  for (const r of right) for (const f of spoken(r)) sounds.set(f, "the answer");
  for (const v of [...one, ...two]) {
    options++;
    const t = v.map(pinyin.toneOf);
    const where = `tone game: ${hanzi} offers ${v.join(" ")} as wrong`;
    if (v.join(" ") === real) fail(`${where}, but it is the answer`);
    for (const f of spoken(t)) {
      if (sounds.has(f) && sounds.get(f) !== v) fail(`${where}, but it sounds like ${typeof sounds.get(f) === "string" ? sounds.get(f) : sounds.get(f).join(" ")}`);
      else sounds.set(f, v);
    }
    syl.forEach((s, i) => {
      const own = pinyin.toneOf(s);
      if (own === 5 && t[i] !== 5) fail(`${where}, but it only spells out a neutral tone`);
      if ("一不".includes([...hanzi][i]) && t[i] !== own && t[i] !== 3 && !([...hanzi][i] === "不" && t[i] === 1)) fail(`${where}, but 一/不 are read that way`);
      if (own === 3 && t[i] === 2 && syl[i + 1] && pinyin.toneOf(syl[i + 1]) === 3) fail(`${where}, but that is how it is pronounced`);
    });
  }
  if (new Set([...one, ...two].map((v) => v.join(" "))).size !== one.length + two.length) fail(`tone game: ${hanzi} repeats an option`);
  if (pinyin.canQuizTone(hanzi, syl)) quizzable++;
  else skipped.push(hanzi);
}

console.log(`${words.size} words checked, ${read("sentences.ts").length} sentences with ${altCount} other correct orders.`);
console.log(`${lessonLines.length} lessons + the first one hold ${inLesson.size} words. ${seenParts.size} characters with parts, ${seenAlike.size} look-alikes, ${SOUND_LESSONS.length} pinyin lessons.`);
console.log(`tone game: ${quizzable} words, ${options} wrong options checked. Not asked: ${skipped.join(" ")}`);
if (errors) {
  console.error(`${errors} problem(s) found`);
  process.exit(1);
}
