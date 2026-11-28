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
  "whitespace-nowrap rounded-full border border-neutral-300 px-3 py-1 text-xs font-medium outline-none transition-colors hover:border-violet-500 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-neutral-700 dark:hover:border-yellow-400 dark:focus-visible:ring-yellow-400";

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
      setDraggingId(id);
    },
    onPointerMove(e) {
      const d = drag.current;
      if (!d) return;
      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-id]");
      if (target && target.dataset.id !== id) {
        flushSync(() =>
          setOrder((o) => moveItem(o, id, o.indexOf(target.dataset.id)))
        );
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

  const manilaOffset = offsetHours("Asia/Manila", now);

  return (
    <div className="flex h-dvh flex-col gap-2 bg-white px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] text-black transition-colors dark:bg-black dark:text-white">
      <header className="mx-auto flex w-full max-w-6xl flex-none items-center justify-between gap-2">
        <h1 className="whitespace-nowrap text-sm font-bold">
          <span className="text-violet-600 dark:text-violet-400">Manila</span> and US clocks
        </h1>
        <div className="flex gap-1.5">
          <button type="button" className={btn} onClick={() => setHour12((h) => !h)}>
            {hour12 ? "24-hour" : "12-hour"}
          </button>
          <button type="button" className={btn} onClick={() => setOrder(DEFAULT_ORDER)}>
            Reset layout
          </button>
          <button
            type="button"
            className={btn}
            onClick={() => setDark((d) => !d)}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {dark ? "Light mode" : "Dark mode"}
          </button>
        </div>
      </header>

      <main className="mx-auto min-h-0 w-full max-w-6xl flex-1 overflow-y-auto">
        <div className="grid h-full grid-cols-1 gap-2 [--rows:6] [grid-template-rows:repeat(var(--rows),minmax(min-content,1fr))] min-[420px]:grid-cols-2 min-[420px]:[--rows:3] lg:grid-cols-3 lg:[--rows:2]">
          {order.map((id) => (
            <ClockCard
              key={id}
              zone={byId[id]}
              now={now}
              hour12={hour12}
              manilaOffset={manilaOffset}
              dragging={draggingId === id}
              gripProps={gripProps(id)}
            />
          ))}
        </div>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl flex-none items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
        <span>Drag the handle to rearrange · * part of the state</span>
        <span>
          made by <span className="text-violet-600 dark:text-yellow-400">jeicooper</span>
        </span>
      </footer>
    </div>
  );
}
