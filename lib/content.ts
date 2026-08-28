import type { Conversation, SpeakGroup, VocabWord } from "./types";

export const CONVOS: Conversation[] = [
  {
    id: "standup",
    icon: "🧑‍💻",
    bg: "var(--brand-tint)",
    title: "Daily Standup",
    th: "รายงานความคืบหน้าเช้าทีม",
    level: "beg",
    turns: [
      { who: "Lead", en: "Morning! Can you give us a quick update on your tasks?", th: "เช้านี้ช่วยอัปเดตงานหน่อยได้ไหม" },
      {
        q: "เลือกวิธีเปิดรายงานของคุณ",
        options: [
          { en: "Sure. Yesterday I finished the login screen, and today I'll start on the settings page.", th: "เมื่อวานทำหน้า login เสร็จ วันนี้จะเริ่มหน้า settings", best: true },
          { en: "I did some things. Not sure what today.", th: "ทำไปบ้าง วันนี้ยังไม่แน่ใจ" },
        ],
        coach: "เริ่มด้วย <b>เมื่อวาน → วันนี้ → ติดปัญหาอะไรไหม</b> ทำให้รายงานกระชับและมืออาชีพ",
      },
      { who: "Lead", en: "Great. Any blockers we should know about?", th: "มีอะไรติดขัดที่ต้องช่วยไหม" },
      {
        q: "คุณติดรอ API จากทีม backend",
        options: [
          { en: "Yes, one thing — I'm waiting on the API from the backend team to finish.", th: "มีเรื่องเดียว กำลังรอ API จากทีม backend", best: true },
          { en: "No no, everything ok.", th: "ไม่มี ทุกอย่างโอเค" },
        ],
        coach: "พูดปัญหาตรง ๆ อย่างสุภาพด้วย <b>“I'm waiting on…”</b> ดีกว่าปิดบัง ทีมจะช่วยได้ทัน",
      },
      { who: "Lead", en: "Thanks for flagging that. I'll follow up with them.", th: "ขอบคุณที่บอกนะ เดี๋ยวช่วยตามให้" },
    ],
  },
  {
    id: "oneone",
    icon: "🤝",
    bg: "var(--amber-tint)",
    title: "1:1 with Manager",
    th: "คุยตัวต่อตัวกับหัวหน้า",
    level: "int",
    turns: [
      { who: "Manager", en: "How are you feeling about your workload lately?", th: "ช่วงนี้รู้สึกยังไงกับปริมาณงาน" },
      {
        q: "งานเยอะไปนิด อยากขอคุยเรื่อง priority",
        options: [
          { en: "Honestly, it's been a bit heavy. Could we go over my priorities together?", th: "จริง ๆ ค่อนข้างหนักนิดนึง ขอคุยเรื่องลำดับความสำคัญด้วยกันได้ไหม", best: true },
          { en: "Too much work! Impossible!", th: "งานเยอะเกิน! ทำไม่ไหว!" },
        ],
        coach: "ใช้ <b>“Honestly, it's been a bit…”</b> เปิดใจอย่างมืออาชีพ แล้วเสนอทางออก ไม่ใช่แค่บ่น",
      },
      { who: "Manager", en: "Of course. Which project feels most urgent to you?", th: "ได้เลย โปรเจกต์ไหนที่รู้สึกด่วนที่สุด" },
      {
        q: "ตอบว่าโปรเจกต์ A ด่วนเพราะ deadline ลูกค้า",
        options: [
          { en: "Project A is the most urgent — the client deadline is next Friday.", th: "โปรเจกต์ A ด่วนสุด เพราะ deadline ลูกค้าคือศุกร์หน้า", best: true },
          { en: "All of them same same.", th: "ทุกอันเหมือนกันหมด" },
        ],
        coach: "ระบุเหตุผลด้วย <b>because / the deadline is…</b> ช่วยให้หัวหน้าตัดสินใจช่วยคุณได้",
      },
      { who: "Manager", en: "Got it. Let's push Project B to next sprint so you can focus.", th: "เข้าใจแล้ว งั้นเลื่อน B ไป sprint หน้าให้โฟกัสได้" },
    ],
  },
  {
    id: "client",
    icon: "📊",
    bg: "var(--coral-tint)",
    title: "Client Presentation",
    th: "นำเสนองานให้ลูกค้า",
    level: "adv",
    turns: [
      { who: "Client", en: "Thanks for joining. Walk us through what you've prepared.", th: "ขอบคุณที่มา ช่วยพาดูสิ่งที่เตรียมมาหน่อย" },
      {
        q: "เปิดการนำเสนออย่างมั่นใจ",
        options: [
          { en: "Thanks for having me. Today I'll walk you through three key updates.", th: "ขอบคุณที่ให้โอกาส วันนี้จะพาดู 3 อัปเดตสำคัญ", best: true },
          { en: "Ok so, um, I show you some slides now.", th: "เอ่อ โอเค เดี๋ยวโชว์สไลด์" },
        ],
        coach: "<b>“I'll walk you through…”</b> เป็นสำนวนเปิดพรีเซนต์ที่โปรและได้ใจความ",
      },
      { who: "Client", en: "The timeline looks tight. Can you really deliver by Q3?", th: "ไทม์ไลน์ดูแน่นไป ส่งทัน Q3 จริงเหรอ" },
      {
        q: "ตอบอย่างมั่นใจแต่ตรงไปตรงมา",
        options: [
          { en: "It's ambitious, but achievable. Let me show you how we've broken it down.", th: "ท้าทายอยู่ แต่ทำได้ ขอแสดงวิธีที่เราแบ่งงานให้ดู", best: true },
          { en: "Yes yes for sure no problem 100%.", th: "ได้แน่นอน ไม่มีปัญหา 100%" },
        ],
        coach: "ยอมรับความจริงด้วย <b>“It's ambitious, but…”</b> ดูน่าเชื่อถือกว่าการรับปากเกินจริง",
      },
      { who: "Client", en: "That breakdown gives me confidence. Let's move forward.", th: "การแบ่งงานแบบนี้ทำให้มั่นใจ ไปต่อกันเลย" },
    ],
  },
  {
    id: "smalltalk",
    icon: "☕",
    bg: "var(--brand-tint)",
    title: "Coffee Small Talk",
    th: "คุยเล่นกับเพื่อนร่วมงาน",
    level: "beg",
    turns: [
      { who: "Colleague", en: "Hey! How was your weekend?", th: "เฮ้ วันหยุดเป็นไงบ้าง" },
      {
        q: "ตอบและถามกลับ (สำคัญมาก!)",
        options: [
          { en: "Pretty relaxing, thanks! I caught up on some sleep. How about you?", th: "ชิลดีเลย นอนชดเชยไปหน่อย แล้วคุณล่ะ", best: true },
          { en: "Fine.", th: "ก็ดี" },
        ],
        coach: "เติม 1 รายละเอียด แล้ว <b>ถามกลับด้วย “How about you?”</b> บทสนทนาจะไม่ตัน",
      },
      { who: "Colleague", en: "Same here, just stayed home. Any plans this week?", th: "เหมือนกัน อยู่บ้าน สัปดาห์นี้มีแผนอะไรไหม" },
      {
        q: "ตอบแบบเปิดบทสนทนาต่อ",
        options: [
          { en: "Nothing big — might try that new café downstairs. Have you been?", th: "ไม่มีอะไรใหญ่ ว่าจะลองคาเฟ่ใหม่ข้างล่าง เคยไปไหม", best: true },
          { en: "No plans. Bye.", th: "ไม่มีแผน บาย" },
        ],
        coach: "จบด้วยคำถามเบา ๆ ช่วยให้เพื่อนร่วมงานรู้สึกว่าคุณเป็นมิตรและเข้าถึงง่าย",
      },
      { who: "Colleague", en: "Not yet! Let's check it out together sometime.", th: "ยังเลย ไว้ไปลองด้วยกันนะ" },
    ],
  },
  {
    id: "pushback",
    icon: "🛟",
    bg: "var(--amber-tint)",
    title: "Polite Pushback",
    th: "ปฏิเสธ/ต่อรองอย่างสุภาพ",
    level: "adv",
    turns: [
      { who: "PM", en: "Could you also take on the reporting task this week?", th: "สัปดาห์นี้รับงานทำรายงานเพิ่มได้ไหม" },
      {
        q: "คุณงานเต็มมือ ต้องปฏิเสธอย่างมืออาชีพ",
        options: [
          { en: "I'd love to help, but my plate is full this week. Could it wait until Monday?", th: "อยากช่วยนะ แต่สัปดาห์นี้งานเต็มมือ รอวันจันทร์ได้ไหม", best: true },
          { en: "No, I can't. Too busy.", th: "ไม่ได้ ยุ่งมาก" },
        ],
        coach: "สูตรปฏิเสธสุภาพ: <b>แสดงความเต็มใจ → บอกเหตุผล → เสนอทางเลือก</b>",
      },
      { who: "PM", en: "Monday works. Anything I can take off your plate now?", th: "วันจันทร์ก็ได้ มีอะไรให้ช่วยแบ่งเบาตอนนี้ไหม" },
      {
        q: "ตอบรับความช่วยเหลืออย่างเหมาะสม",
        options: [
          { en: "That's kind of you. If you could review my draft, that would really help.", th: "ขอบคุณมาก ถ้าช่วยรีวิว draft ให้ได้จะดีมาก", best: true },
          { en: "No need, I do everything myself.", th: "ไม่ต้อง ฉันทำเองหมด" },
        ],
        coach: "รับความช่วยเหลือด้วย <b>“That's kind of you”</b> การขอความช่วยเหลือเป็นเรื่องมืออาชีพ",
      },
      { who: "PM", en: "Done. Send it over whenever it's ready.", th: "จัดให้ พร้อมเมื่อไหร่ส่งมาได้เลย" },
    ],
  },
  {
    id: "email",
    icon: "✉️",
    bg: "var(--brand-tint)",
    title: "Replying to Email",
    th: "ตอบอีเมลอย่างมืออาชีพ",
    level: "int",
    turns: [
      { who: "Client (email)", en: "Hi, just checking — is the design ready for review?", th: "สวัสดีค่ะ ขอเช็กหน่อย งานดีไซน์พร้อมให้รีวิวยัง" },
      {
        q: "งานยังไม่เสร็จ ต้องขอเวลาเพิ่มอย่างสุภาพ",
        options: [
          { en: "Thanks for checking in. It'll be ready by end of day tomorrow — I'll send it over then.", th: "ขอบคุณที่ถามนะคะ จะพร้อมสิ้นวันพรุ่งนี้ เดี๋ยวส่งให้เลย", best: true },
          { en: "Not ready. Wait please.", th: "ยังไม่เสร็จ รอก่อน" },
        ],
        coach: "เปิดด้วย <b>“Thanks for checking in”</b> แล้วให้ <b>วันเวลาแน่นอน</b> ลูกค้าจะสบายใจกว่าคำว่า “รอก่อน”",
      },
      { who: "Client (email)", en: "Perfect, that works. Could you also include the mobile version?", th: "เยี่ยมเลย ขอเวอร์ชันมือถือด้วยได้ไหม" },
      {
        q: "ตอบรับและยืนยันความเข้าใจ",
        options: [
          { en: "Absolutely. I'll include both the desktop and mobile versions in the same file.", th: "ได้เลยค่ะ จะรวมทั้งเดสก์ท็อปและมือถือในไฟล์เดียว", best: true },
          { en: "Ok mobile too fine.", th: "ได้ มือถือด้วยก็ได้" },
        ],
        coach: "ทวนสิ่งที่ตกลงด้วย <b>“I'll include both…”</b> ช่วยกันเข้าใจคลาดเคลื่อน",
      },
      { who: "Client (email)", en: "Great, looking forward to it. Thank you!", th: "ดีเลย รอดูอยู่นะคะ ขอบคุณค่ะ" },
    ],
  },
];

