"use client";

import { Icon } from "@/components/icons";
import { PageHeader } from "@/components/PageHeader";
import { TONE_NAMES } from "@/lib/pinyin";
import { speak } from "@/lib/speech";
import { MASTERED_BOX, useStore, type Settings } from "@/lib/store";
import { cx, todayKey } from "@/lib/utils";

const TONE_DEMO = [
  { t: 1, py: "mā", zh: "妈", th: "แม่" },
  { t: 2, py: "má", zh: "麻", th: "ป่าน, ชา" },
  { t: 3, py: "mǎ", zh: "马", th: "ม้า" },
  { t: 4, py: "mà", zh: "骂", th: "ด่า" },
  { t: 5, py: "ma", zh: "吗", th: "ไหม (คำถาม)" },
];

function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left" role="switch" aria-checked={on}>
      <span>
        <span className="block font-medium">{label}</span>
        {hint && <span className="text-xs text-ink-soft">{hint}</span>}
      </span>
      <span className={cx("relative h-7 w-12 shrink-0 rounded-full transition", on ? "bg-jade" : "bg-line")}>
        <span className={cx("absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-6" : "left-1")} />
      </span>
    </button>
  );
}

export default function MePage() {
  const { state, streak, updateSettings, resetAll } = useStore();
  const s = state.settings;
  const set = (patch: Partial<Settings>) => updateSettings(patch);

  const learned = Object.keys(state.words).length;
  const mastered = Object.values(state.words).filter((w) => w.box >= MASTERED_BOX).length;
  const answers = Object.values(state.words).reduce((a, w) => ({ r: a.r + w.right, w: a.w + w.wrong }), { r: 0, w: 0 });
  const acc = answers.r + answers.w ? Math.round((answers.r / (answers.r + answers.w)) * 100) : 0;

  const days = Array.from({ length: 7 }, (_, k) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - k));
    const key = todayKey(d);
    return { key, xp: state.dayXp[key] ?? 0, label: ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"][d.getDay()] };
  });
  const maxXp = Math.max(s.dailyGoal, ...days.map((d) => d.xp));

  return (
    <div className="pb-6">
      <PageHeader title="ความคืบหน้าของฉัน" zh="我的" />

      <section className="grid grid-cols-2 gap-3 px-4">
        {[
          { icon: "flame", val: streak, label: "วันติดต่อกัน", c: "text-brand" },
          { icon: "bolt", val: state.xp, label: "XP ทั้งหมด", c: "text-gold" },
          { icon: "book", val: learned, label: "คำที่เคยฝึก", c: "text-sky" },
          { icon: "check", val: mastered, label: "คำที่จำได้แล้ว", c: "text-jade" },
        ].map((x) => (
          <div key={x.label} className="card flex items-center gap-3 p-3">
            <Icon name={x.icon} className={x.c} size={26} />
            <div>
              <p className="text-xl font-bold leading-tight">{x.val}</p>
              <p className="text-xs text-ink-soft">{x.label}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="card mx-4 mt-4 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">XP 7 วันล่าสุด</span>
          <span className="text-ink-soft">
            ตอบถูก {acc}% · เล่น {state.gamesPlayed} รอบ
          </span>
        </div>
        <div className="mt-4 flex h-32 items-end gap-2">
          {days.map((d) => (
            <div key={d.key} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-[10px] text-ink-faint">{d.xp || ""}</span>
              <div className="flex w-full flex-1 items-end">
                <div
                  className={cx("w-full rounded-t-md", d.xp >= s.dailyGoal ? "bg-jade" : d.xp > 0 ? "bg-brand" : "bg-surface-2")}
                  style={{ height: `${Math.max(4, (d.xp / maxXp) * 100)}%` }}
                  title={`${d.xp} XP`}
                />
              </div>
              <span className={cx("text-xs", d.key === todayKey() ? "font-bold text-ink" : "text-ink-soft")}>{d.label}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-faint">แท่งสีเขียว = ทำครบเป้าหมาย {s.dailyGoal} XP</p>
      </section>

      <section className="mx-4 mt-6">
        <h2 className="mb-2 font-semibold">เสียงวรรณยุกต์ 4+1 เสียง</h2>
        <div className="card grid grid-cols-5 divide-x divide-line overflow-hidden">
          {TONE_DEMO.map((d) => (
            <button key={d.t} onClick={() => speak(d.zh, s.rate)} className="flex flex-col items-center gap-0.5 py-3 hover:bg-surface-2" title={TONE_NAMES[d.t]}>
              <span className="font-han text-2xl" style={{ color: `var(--tone-${d.t})` }}>
                {d.zh}
              </span>
              <span className="text-sm font-semibold" style={{ color: `var(--tone-${d.t})` }}>
                {d.py}
              </span>
              <span className="text-[10px] text-ink-faint">{d.t === 5 ? "เบา" : `เสียง ${d.t}`}</span>
            </button>
          ))}
        </div>
        <p className="mt-1 text-xs text-ink-faint">แตะเพื่อฟังความต่างของแต่ละเสียง</p>
      </section>

      <section className="mx-4 mt-6">
        <h2 className="mb-2 font-semibold">การตั้งค่า</h2>
        <div className="card divide-y divide-line">
          <Toggle label="แสดงพินอิน" hint="แสดงพินอินเหนือตัวอักษรจีน" on={s.showPinyin} onChange={(v) => set({ showPinyin: v })} />
          <Toggle label="สีตามวรรณยุกต์" hint="แต่ละเสียงมีสีต่างกัน ช่วยจำเสียง" on={s.toneColors} onChange={(v) => set({ toneColors: v })} />
          <Toggle label="เสียงประกอบเกม" on={s.sound} onChange={(v) => set({ sound: v })} />

          <div className="px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="font-medium">ความเร็วเสียงอ่าน</span>
              <button onClick={() => speak("你好，我在学习汉语。", s.rate)} className="flex items-center gap-1 text-sm font-medium text-brand">
                <Icon name="volume" size={16} /> ทดลองฟัง
              </button>
            </div>
            <div className="mt-2 flex gap-2">
              {[
                { v: 0.6, l: "ช้า" },
                { v: 0.85, l: "ปกติ" },
                { v: 1, l: "เร็ว" },
              ].map((o) => (
                <button key={o.v} onClick={() => set({ rate: o.v })} className={cx("chip flex-1", s.rate === o.v && "chip-on")}>
                  {o.l}
                </button>
              ))}
            </div>
          </div>

          <div className="px-4 py-3">
            <span className="font-medium">เป้าหมาย XP ต่อวัน</span>
            <div className="mt-2 flex gap-2">
              {[30, 50, 100, 200].map((g) => (
                <button key={g} onClick={() => set({ dailyGoal: g })} className={cx("chip flex-1", s.dailyGoal === g && "chip-on")}>
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="px-4 py-3">
            <span className="font-medium">ธีม</span>
            <div className="mt-2 flex gap-2">
              {(
                [
                  { v: "system", l: "ตามระบบ" },
                  { v: "light", l: "สว่าง" },
                  { v: "dark", l: "มืด" },
                ] as const
              ).map((o) => (
                <button key={o.v} onClick={() => set({ theme: o.v })} className={cx("chip flex-1", s.theme === o.v && "chip-on")}>
                  {o.l}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-4 mt-6">
        <div className="card p-4">
          <p className="text-sm text-ink-soft">
            ความคืบหน้าทั้งหมดถูกเก็บไว้ในเครื่องนี้เท่านั้น ไม่มีการส่งข้อมูลออกไป
          </p>
          <button
            onClick={() => {
              if (confirm("ลบความคืบหน้า สถิติ และสมุดคำทั้งหมด? (การตั้งค่าจะยังอยู่)")) resetAll();
            }}
            className="mt-4 flex items-center gap-2 text-sm font-medium text-bad"
          >
            <Icon name="trash" size={16} /> เริ่มใหม่ทั้งหมด
          </button>
        </div>
      </section>
    </div>
  );
}
