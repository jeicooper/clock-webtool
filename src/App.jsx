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

const CheckIcon = () => (
  <svg {...iconProps}>
    <path d="M5 13l4 4L19 7" />
  </svg>
);
const ListIcon = () => (
  <svg {...iconProps}>
    <path d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);
const GridIcon = () => (
  <svg {...iconProps}>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  </svg>
);

function ViewToggle({ view, onChange }) {
  const seg = (value, label, Icon) => {
    const on = view === value;
    return (
      <button
        type="button"
        role="radio"
        aria-checked={on}
        aria-label={label}
        onClick={() => onChange(value)}
        className={`flex items-center gap-1 rounded-full px-2.5 py-1 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-violet-500 dark:focus-visible:ring-yellow-400 ${
          on
            ? "bg-violet-100 text-violet-700 dark:bg-violet-500/25 dark:text-violet-200"
            : "text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white"
        }`}
      >
        {on && <CheckIcon />}
        <Icon />
      </button>
    );
  };
  return (
    <div
      role="radiogroup"
      aria-label="Layout"
      className="flex items-center rounded-full border border-neutral-300 p-0.5 dark:border-neutral-700"
    >
      {seg("list", "List view", ListIcon)}
      {seg("grid", "Grid view", GridIcon)}
    </div>
  );
}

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
  const [view, setView] = useState(() => (load("clock-view", "grid") === "list" ? "list" : "grid"));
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
  useEffect(() => save("clock-view", view), [view]);

  const rafId = useRef(0);

  // Runs at most once per frame while dragging.
  function step(id) {
    const d = drag.current;
    if (!d) return;
    const grid = d.el.parentElement;

    // Slots never move while dragging, so picking the slot closest to the
    // dragged card's center is stable: no flicker and no waiting between swaps.
    const cx = d.x - d.gx + d.w / 2;
    const cy = d.y - d.gy + d.h / 2;
    let best = 0;
    let bestDist = Infinity;
    d.slots.forEach((s, i) => {
      const dist = (s.x - cx) ** 2 + (s.y - cy) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });

    const kids = Array.from(grid.children);
    if (kids.indexOf(d.el) !== best) {
      // FLIP: remember where each card is now, reorder, then glide from there.
      const from = new Map(kids.map((c) => [c, c.getBoundingClientRect()]));
      kids.forEach((c) => c !== d.el && c.getAnimations().forEach((a) => a.cancel()));
      flushSync(() => setOrder((o) => moveItem(o, id, best)));
      from.forEach((f, c) => {
        if (c === d.el) return;
        const t = c.getBoundingClientRect();
        const dx = f.left - t.left;
        const dy = f.top - t.top;
        if (dx || dy) {
          c.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], {
            duration: 200,
            easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
          });
        }
      });
    }

    // Keep the dragged card under the pointer.
    const b = d.el.getBoundingClientRect();
    d.tx = d.x - d.gx - (b.left - d.tx);
    d.ty = d.y - d.gy - (b.top - d.ty);
    d.el.style.transform = `translate(${d.tx}px, ${d.ty}px)`;
  }

  const gripProps = (id) => ({
    // Pressing anywhere on a card starts a drag once the pointer moves a few pixels.
    onPointerDown(e) {
      if (e.button !== 0) return;
      e.preventDefault();
      const el = e.currentTarget.closest("[data-id]");
      const grid = el.parentElement;
      Array.from(grid.children).forEach((c) => c.getAnimations().forEach((a) => a.cancel()));
      const r = el.getBoundingClientRect();
      const slots = Array.from(grid.children, (c) => {
        const b = c.getBoundingClientRect();
        return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
      });

      // Listen on the window, not the card: React moves the card's DOM node when
      // the order changes, and a moved node loses pointer capture mid-drag.
      const onMove = (ev) => {
        const d = drag.current;
        if (!d) return;
        d.x = ev.clientX;
        d.y = ev.clientY;
        if (!d.active) {
          if (Math.hypot(d.x - d.sx, d.y - d.sy) < 4) return;
          d.active = true;
          document.body.style.userSelect = "none";
          el.style.willChange = "transform";
          setHoverId(null);
          setDraggingId(id);
        }
        if (!rafId.current) {
          rafId.current = requestAnimationFrame(() => {
            rafId.current = 0;
            step(id);
          });
        }
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", endDrag);
      window.addEventListener("pointercancel", endDrag);

      drag.current = {
        el, slots, w: r.width, h: r.height,
        gx: e.clientX - r.left, gy: e.clientY - r.top,
        sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY,
        tx: 0, ty: 0, active: false,
        stop() {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", endDrag);
          window.removeEventListener("pointercancel", endDrag);
        },
      };
    },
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
    cancelAnimationFrame(rafId.current);
    rafId.current = 0;
    const d = drag.current;
    if (d) {
      d.stop();
      if (d.active) {
        const { el, tx, ty } = d;
        el.style.transform = "";
        el.style.willChange = "";
        if (tx || ty) {
          // Glide into the slot instead of snapping.
          el.style.zIndex = "40";
          el.animate([{ transform: `translate(${tx}px, ${ty}px)` }, { transform: "none" }], {
            duration: 160,
            easing: "ease-out",
          }).onfinish = () => (el.style.zIndex = "");
        }
      }
    }
    document.body.style.userSelect = "";
    drag.current = null;
    setDraggingId(null);
  }

  const handleHover = (id) => {
    if (!drag.current) setHoverId(id);
  };

  const manilaOffset = offsetHours("Asia/Manila", now);
  const wrap = view === "list" ? "max-w-3xl" : "max-w-6xl";
  const gridCls =
    view === "list"
      ? "grid-cols-1 [--rows:6]"
      : "grid-cols-1 [--rows:6] min-[420px]:grid-cols-2 min-[420px]:[--rows:3] lg:grid-cols-3 lg:[--rows:2]";
  const blurred = hoverId !== null && draggingId === null;

  return (
    <div className={`flex h-dvh flex-col gap-2 overflow-hidden bg-white px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] font-text text-black transition-colors dark:bg-black dark:text-white ${draggingId ? "[&_*]:cursor-grabbing!" : ""}`}>
      <header className={`mx-auto flex w-full ${wrap} flex-none items-center justify-between gap-2`}>
        <h1 className="min-w-0 truncate text-sm font-strong">
          <span className="text-violet-600 dark:text-violet-400">Manila</span> and US clocks
        </h1>
        <div className="flex flex-none items-center gap-1.5">
          <ViewToggle view={view} onChange={setView} />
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

      <main className={`mx-auto min-h-0 w-full ${wrap} flex-1`}>
        <div className={`grid h-full gap-2.5 [grid-template-rows:repeat(var(--rows),minmax(0,1fr))] ${gridCls}`}>
          {order.map((id) => (
            <ClockCard
              key={id}
              zone={byId[id]}
              now={now}
              hour12={hour12}
              view={view}
              manilaOffset={manilaOffset}
              dragging={draggingId === id}
              hovered={hoverId === id && draggingId === null}
              onHover={handleHover}
              gripProps={gripProps(id)}
            />
          ))}
        </div>
      </main>

      <footer className={`mx-auto flex w-full ${wrap} flex-none items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400`}>
        <span className="truncate">Drag the handle to rearrange · hover a card for its states</span>
        <span className="whitespace-nowrap">
          made by <span className="text-violet-600 dark:text-yellow-400">jeicooper</span>
        </span>
      </footer>

      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-20 bg-white/40 backdrop-blur-sm transition-[opacity,visibility] duration-150 dark:bg-black/50 ${
          blurred ? "visible opacity-100" : "invisible opacity-0"
        }`}
      />
    </div>
  );
}