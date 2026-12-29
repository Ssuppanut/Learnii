import { readFileSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { Icon } from "@/components/icons";

export const metadata = { title: "เครดิตและสัญญาอนุญาต — Learnii 汉语" };

// Read while building; scripts/copy-strokes.mjs puts the files there. They are shown unchanged.
const licence = (file: string) => readFileSync(join(process.cwd(), "public/strokes", file), "utf8");

export default function CreditsPage() {
  const items = [
    { title: "ข้อมูลลำดับขีด", by: "Make Me a Hanzi (Shaunak Kishore) และ Arphic Technology Co., Ltd. ผ่านแพ็กเกจ hanzi-writer-data", name: "Arphic Public License", text: licence("ARPHICPL.TXT"), file: "/strokes/ARPHICPL.TXT" },
    { title: "โปรแกรมแสดงและตรวจลำดับขีด", by: "Hanzi Writer (David Chanin)", name: "MIT License", text: licence("HANZI-WRITER-LICENSE.txt"), file: "/strokes/HANZI-WRITER-LICENSE.txt" },
  ];
  return (
    <div className="px-4 pb-6">
      <div className="py-2">
        <Link href="/me" className="-ml-2 inline-flex min-h-[44px] items-center gap-1 px-2 text-ink-soft">
          <Icon name="left" /> ฉัน
        </Link>
      </div>
      <h1 className="text-2xl font-bold">เครดิตและสัญญาอนุญาต</h1>
      {items.map((x) => (
        <section key={x.file} className="mt-6 border-t border-line pt-4">
          <h2 className="font-semibold">{x.title}</h2>
          <p className="text-ink-soft">{x.by}</p>
          <details className="group">
            <summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-1 font-medium text-sky [&::-webkit-details-marker]:hidden">
              อ่าน {x.name} ฉบับเต็ม <Icon name="right" size={15} className="transition-transform group-open:rotate-90" />
            </summary>
            <pre lang="en" className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed">
              {x.text}
            </pre>
          </details>
          <a href={x.file} download className="inline-flex min-h-[44px] items-center text-sm font-medium text-ink-soft underline underline-offset-4">
            บันทึกไฟล์สัญญา
          </a>
        </section>
      ))}
    </div>
  );
}
