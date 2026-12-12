import { useEffect, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import ClockCard, { PinIcon } from "./ClockCard.jsx";
import { DEFAULT_ORDER, ZONES } from "./zones.js";
import { offsetHours } from "./time.js";
import { useAccurateNow } from "./useNow.js";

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

const validOrder = (o) =>
  Array.isArray(o) && o.length === DEFAULT_ORDER.length && DEFAULT_ORDER.every((id) => o.includes(id));

const btn =
  "whitespace-nowrap rounded-full border border-neutral-300 px-3 py-1 text-xs font-label outline-none transition-colors hover:border-violet-500 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-neutral-700 dark:hover:border-yellow-400 dark:focus-visible:ring-yellow-400";
const iconBtn =
  "grid size-8 flex-none place-items-center rounded-full border border-neutral-300 outline-none transition-colors hover:border-violet-500 focus-visible:ring-2 focus-visible:ring-violet-500 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-neutral-300 dark:border-neutral-700 dark:hover:border-yellow-400 dark:focus-visible:ring-yellow-400 dark:disabled:hover:border-neutral-700";
const iconOn =
  "border-violet-500 bg-violet-100 text-violet-700 dark:border-violet-400 dark:bg-violet-500/25 dark:text-violet-200";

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
const PopoutIcon = () => (
  <svg {...iconProps}>
    <path d="M15 3h6v6M10 14L21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
  </svg>
);
const ExpandIcon = () => (
  <svg {...iconProps}>
    <path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3" />
  </svg>
);
const CompressIcon = () => (
  <svg {...iconProps}>
    <path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3" />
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

const isPopup = new URLSearchParams(window.location.search).get("popup") === "1";
const pipSupported = "documentPictureInPicture" in window;

export default function App() {
  const [pip, setPip] = useState(null); // the always-on-top window, while it is open
  const now = useAccurateNow(pip);
  const [hour12, setHour12] = useState(() => load("clock-12h", true));
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const [order, setOrder] = useState(() => {
    const o = load("clock-order", null);
    return validOrder(o) ? o : DEFAULT_ORDER;
  });
  const [view, setView] = useState(() => (load("clock-view", "grid") === "list" ? "list" : "grid"));
  const [pinned, setPinned] = useState(() => {
    const p = load("clock-pinned", []);
    return Array.isArray(p) ? p.filter((id) => byId[id]) : [];
  });
  const [pinnedOnly, setPinnedOnly] = useState(() => load("clock-pinned-only", false) === true);
  const [fullscreen, setFullscreen] = useState(false);
  const [draggingId, setDraggingId] = useState(null);
  const [hoverId, setHoverId] = useState(null);
  const drag = useRef(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {}
  }, [dark]);

  useEffect(() => {
    if (pip) pip.document.documentElement.classList.toggle("dark", dark);
  }, [pip, dark]);

  useEffect(() => save("clock-12h", hour12), [hour12]);
  useEffect(() => save("clock-order", order), [order]);
  useEffect(() => save("clock-view", view), [view]);
  useEffect(() => save("clock-pinned", pinned), [pinned]);
  useEffect(() => save("clock-pinned-only", pinnedOnly), [pinnedOnly]);

  // Keep the pop-out window and the main window in sync.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === "theme") return setDark(e.newValue === "dark");
      let v = null;
      try {
        v = e.newValue === null ? null : JSON.parse(e.newValue);
      } catch {
        return;
      }
      if (e.key === "clock-12h" && typeof v === "boolean") setHour12(v);
      else if (e.key === "clock-view") setView(v === "list" ? "list" : "grid");
      else if (e.key === "clock-order" && validOrder(v)) setOrder(v);
      else if (e.key === "clock-pinned" && Array.isArray(v)) setPinned(v.filter((id) => byId[id]));
      else if (e.key === "clock-pinned-only") setPinnedOnly(v === true);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    const onChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const filtering = pinnedOnly && pinned.length > 0;
  const visible = filtering ? order.filter((id) => pinned.includes(id)) : order;
  const count = visible.length;

  const togglePin = (id) =>
    setPinned((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  function popOut() {
    const w = 460;
    const h = 720;
    const left = Math.max(0, window.screenX + window.outerWidth - w - 24);
    const top = window.screenY + 60;
    window.open(
      `${window.location.pathname}?popup=1`,
      "clocks-popup",
      `popup=yes,width=${w},height=${h},left=${left},top=${top}`
    );
  }

  // Chrome and Edge can float a small window that stays above every other window.
  async function floatOnTop() {
    try {
      const w = await window.documentPictureInPicture.requestWindow({ width: 460, height: 640 });
      [...document.styleSheets].forEach((sheet) => {
        try {
          const style = document.createElement("style");
          style.textContent = [...sheet.cssRules].map((r) => r.cssText).join("");
          w.document.head.appendChild(style);
        } catch {
          if (!sheet.href) return;
          const link = document.createElement("link");
          link.rel = "stylesheet";
          link.href = sheet.href;
          w.document.head.appendChild(link);
        }
      });
      w.document.title = "US & PH Clocks";
      w.document.documentElement.classList.toggle("dark", dark);
      w.addEventListener("pagehide", () => setPip(null));
      setPip(w);
    } catch {
      popOut();
    }
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  }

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
      const targetId = kids[best].dataset.id;
      flushSync(() => setOrder((o) => moveItem(o, id, o.indexOf(targetId))));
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
      const win = el.ownerDocument.defaultView;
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
          el.ownerDocument.body.style.userSelect = "none";
          el.style.willChange = "transform";
          setHoverId(null);
          setDraggingId(id);
        }
        if (!rafId.current) {
          rafId.current = win.requestAnimationFrame(() => {
            rafId.current = 0;
            step(id);
          });
        }
      };
      win.addEventListener("pointermove", onMove);
      win.addEventListener("pointerup", endDrag);
      win.addEventListener("pointercancel", endDrag);

      drag.current = {
        el, win, slots, w: r.width, h: r.height,
        gx: e.clientX - r.left, gy: e.clientY - r.top,
        sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY,
        tx: 0, ty: 0, active: false,
        stop() {
          win.removeEventListener("pointermove", onMove);
          win.removeEventListener("pointerup", endDrag);
          win.removeEventListener("pointercancel", endDrag);
        },
      };
    },
    onKeyDown(e) {
      const prev = e.key === "ArrowLeft" || e.key === "ArrowUp";
      const next = e.key === "ArrowRight" || e.key === "ArrowDown";
      if (!prev && !next) return;
      e.preventDefault();
      const i = visible.indexOf(id);
      const j = prev ? i - 1 : i + 1;
      if (j < 0 || j >= visible.length) return;
      const targetId = visible[j];
      setOrder((o) => moveItem(o, id, o.indexOf(targetId)));
    },
  });

  function endDrag() {
    const d = drag.current;
    (d ? d.win : window).cancelAnimationFrame(rafId.current);
    rafId.current = 0;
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
    (d ? d.el.ownerDocument : document).body.style.userSelect = "";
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
      ? "[--cols:1] [--rows:var(--r1)]"
      : "[--cols:1] [--rows:var(--r1)] min-[420px]:[--cols:var(--c2)] min-[420px]:[--rows:var(--r2)] lg:[--cols:var(--c3)] lg:[--rows:var(--r3)]";
  const gridVars = {
    "--r1": String(count),
    "--r2": String(Math.ceil(count / 2)),
    "--r3": String(Math.ceil(count / 3)),
    "--c2": String(Math.min(2, count)),
    "--c3": String(Math.min(3, count)),
  };
  const blurred = hoverId !== null && draggingId === null;

  const ui = (
    <div className={`flex h-dvh flex-col gap-2 overflow-hidden bg-white px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] font-text text-black transition-colors dark:bg-black dark:text-white ${draggingId ? "[&_*]:cursor-grabbing!" : ""}`}>
      <header className={`mx-auto flex w-full ${wrap} flex-none items-center justify-between gap-2`}>
        <h1 className="min-w-0 truncate text-sm font-strong">
          <span className="text-violet-600 dark:text-violet-400">US &amp; PH</span> Clocks
        </h1>
        <div className="flex flex-none items-center gap-1.5">
          <ViewToggle view={view} onChange={setView} />
          <button type="button" className={btn} onClick={() => setHour12((h) => !h)}>
            {hour12 ? "24-hour" : "12-hour"}
          </button>
          <button
            type="button"
            aria-pressed={filtering}
            disabled={pinned.length === 0}
            title={pinned.length === 0 ? "Pin a clock first" : filtering ? "Show all clocks" : "Show pinned clocks only"}
            aria-label={filtering ? "Show all clocks" : "Show pinned clocks only"}
            onClick={() => setPinnedOnly((v) => !v)}
            className={`${iconBtn} ${filtering ? iconOn : "text-neutral-500 dark:text-neutral-400"}`}
          >
            <PinIcon filled={filtering} />
          </button>
          {!isPopup && (
            <button
              type="button"
              title={pip ? "Bring the clocks back" : pipSupported ? "Float on top of other windows" : "Open in a pop-out window"}
              aria-label={pip ? "Bring the clocks back" : pipSupported ? "Float on top of other windows" : "Open in a pop-out window"}
              onClick={() => (pip ? pip.close() : pipSupported ? floatOnTop() : popOut())}
              className={`${iconBtn} text-neutral-500 max-[479px]:hidden dark:text-neutral-400`}
            >
              <PopoutIcon />
            </button>
          )}
          {document.fullscreenEnabled && (
            <button
              type="button"
              title={fullscreen ? "Exit full screen" : "Full screen"}
              aria-label={fullscreen ? "Exit full screen" : "Full screen"}
              onClick={toggleFullscreen}
              className={`${iconBtn} text-neutral-500 max-[479px]:hidden dark:text-neutral-400`}
            >
              {fullscreen ? <CompressIcon /> : <ExpandIcon />}
            </button>
          )}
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
        <div
          style={gridVars}
          className={`grid h-full gap-2.5 [grid-template-columns:repeat(var(--cols),minmax(0,1fr))] [grid-template-rows:repeat(var(--rows),minmax(0,1fr))] ${gridCls}`}
        >
          {visible.map((id) => (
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
              pinned={pinned.includes(id)}
              onPin={() => togglePin(id)}
            />
          ))}
        </div>
      </main>

      <footer className={`mx-auto flex w-full ${wrap} flex-none items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400`}>
        <span className="truncate">Drag to rearrange · pin clocks to show only those · hover a card for its states</span>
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

  if (!pip) return ui;
  return (
    <>
      {createPortal(ui, pip.document.body)}
      <div className="grid h-dvh place-items-center bg-white p-6 text-center font-text text-black dark:bg-black dark:text-white">
        <div className="flex flex-col items-center gap-3">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            The clocks are floating on top of your other windows.
          </p>
          <button type="button" className={btn} onClick={() => pip.close()}>
            Bring them back
          </button>
        </div>
      </div>
    </>
  );
}