export const SPEAK: SpeakGroup[] = [
  {
    cat: "ประชุม & Standup",
    items: [
      { id: "s1", en: "Let me walk you through the numbers.", th: "ขอพาดูตัวเลขนะครับ" },
      { id: "s2", en: "I'll circle back to you on that.", th: "เดี๋ยวจะกลับมาบอกเรื่องนั้น" },
      { id: "s3", en: "Can we take this offline?", th: "เรื่องนี้ขอคุยแยกทีหลังได้ไหม" },
      { id: "s4", en: "Just to make sure we're on the same page.", th: "ขอเช็กให้เข้าใจตรงกันก่อน" },
    ],
  },
  {
    cat: "อีเมล & แชท (พูดออกเสียง)",
    items: [
      { id: "s5", en: "Thanks for the quick turnaround.", th: "ขอบคุณที่ทำให้เร็วนะ" },
      { id: "s6", en: "Please let me know if this works for you.", th: "ถ้าสะดวกแบบนี้บอกได้เลยนะ" },
      { id: "s7", en: "I've attached the file for your reference.", th: "แนบไฟล์มาให้อ้างอิงแล้ว" },
    ],
  },
  {
    cat: "นำเสนอ & ลูกค้า",
    items: [
      { id: "s8", en: "That's a great question.", th: "เป็นคำถามที่ดีมาก" },
      { id: "s9", en: "Let me give you some context first.", th: "ขอเล่าที่มาก่อนนะ" },
      { id: "s10", en: "We're confident we can deliver on time.", th: "เรามั่นใจว่าส่งได้ทันเวลา" },
    ],
  },
];

