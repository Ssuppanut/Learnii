# Learnii 🗣️

แอปเรียน **ภาษาอังกฤษเพื่อสื่อสารในที่ทำงาน** สำหรับคนไทยวัยทำงาน — mobile-first, ติดตั้งเป็น PWA ลงมือถือได้
โฟกัสการใช้งานจริงในออฟฟิศ ไม่ใช่ท่องแกรมมาร์

สร้างด้วย **Next.js (App Router) · React · TypeScript · Tailwind CSS**

## ฟีเจอร์หัวใจ

| ฟีเจอร์ | รายละเอียด |
|---|---|
| 💬 **บทสนทนาในที่ทำงาน** | 6 สถานการณ์จริง (standup, 1:1 หัวหน้า, พรีเซนต์ลูกค้า, คุยเล่น, ปฏิเสธอย่างสุภาพ, ตอบอีเมล) เลือกคำตอบที่โปรที่สุด พร้อม coach tip อธิบายว่าทำไม |
| 🎙️ **ฝึกพูด + ออกเสียง (AI)** | ฟังเสียงต้นแบบ (Text-to-Speech) แล้วอัดเสียงพูดตาม ระบบรู้จำเสียง (Speech Recognition) ให้คะแนนเป็น % และไฮไลต์คำที่ออกเสียงถูก/ผิดทันที |
| 🗂️ **คลังศัพท์/สำนวนธุรกิจ** | Flashcard 16 คำ/สำนวนที่ใช้บ่อยในงาน พร้อมระบบทบทวนซ้ำ (spaced repetition) |
| 📈 **ติดตามความก้าวหน้า** | สตรีค, XP, เลเวล, กราฟกิจกรรม 7 วัน, ความจำศัพท์รายคำ — เก็บใน `localStorage` |

## เริ่มใช้งาน

```bash
npm install
npm run dev      # เปิด http://localhost:3000
```

คำสั่งอื่น: `npm run build` (โปรดักชัน) · `npm run start` (รันหลัง build) · `npm run lint`

## โครงสร้างโปรเจกต์

```
app/
  layout.tsx              # root layout, ฟอนต์, PWA metadata, providers
  globals.css             # design tokens + component styles (light/dark)
  page.tsx                # หน้าหลัก (dashboard)
  conversations/          # รายการบทสนทนา + ตัวเล่นบทสนทนา [id]
  speaking/               # รายการประโยคฝึกพูด + หน้าอัดเสียง [id]
  vocab/page.tsx          # flashcard + spaced repetition
  progress/page.tsx       # สถิติความก้าวหน้า
components/               # AppShell, BottomNav, PageHeader, ThemeToggle, TtsButton, icons
lib/
  content.ts              # เนื้อหา: บทสนทนา / ประโยคฝึกพูด / คลังศัพท์
  store.tsx               # React Context + localStorage (state, streak, XP, SRS)
  speech.ts               # Web Speech API (TTS + speech-recognition scoring)
  types.ts                # TypeScript types
public/                   # manifest.webmanifest, icon.svg (PWA)
prototype/index.html      # prototype เดิม (ไฟล์เดียว) เก็บไว้อ้างอิง
```

## แนวคิดการออกแบบ (UX/UI)

- **Mobile-first จริง** — จำลองกรอบมือถือบน desktop, bottom tab 5 แท็บ, พื้นที่แตะขนาดเหมาะมือ
- **Palette:** teal (แบรนด์/ความก้าวหน้า) · amber (streak) · coral (โหมดฝึกพูด) — เลี่ยงเขียว Duolingo
- **Type:** `IBM Plex Sans Thai` (UI ไทย) + `Sora` (ประโยคอังกฤษเป้าหมาย ให้เด่นออกจาก UI)
- รองรับ **โหมดสว่าง/มืด** อัตโนมัติตามระบบ และสลับเองได้ (ปุ่มมุมขวาบน)
- ธีมทั้งหมดคุมด้วย CSS variables ใน `globals.css` — ปรับแบรนด์ได้จากที่เดียว

## หมายเหตุเทคนิค

- **Web Speech API** ใช้ได้ดีที่สุดใน **Chrome / Edge** (การรู้จำเสียงต้องต่อเน็ต + อนุญาตไมโครโฟน)
  เบราว์เซอร์ที่ไม่รองรับจะสลับเป็นโหมด "ฟัง-พูดตาม" อัตโนมัติ
- **State** เก็บใน `localStorage` ผ่าน `StoreProvider` — ยังไม่มีระบบล็อกอิน
  โครงสร้าง store แยกไว้ชัดเจน พร้อมต่อ backend/auth ทีหลังได้ทันที

## ทิศทางพัฒนาต่อ

- ต่อ AI จริง (Claude API) ให้บทสนทนาโต้ตอบอิสระ + ตรวจ/ให้ feedback ภาษาที่เขียน (ต้องเพิ่ม API route)
- ประเมินการออกเสียงระดับหน่วยเสียง (phoneme) ที่แม่นกว่าการเทียบคำ
- ระบบผู้ใช้ + ซิงก์ข้ามอุปกรณ์ (เช่น Supabase), การแจ้งเตือนเรียนรายวัน
- คอนเทนต์ตามสายงาน (dev, sales, marketing, support) และระดับ CEFR
- **ก่อนขึ้นโปรดักชัน:** อัปเกรดเป็น Next.js 15+ เพื่อปิดช่องโหว่ DoS ที่ยังค้างในสาย 14.x
