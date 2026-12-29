# Learnii 汉语

แอปฝึกภาษาจีน (HSK 1–2) สำหรับคนไทย ใช้บนมือถือเป็นหลัก Next.js 14 App Router + TypeScript + Tailwind, PWA
ยังไม่มี backend: ความคืบหน้าเก็บใน localStorage คีย์ `learnii-zh-v1` (`lib/store.tsx`)

## คำสั่ง
- `npm run dev` / `npm run build` / `npx tsc --noEmit` / `npm run check-data` (ตรวจคำศัพท์)
- ทดสอบในเบราว์เซอร์: `npm run build && npx next start -p 3123` แล้วใช้ Playwright (`require('playwright')` มีติดตั้งในเครื่อง cloud แล้ว ห้ามเพิ่มลง package.json)
- ก่อน build ใหม่ให้ปิด server เก่าด้วย `pkill -f next-server` ไม่อย่างนั้นจะได้ build เก่า

## กติกา
- ข้อความใน UI เป็นภาษาไทยที่คนเริ่มเรียนอ่านเข้าใจ ภาษาจีนใส่ `lang="zh-CN"`
- ข้อมูลใน localStorage ของผู้ใช้เดิมต้องยังใช้ได้ (เพิ่มฟิลด์พร้อมค่าเริ่มต้น ห้ามเปลี่ยนคีย์)
- สีมาจากตัวแปรใน `app/globals.css` รองรับทั้งสว่างและมืด ยกเว้นฉากเกมฝนอักษรที่มืดเสมอ
- เกมแนวเดียวกับแอปอื่นทำได้ แต่ห้ามลอกชื่อ ตัวละคร ภาพ หรือฉาก
- branch Production ของ Vercel คือ `claude/english-learning-app-work-4llw7l` ห้าม push ไปที่นั่นถ้าเจ้าของไม่ได้สั่ง

## ทีม agent (`.claude/agents/`)
auditor ตรวจ → `docs/audit/` · researcher หาข้อมูล → `docs/research/` · builder อ่านทั้งสองแล้วแก้โค้ด → auditor ตรวจซ้ำ
