import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import ClockCard from "./ClockCard.jsx";
import { DEFAULT_ORDER, ZONES } from "./zones.js";
import { offsetHours } from "./time.js";

const byId = Object.fromEntries(ZONES.map((z) => [z.id, z]));

function load(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : JSON.parse(v);
  } catch {
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function moveItem(list, id, toIndex) {
  const next = list.filter((x) => x !== id);
  next.splice(toIndex, 0, id);
  return next;
}

const btn =
  "whitespace-nowrap rounded-full border border-neutral-300 px-3 py-1 text-xs font-label outline-none transition-colors hover:border-violet-500 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-neutral-700 dark:hover:border-yellow-400 dark:focus-visible:ring-yellow-400";

const iconProps = {
  width: 14, height: 14, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true,
};
const SunIcon = () => (
  <svg {...iconProps}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
const MoonIcon = () => (
  <svg {...iconProps}>
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </svg>
);

export default function App() {
  const [now, setNow] = useState(() => new Date());
  const [hour12, setHour12] = useState(() => load("clock-12h", true));
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const [order, setOrder] = useState(() => {
    const o = load("clock-order", null);
    return Array.isArray(o) && o.length === DEFAULT_ORDER.length && DEFAULT_ORDER.every((id) => o.includes(id))
      ? o
      : DEFAULT_ORDER;
  });
  const [draggingId, setDraggingId] = useState(null);
  const [hoverId, setHoverId] = useState(null);
  const drag = useRef(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {}
  }, [dark]);

  useEffect(() => save("clock-12h", hour12), [hour12]);
  useEffect(() => save("clock-order", order), [order]);

  const gripProps = (id) => ({
    onPointerDown(e) {
      if (e.button !== 0) return;
      e.preventDefault();
      const el = e.currentTarget.closest("[data-id]");
      const r = el.getBoundingClientRect();
      drag.current = { el, gx: e.clientX - r.left, gy: e.clientY - r.top };
      e.currentTarget.setPointerCapture(e.pointerId);
      setHoverId(null);
      setDraggingId(id);
    },
    onPointerMove(e) {
      const d = drag.current;
      if (!d) return;
      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-id]");
      if (target && target.dataset.id !== id) {
        flushSync(() => setOrder((o) => moveItem(o, id, o.indexOf(target.dataset.id))));
      }
      d.el.style.transform = "none";
      const b = d.el.getBoundingClientRect();
      d.el.style.transform = `translate(${e.clientX - d.gx - b.left}px, ${e.clientY - d.gy - b.top}px)`;
    },
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
    onKeyDown(e) {
      const prev = e.key === "ArrowLeft" || e.key === "ArrowUp";
      const next = e.key === "ArrowRight" || e.key === "ArrowDown";
      if (!prev && !next) return;
      e.preventDefault();
      setOrder((o) => {
        const i = o.indexOf(id);
        const j = prev ? i - 1 : i + 1;
        return j < 0 || j >= o.length ? o : moveItem(o, id, j);
      });
    },
  });

  function endDrag() {
    if (drag.current) drag.current.el.style.transform = "";
    drag.current = null;
    setDraggingId(null);
  }

  const handleHover = (id) => {
    if (!drag.current) setHoverId(id);
  };

  const manilaOffset = offsetHours("Asia/Manila", now);
  const blurred = hoverId !== null && draggingId === null;

  return (
    <div className="flex h-dvh flex-col gap-2 overflow-hidden bg-white px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] font-text text-black transition-colors dark:bg-black dark:text-white">
      <header className="mx-auto flex w-full max-w-6xl flex-none items-center justify-between gap-2">
        <h1 className="text-sm font-strong whitespace-nowrap">
          <span className="text-violet-600 dark:text-violet-400">Manila</span> and US clocks
        </h1>
        <div className="flex items-center gap-1.5">
          <button type="button" className={btn} onClick={() => setHour12((h) => !h)}>
            {hour12 ? "24-hour" : "12-hour"}
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={dark}
            aria-label="Switch between light and dark mode"
            onClick={() => setDark((d) => !d)}
            className="flex items-center gap-0.5 rounded-full border border-neutral-300 p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-neutral-700 dark:focus-visible:ring-yellow-400"
          >
            <span
              className={`grid size-6 place-items-center rounded-full transition-colors ${
                dark ? "text-neutral-500" : "bg-yellow-300 text-black"
              }`}
            >
              <SunIcon />
            </span>
            <span
              className={`grid size-6 place-items-center rounded-full transition-colors ${
                dark ? "bg-violet-500 text-white" : "text-neutral-400"
              }`}
            >
              <MoonIcon />
            </span>
          </button>
        </div>
      </header>

      <main className="mx-auto min-h-0 w-full max-w-6xl flex-1">
        <div className="grid h-full grid-cols-1 gap-2.5 [--rows:6] [grid-template-rows:repeat(var(--rows),minmax(0,1fr))] min-[420px]:grid-cols-2 min-[420px]:[--rows:3] lg:grid-cols-3 lg:[--rows:2]">
          {order.map((id) => (
            <ClockCard
              key={id}
              zone={byId[id]}
              now={now}
              hour12={hour12}
              manilaOffset={manilaOffset}
              dragging={draggingId === id}
              hovered={hoverId === id && draggingId === null}
              onHover={handleHover}
              gripProps={gripProps(id)}
            />
          ))}
        </div>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl flex-none items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
        <span className="truncate">Drag the handle to rearrange · hover a card for its states</span>
        <span className="whitespace-nowrap">
          made by <span className="text-violet-600 dark:text-yellow-400">jeicooper</span>
        </span>
      </footer>

      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-20 bg-white/40 backdrop-blur-sm transition-opacity duration-150 dark:bg-black/50 ${
          blurred ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
