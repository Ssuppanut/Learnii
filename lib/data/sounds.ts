// บทอ่านพินอิน 4 บท สอนกฎการอ่านจากตัวเขียน ไม่ใช่การฟัง
// [ ] ครอบตัวที่กำลังพูดถึง ตัวอย่างทุกคำต้องอยู่ในคลังและพินอินต้องตรงกัน (ตรวจด้วย npm run check-data)
// ห้ามเทียบเสียงไทยให้ zh ch sh r z c s j q x เพราะไม่มีเสียงไทยที่ตรงกัน
export interface SoundExample {
  zh: string;
  /** Pinyin with the letters being taught in brackets. */
  py: string;
}

export interface SoundQuestion {
  zh: string;
  py: string;
  ask: string;
  options: string[];
  /** Index in `options`. */
  answer: number;
  why: string;
}

export interface SoundLesson {
  id: string;
  title: string;
  /** Shown in the lesson list after this lesson number. */
  after: number;
  rules: string[];
  groups: { label: string; items: SoundExample[] }[];
  questions: SoundQuestion[];
  remember: string;
}

const U = ["ü", "อู"];
const askU = "u ในคำนี้อ่านแบบไหน";
const I = ["ใช่", "ไม่ใช่"];
const askI = "i ในคำนี้อ่านว่า “อี” ไหม";

