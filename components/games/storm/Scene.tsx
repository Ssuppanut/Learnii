// Night scene for 字雨: sky, stars, ink-wash mountains and the city wall the player defends.
import { useMemo } from "react";

/** Small seeded random so the stars are identical on server and client. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export const SKY = "linear-gradient(180deg, #0b1020 0%, #161d38 45%, #2a2346 75%, #3b2a44 100%)";

export function Stars({ count = 46 }: { count?: number }) {
  const stars = useMemo(() => {
    const r = seeded(7);
    return Array.from({ length: count }, () => ({
      x: r() * 100,
      y: r() * 70,
      s: r() < 0.15 ? 3 : r() < 0.5 ? 2 : 1.5,
      d: 2 + r() * 4,
      delay: r() * 4,
    }));
  }, [count]);
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {stars.map((st, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-[#f4ead2]"
          style={{
            left: `${st.x}%`,
            top: `${st.y}%`,
            width: st.s,
            height: st.s,
            animation: `storm-twinkle ${st.d}s ease-in-out ${st.delay}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

/** Layered mountains + crenellated wall with lanterns, anchored to the bottom of the sky. */
export function Horizon({ flash }: { flash?: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0" aria-hidden>
      <svg viewBox="0 0 400 140" preserveAspectRatio="none" className="block h-[120px] w-full">
        <path d="M0 70 L40 40 L75 62 L120 22 L165 58 L200 35 L245 64 L290 18 L330 52 L370 34 L400 50 L400 140 L0 140Z" fill="#232a48" opacity=".9" />
        <path d="M0 92 L55 66 L95 84 L150 58 L210 88 L260 64 L310 86 L360 70 L400 82 L400 140 L0 140Z" fill="#1a1f37" />
      </svg>
      {/* Wall */}
      <div className="relative -mt-[34px] h-[50px]">
        <div className="absolute inset-x-0 top-0 flex h-[12px]">
          {Array.from({ length: 22 }, (_, i) => (
            <span key={i} className="flex-1" style={{ background: i % 2 ? "transparent" : "#5a2a24" }} />
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-0 top-[12px] bg-[#5a2a24]">
          <div
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "linear-gradient(#3e1c18 1px, transparent 1px), linear-gradient(90deg, #3e1c18 1px, transparent 1px)",
              backgroundSize: "26px 13px",
            }}
          />
          {[12, 37, 63, 88].map((x) => (
            <span key={x} className="absolute top-1 h-4 w-3 -translate-x-1/2 rounded-sm bg-[#ffb347] shadow-[0_0_14px_6px_rgba(255,170,70,.45)]" style={{ left: `${x}%` }} />
          ))}
        </div>
        {flash && <div className="storm-flash absolute inset-0 bg-[#ff4d3d]" />}
      </div>
    </div>
  );
}

export const WALL_HEIGHT = 50;
