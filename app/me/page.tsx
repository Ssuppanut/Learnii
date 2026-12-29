"use client";

import Link from "next/link";
import { BackupCard } from "@/components/BackupCard";
import { Icon } from "@/components/icons";
import { PageHeader } from "@/components/PageHeader";
import { SpeakButton } from "@/components/SpeakButton";
import { ToneLine } from "@/components/ToneLine";
import { TONE_HINTS, TONE_NAMES } from "@/lib/pinyin";
import { VOICE_HELP } from "@/components/VoiceNotice";
import { useVoiceStatus } from "@/lib/speech";
import { MASTERED_BOX, useStore, type Settings } from "@/lib/store";
import { cx, todayKey } from "@/lib/utils";

/** Bar area height in px. */
const CHART_H = 96;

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
      <span className={cx("relative h-7 w-12 shrink-0 rounded-full transition", on ? "bg-jade" : "bg-ink-faint")}>
        <span className={cx("absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-6" : "left-1")} />
      </span>
    </button>
  );
}

export default function MePage() {
  const { state, streak, today, teachFirst, updateSettings, resetAll, setIntroStep } = useStore();
  const s = state.settings;
  const voice = useVoiceStatus();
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
      <PageHeader title="ความคืบหน้าของฉัน" />

      <dl className="grid grid-cols-2 gap-x-6 px-4">
        {[
          { val: mastered, label: "คำที่จำได้แล้ว" },
          { val: learned, label: "คำที่เคยฝึก" },
          { val: Object.keys(state.dayXp).length, label: "วันที่ฝึกทั้งหมด" },
          { val: state.xp, label: "XP ทั้งหมด" },
        ].map((x) => (
          <div key={x.label} className="flex items-baseline justify-between border-b border-line py-2">
            <dt className="text-sm text-ink-soft">{x.label}</dt>
            <dd className="text-2xl font-bold">{x.val}</dd>
          </div>
        ))}
      </dl>

      <section className="card mx-4 mt-4 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">XP 7 วันล่าสุด</span>
          <span className="text-ink-soft">
            ตอบถูก {acc}% · เล่น {state.gamesPlayed} รอบ
          </span>
        </div>
        <div className="relative mt-4 grid h-36 grid-cols-7 gap-2">
          {days.map((d) => (
            <div key={d.key} className="flex flex-col items-center">
              <span className="h-4 text-xs leading-4 text-ink-soft">{d.xp || ""}</span>
              <div className="flex w-full items-end" style={{ height: CHART_H }}>
                <div
                  className={cx("w-full rounded-t", d.xp >= s.dailyGoal ? "bg-jade" : d.xp > 0 ? "bg-brand" : "bg-line")}
                  style={{ height: d.xp > 0 ? Math.max(4, (d.xp / maxXp) * CHART_H) : 2 }}
                  title={`${d.xp} XP`}
                />
              </div>
              <span className={cx("mt-1 text-xs", d.key === today ? "font-bold text-ink" : "text-ink-soft")}>{d.label}</span>
            </div>
          ))}
          {/* Goal line */}
          <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-ink-faint" style={{ top: 16 + CHART_H * (1 - s.dailyGoal / maxXp) }} />
        </div>
        <p className="mt-2 text-xs text-ink-soft">เส้นประคือเป้าหมาย {s.dailyGoal} XP แท่งสีเขียวคือวันที่ทำครบ</p>
        <p className="mt-1 text-xs text-ink-soft">{streak >= 2 && <b className="text-ink">ฝึกต่อเนื่อง {streak} วัน </b>}หยุดได้ 2 วันในทุก 7 วัน โดยยังนับต่อเนื่อง</p>
      </section>

      <section className="mx-4 mt-6">
        <h2 className="font-semibold">วรรณยุกต์จีน</h2>
        <p className="text-sm text-ink-soft">คำว่า ma เปลี่ยนความหมายตามเสียงสูงต่ำ เส้นคือระดับเสียงจากต้นถึงท้ายพยางค์ แตะเพื่อฟัง</p>
        <ul className="mt-2 divide-y divide-line">
          {TONE_DEMO.map((d) => (
            <li key={d.t} className="flex items-center gap-3 py-1.5">
              <ToneLine tone={d.t} width={48} />
              <span className="w-10 text-lg font-semibold" style={{ color: `var(--tone-${d.t})` }}>
                {d.py}
              </span>
              <span className="font-han text-2xl" lang="zh-CN">
                {d.zh}
              </span>
              <span className="min-w-0 flex-1 text-sm leading-snug">
                {TONE_NAMES[d.t]} · {d.th}
                <span className="block text-xs text-ink-soft">{TONE_HINTS[d.t]}</span>
              </span>
              <SpeakButton text={d.zh} size="sm" label={`ฟัง ${d.py}`} />
            </li>
          ))}
        </ul>
        <Link href="/sounds" className="mt-1 flex min-h-[48px] items-center justify-between border-t border-line font-medium">
          <span>
            อ่านพินอินให้ถูก <span className="text-sm font-normal text-ink-soft">4 บท บทละ 2 นาที</span>
          </span>
          <Icon name="right" size={18} className="text-ink-faint" />
        </Link>
      </section>

      <section className="mx-4 mt-6">
        <h2 className="mb-2 font-semibold">การตั้งค่า</h2>
        <div className="card divide-y divide-line">
          <Toggle label="แสดงพินอิน" hint="แสดงพินอินเหนือตัวอักษรจีน" on={s.showPinyin} onChange={(v) => set({ showPinyin: v })} />
          <Toggle label="สีตามวรรณยุกต์" hint="แต่ละเสียงมีสีต่างกัน ช่วยจำเสียง" on={s.toneColors} onChange={(v) => set({ toneColors: v })} />
          <Toggle label="สอนคำใหม่ก่อนถาม" hint="ในเกมคำศัพท์ รอบละไม่เกิน 5 คำใหม่" on={teachFirst} onChange={(v) => set({ teachFirst: v })} />
          <Toggle label="เสียงประกอบเกม" on={s.sound} onChange={(v) => set({ sound: v })} />

          <div className="px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="font-medium">ความเร็วเสียงอ่าน</span>
              <SpeakButton text="你好，我在学习汉语。" size="sm" label="ทดลองฟัง" />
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
            {voice === "none" && <p className="mt-2 text-sm text-ink-soft">เครื่องนี้ไม่มีเสียงภาษาจีน {VOICE_HELP}</p>}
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

      <BackupCard />

      <section className="mx-4 mt-6">
        <div className="card p-4">
          <Link href="/start" onClick={() => state.introStep === "end" && setIntroStep("")} className="mb-2 flex min-h-[44px] items-center justify-between font-medium">
            เรียนบทแรกอีกครั้ง <Icon name="right" size={18} className="text-ink-faint" />
          </Link>
          <button
            onClick={() => {
              if (confirm("ลบความคืบหน้า สถิติ และสมุดคำทั้งหมด? (การตั้งค่าจะยังอยู่)") && !resetAll()) alert("ลบไม่สำเร็จ เบราว์เซอร์ไม่ให้เขียนข้อมูลลงเครื่อง ข้อมูลเดิมยังอยู่ครบ");
            }}
            className="mt-2 flex min-h-[44px] items-center gap-2 text-sm font-medium text-bad"
          >
            <Icon name="trash" size={16} /> เริ่มใหม่ทั้งหมด
          </button>
        </div>
      </section>

      <p className="mx-4 mt-6 text-sm text-ink-soft">
        ข้อมูลลำดับขีดจาก Make Me a Hanzi และ Arphic Technology แสดงด้วย Hanzi Writer (MIT)
        <Link href="/credits" className="flex min-h-[44px] items-center font-medium underline underline-offset-4">
          เครดิตและสัญญาอนุญาต
        </Link>
      </p>
    </div>
  );
}