export const SOUND_LESSONS: SoundLesson[] = [
  {
    id: "b",
    title: "b d g ไม่ใช่ บ ด",
    after: 2,
    rules: ["b d g อ่านใกล้ ป ต ก ไม่ใช่ บ ด แบบที่เคยอ่านในภาษาอังกฤษ", "p t k มีลมออกจากปาก อ่านใกล้ พ ท ค"],
    groups: [
      {
        label: "ใกล้ ป ต ก",
        items: [
          { zh: "八", py: "[b]ā" },
          { zh: "大", py: "[d]à" },
          { zh: "狗", py: "[g]ǒu" },
        ],
      },
      {
        label: "มีลมออก ใกล้ พ ท ค",
        items: [
          { zh: "朋友", py: "[p]éngyou" },
          { zh: "他", py: "[t]ā" },
          { zh: "看", py: "[k]àn" },
        ],
      },
    ],
    questions: [
      { zh: "八", py: "[b]ā", ask: "ตัว b ในคำนี้ใกล้เสียงไทยตัวไหน", options: ["ป", "บ", "พ"], answer: 0, why: "b ในพินอินไม่มีลมออก อ่านใกล้ ป ไม่ใช่ บ" },
      { zh: "大", py: "[d]à", ask: "ตัว d ในคำนี้ใกล้เสียงไทยตัวไหน", options: ["ด", "ท", "ต"], answer: 2, why: "d ในพินอินไม่มีลมออก อ่านใกล้ ต ไม่ใช่ ด" },
      { zh: "狗", py: "[g]ǒu", ask: "ตัว g ในคำนี้ใกล้เสียงไทยตัวไหน", options: ["ค", "ก", "ง"], answer: 1, why: "g ในพินอินไม่มีลมออก อ่านใกล้ ก" },
      { zh: "朋友", py: "[p]éngyou", ask: "ตัว p ในคำนี้ใกล้เสียงไทยตัวไหน", options: ["ป", "บ", "พ"], answer: 2, why: "p มีลมออกจากปาก อ่านใกล้ พ" },
    ],
    remember: "b d g ใกล้ ป ต ก ส่วน p t k ใกล้ พ ท ค",
  },
  {
    id: "i",
    title: "i มีสองเสียง",
    after: 5,
    rules: ["i ที่ตามหลัง z c s zh ch sh r ทันที ไม่ใช่ “อี” ให้ค้างลิ้นไว้ที่พยัญชนะแล้วลากเสียง", "i ที่ตามหลังพยัญชนะตัวอื่น เช่น q หรือ n คือ “อี”"],
    groups: [
      {
        label: "ไม่ใช่ “อี”",
        items: [
          { zh: "四", py: "s[ì]" },
          { zh: "十", py: "sh[í]" },
          { zh: "吃", py: "ch[ī]" },
          { zh: "日", py: "r[ì]" },
        ],
      },
      {
        label: "คือ “อี”",
        items: [
          { zh: "七", py: "q[ī]" },
          { zh: "你", py: "n[ǐ]" },
        ],
      },
    ],
    questions: [
      { zh: "四", py: "s[ì]", ask: askI, options: I, answer: 1, why: "หลัง s ตัว i ไม่ใช่ “อี” ค้างลิ้นไว้ที่ s แล้วลากเสียง" },
      { zh: "七", py: "q[ī]", ask: askI, options: I, answer: 0, why: "q ไม่อยู่ในกลุ่ม z c s zh ch sh r ตัว i จึงเป็น “อี”" },
      { zh: "十", py: "sh[í]", ask: askI, options: I, answer: 1, why: "หลัง sh ตัว i ไม่ใช่ “อี” ค้างลิ้นไว้ที่ sh แล้วลากเสียง" },
      { zh: "你", py: "n[ǐ]", ask: askI, options: I, answer: 0, why: "n ไม่อยู่ในกลุ่ม z c s zh ch sh r ตัว i จึงเป็น “อี”" },
    ],
    remember: "หลัง z c s zh ch sh r ตัว i ไม่ใช่ “อี”",
  },
  {
    id: "u",
    title: "ü ที่ซ่อนจุด",
    after: 8,
    rules: ["ü คือพูด “อี” ค้างไว้แล้วห่อปาก", "หลัง j q x y ทันที เขียนแค่ u แต่อ่าน ü"],
    groups: [
      {
        label: "อ่าน ü",
        items: [
          { zh: "去", py: "q[ù]" },
          { zh: "学习", py: "x[u]éxí" },
          { zh: "月", py: "y[u]è" },
          { zh: "女", py: "n[ǚ]" },
        ],
      },
      {
        label: "อ่าน “อู”",
        items: [
          { zh: "书", py: "sh[ū]" },
          { zh: "不", py: "b[ù]" },
        ],
      },
    ],
    questions: [
      { zh: "去", py: "q[ù]", ask: askU, options: U, answer: 0, why: "หลัง q ตัว u อ่าน ü เสมอ" },
      { zh: "书", py: "sh[ū]", ask: askU, options: U, answer: 1, why: "sh ไม่ใช่ j q x y ตัว u จึงเป็น “อู”" },
      { zh: "月", py: "y[u]è", ask: askU, options: U, answer: 0, why: "หลัง y ทันที ตัว u อ่าน ü" },
      { zh: "不", py: "b[ù]", ask: askU, options: U, answer: 1, why: "b ไม่ใช่ j q x y ตัว u จึงเป็น “อู”" },
    ],
    remember: "หลัง j q x y ทันที ตัว u อ่าน ü",
  },
  {
    id: "short",
    title: "สระที่เขียนย่อ",
    after: 12,
    rules: ["พินอินตัดตัวกลางออกให้สั้น: iu คือ i+ou · ui คือ u+ei · un คือ u+en (ยกเว้น un หลัง j q x y)", "ian อ่านใกล้ “เอียน” ไม่ใช่ “เอียอัน”"],
    groups: [
      {
        label: "เขียนย่อ",
        items: [
          { zh: "六", py: "l[iù]" },
          { zh: "水", py: "sh[uǐ]" },
          { zh: "准备", py: "zh[ǔn]bèi" },
        ],
      },
      { label: "ใกล้ “เอียน”", items: [{ zh: "天气", py: "t[iān]qì" }] },
    ],
    questions: [
      { zh: "六", py: "l[iù]", ask: "คำนี้อ่านเต็ม ๆ ว่าอะไร", options: ["l + i + u", "l + i + ou"], answer: 1, why: "iu ย่อมาจาก i+ou" },
      { zh: "水", py: "sh[uǐ]", ask: "คำนี้อ่านเต็ม ๆ ว่าอะไร", options: ["sh + u + ei", "sh + u + i"], answer: 0, why: "ui ย่อมาจาก u+ei" },
      { zh: "准备", py: "zh[ǔn]bèi", ask: "พยางค์แรกอ่านเต็ม ๆ ว่าอะไร", options: ["zh + u + n", "zh + u + en"], answer: 1, why: "un ย่อมาจาก u+en" },
      { zh: "天气", py: "t[iān]qì", ask: "ian ในคำนี้อ่านใกล้แบบไหน", options: ["เอียน", "เอียอัน"], answer: 0, why: "ตัว a ใน ian ไม่ได้อ่านเป็น “อา” เต็มเสียง" },
    ],
    remember: "iu = i+ou, ui = u+ei, un = u+en",
  },
];
