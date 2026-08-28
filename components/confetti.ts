export function burst() {
  if (typeof document === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const app = document.getElementById("app");
  if (!app) return;
  const cols = ["#0E7A6E", "#F5A524", "#FF6B57", "#2E9E6B"];
  for (let i = 0; i < 26; i++) {
    const s = document.createElement("div");
    s.className = "spark";
    s.style.background = cols[i % cols.length];
    s.style.left = 45 + Math.random() * 10 + "%";
    s.style.top = "40%";
    app.appendChild(s);
    const ang = Math.random() * Math.PI * 2;
    const dist = 90 + Math.random() * 140;
    const anim = s.animate(
      [
        { transform: "translate(0,0) rotate(0)", opacity: 1 },
        {
          transform: `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist + 120}px) rotate(${Math.random() * 540}deg)`,
          opacity: 0,
        },
      ],
      { duration: 900 + Math.random() * 500, easing: "cubic-bezier(.2,.6,.3,1)" }
    );
    anim.onfinish = () => s.remove();
  }
}
