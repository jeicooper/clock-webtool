import { useLayoutEffect, useRef, useState } from "react";
import { formatDate, formatTime, offsetHours, zoneAbbr } from "./time.js";

const GripIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    {[3, 8, 13].flatMap((y) => [5, 11].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" />))}
  </svg>
);

export default function ClockCard({ zone, now, hour12, manilaOffset, dragging, hovered, onHover, gripProps }) {
  const home = zone.home;
  const ref = useRef(null);
  const popRef = useRef(null);
  const [flip, setFlip] = useState(false);

  const { text, period } = formatTime(zone.tz, now, hour12);
  const behind = Math.round(manilaOffset - offsetHours(zone.tz, now));
  const chips = home ? ["Philippines"] : zone.states;
  const partial = chips.some((s) => s.endsWith("*"));

  // Show the pop-up below the card; flip it above when there is no room left.
  useLayoutEffect(() => {
    if (!hovered || !ref.current || !popRef.current) return;
    const r = ref.current.getBoundingClientRect();
    setFlip(r.bottom + 8 + popRef.current.offsetHeight > window.innerHeight - 6);
  }, [hovered]);

  const card = home
    ? "border-yellow-400 bg-yellow-300 text-black dark:bg-neutral-950 dark:text-white"
    : "border-neutral-200 bg-white text-black dark:border-violet-500/30 dark:bg-neutral-950 dark:text-white";
  const name = home ? "text-black dark:text-yellow-400" : "text-violet-600 dark:text-violet-400";
  const muted = home ? "text-black/70 dark:text-neutral-400" : "text-neutral-500 dark:text-neutral-400";
  const chip = home
    ? "bg-yellow-100 text-black dark:bg-yellow-400/20 dark:text-yellow-300"
    : "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300";
  const popup = home
    ? "border-yellow-400 bg-white dark:bg-neutral-900"
    : "border-neutral-200 bg-white dark:border-violet-500/40 dark:bg-neutral-900";
  const grip = home
    ? "text-black/60 hover:bg-black/10 dark:text-neutral-400 dark:hover:bg-yellow-400/20"
    : "text-neutral-400 hover:bg-violet-100 dark:hover:bg-violet-500/20";

  return (
    <div
      ref={ref}
      data-id={zone.id}
      style={{ containerType: "size" }}
      onPointerEnter={(e) => e.pointerType === "mouse" && onHover(zone.id)}
      onPointerLeave={() => onHover(null)}
      className={`relative flex min-h-0 flex-col items-center justify-center gap-1.5 rounded-2xl border p-3 text-center ${card} ${
        hovered ? "z-30" : ""
      } ${dragging ? "pointer-events-none z-40 cursor-grabbing shadow-2xl" : ""}`}
    >
      <button
        type="button"
        aria-label={`Move ${zone.name} card`}
        className={`absolute top-1.5 right-1.5 grid size-6 cursor-grab touch-none place-items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${grip}`}
        {...gripProps}
      >
        <GripIcon />
      </button>

      <div className={`text-[clamp(0.8rem,5cqw,1.1rem)] font-strong leading-none ${name}`}>
        {zone.name}
        {!home && " time"}
        <span className={`ml-1.5 text-[0.8em] font-label ${muted}`}>
          {home ? zone.abbr : zoneAbbr(zone.tz, now)}
        </span>
      </div>

      <div
        className="whitespace-nowrap font-time leading-none tracking-tight tabular-nums"
        style={{ fontSize: "clamp(1.4rem, min(18cqw, 36cqh), 5rem)", WebkitTextStroke: "0.025em currentColor" }}
      >
        {text}
        {period && <small className={`ml-1 text-[0.32em] font-strong ${muted}`} style={{ WebkitTextStroke: 0 }}>{period}</small>}
      </div>

      <div className={`text-[clamp(0.7rem,4.2cqw,0.95rem)] font-text leading-none ${muted}`}>
        {formatDate(zone.tz, now)} · {home ? "UTC+8" : `${behind}h behind Manila`}
      </div>

      {hovered && (
        <div
          ref={popRef}
          role="tooltip"
          className={`absolute right-0 left-0 z-30 rounded-xl border p-2.5 shadow-xl ${
            flip ? "bottom-full mb-2" : "top-full mt-2"
          } ${popup}`}
        >
          <div className="flex flex-wrap justify-center gap-1">
            {chips.map((s) => (
              <span key={s} className={`rounded px-1.5 py-px text-[11px] font-chip ${chip}`}>
                {s}
              </span>
            ))}
          </div>
          {partial && (
            <div className="mt-2 text-[10px] font-text text-neutral-500 dark:text-neutral-400">
              * only part of the state is in this zone
            </div>
          )}
        </div>
      )}
    </div>
  );
}