export const VOCAB: VocabWord[] = [
  { id: "v1", w: "deadline", pos: "noun", mean: "เส้นตาย / กำหนดส่ง", def: "เวลาที่งานต้องเสร็จสมบูรณ์", ex: "The deadline for this report is Friday." },
  { id: "v2", w: "follow up", pos: "phrasal verb", mean: "ติดตามผล", def: "ตามเรื่องหรือติดต่อกลับหลังจากคุยครั้งก่อน", ex: "I'll follow up with the client tomorrow." },
  { id: "v3", w: "align", pos: "verb", mean: "ทำให้ตรงกัน / เข้าใจตรงกัน", def: "ปรับความเข้าใจให้ไปในทิศทางเดียวกัน", ex: "Let's align on the goals before we start." },
  { id: "v4", w: "bandwidth", pos: "noun", mean: "เวลา/กำลังที่เหลือทำงาน", def: "ความพร้อมของเวลาและแรงในการรับงานเพิ่ม", ex: "I don't have the bandwidth for another project." },
  { id: "v5", w: "circle back", pos: "phrase", mean: "กลับมาคุยเรื่องนี้อีกที", def: "เว้นไว้ก่อนแล้วค่อยกลับมาพูดถึงทีหลัง", ex: "Let's circle back on this next week." },
  { id: "v6", w: "touch base", pos: "phrase", mean: "เช็กความคืบหน้าสั้น ๆ", def: "ติดต่อเพื่ออัปเดตกันเล็กน้อย", ex: "Let's touch base after lunch." },
  { id: "v7", w: "take on", pos: "phrasal verb", mean: "รับ (งาน/ความรับผิดชอบ)", def: "ตกลงรับงานหรือหน้าที่เพิ่ม", ex: "Can you take on this task?" },
  { id: "v8", w: "on the same page", pos: "idiom", mean: "เข้าใจตรงกัน", def: "มีความเข้าใจตรงกันในเรื่องหนึ่ง", ex: "Let's make sure we're on the same page." },
  { id: "v9", w: "heads-up", pos: "noun", mean: "การบอกล่วงหน้า", def: "การเตือนหรือแจ้งเตือนก่อนเหตุการณ์", ex: "Thanks for the heads-up about the meeting." },
  { id: "v10", w: "prioritize", pos: "verb", mean: "จัดลำดับความสำคัญ", def: "เลือกทำสิ่งที่สำคัญก่อน", ex: "We need to prioritize the client's request." },
  { id: "v11", w: "scope", pos: "noun", mean: "ขอบเขตงาน", def: "ปริมาณและขอบเขตของสิ่งที่ต้องทำ", ex: "That's outside the scope of this project." },
  { id: "v12", w: "loop in", pos: "phrasal verb", mean: "ดึงเข้ามาร่วมรับรู้", def: "เพิ่มใครสักคนเข้ามาในเรื่องหรืออีเมล", ex: "Let me loop in the design team." },
  { id: "v13", w: "ASAP", pos: "abbr", mean: "โดยเร็วที่สุด", def: "as soon as possible — เร่งด่วน", ex: "Please send it ASAP." },
  { id: "v14", w: "wrap up", pos: "phrasal verb", mean: "สรุปปิดท้าย", def: "ทำให้เสร็จหรือสรุปจบ", ex: "Let's wrap up the meeting." },
  { id: "v15", w: "reach out", pos: "phrasal verb", mean: "ติดต่อไปหา", def: "เริ่มติดต่อใครเพื่อขอความช่วยเหลือหรือคุย", ex: "Feel free to reach out anytime." },
  { id: "v16", w: "stakeholder", pos: "noun", mean: "ผู้มีส่วนได้ส่วนเสีย", def: "คนที่เกี่ยวข้องหรือได้รับผลจากโปรเจกต์", ex: "We need buy-in from all stakeholders." },
];
