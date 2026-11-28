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
  "rounded-full border border-neutral-300 px-4 py-2 text-sm outline-none transition-colors hover:border-violet-500 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-neutral-700 dark:hover:border-yellow-400 dark:focus-visible:ring-yellow-400";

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
    <div className="flex min-h-screen flex-col bg-white pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-black transition-colors dark:bg-black dark:text-white">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-5 pt-6">
        <h1 className="text-lg font-semibold">
          <span className="text-violet-600 dark:text-violet-400">Manila</span> and US clocks
        </h1>
        <div className="flex flex-wrap justify-end gap-2">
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

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-6">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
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
        <p className="mt-6 text-sm text-neutral-500 dark:text-neutral-400">
          Drag the handle on a card to rearrange. * Only part of the state is in this zone.
        </p>
      </main>

      <footer className="px-5 pb-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
        made by <span className="text-violet-600 dark:text-yellow-400">jeicooper</span>
      </footer>
    </div>
  );
}
