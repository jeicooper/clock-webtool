import { useLayoutEffect, useRef, useState } from "react";
import { formatDate, formatTime, offsetHours, zoneAbbr } from "./time.js";

const GripIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    {[3, 8, 13].flatMap((y) => [5, 11].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" />))}
  </svg>
);

export const PinIcon = ({ filled = false, size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 17v5" />
    <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
  </svg>
);

export default function ClockCard({ zone, now, hour12, view, manilaOffset, dragging, hovered, onHover, gripProps, pinned, onPin }) {
  const home = zone.home;
  const list = view === "list";
  const ref = useRef(null);
  const popRef = useRef(null);
  const [flip, setFlip] = useState(false);

  const { text, period } = formatTime(zone.tz, now, hour12);
  const behind = home ? "UTC+8" : `${Math.round(manilaOffset - offsetHours(zone.tz, now))}h behind Manila`;
  const date = formatDate(zone.tz, now);
  const chips = home ? ["Philippines"] : zone.states;
  const partial = chips.some((s) => s.endsWith("*"));

  // Show the pop-up below the card; flip it above when there is no room left.
  useLayoutEffect(() => {
    if (!hovered || !ref.current || !popRef.current) return;
    const r = ref.current.getBoundingClientRect();
    setFlip(r.bottom + 8 + popRef.current.offsetHeight > ref.current.ownerDocument.defaultView.innerHeight - 6);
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

  const pinCls = pinned
    ? home
      ? "text-black hover:bg-black/10 dark:text-yellow-400 dark:hover:bg-yellow-400/20"
      : "text-violet-600 hover:bg-violet-100 dark:text-violet-400 dark:hover:bg-violet-500/20"
    : grip;

  const nameEl = (
    <div
      className={`${list ? "text-[clamp(0.8rem,min(4cqw,22cqh),1.1rem)]" : "text-[clamp(0.8rem,5cqw,1.1rem)]"} font-strong leading-none ${name}`}
    >
      {zone.name}
      {!home && " time"}
      <span className={`ml-1.5 text-[0.8em] font-label ${muted}`}>
        {home ? zone.abbr : zoneAbbr(zone.tz, now)}
      </span>
    </div>
  );

  const timeEl = (
    <div
      className="whitespace-nowrap font-time leading-none tracking-tight tabular-nums"
      style={{
        fontSize: list ? "clamp(1.4rem, min(10cqw, 52cqh), 6rem)" : "clamp(1.4rem, min(18cqw, 36cqh), 7rem)",
        WebkitTextStroke: "0.025em currentColor",
      }}
    >
      {text}
      {period && (
        <small className={`ml-1 text-[0.32em] font-strong ${muted}`} style={{ WebkitTextStroke: 0 }}>
          {period}
        </small>
      )}
    </div>
  );

  const dateEl = list ? (
    <div className={`flex flex-col gap-1 text-[clamp(0.7rem,2.6cqw,0.9rem)] font-text leading-none ${muted}`}>
      <span>{date}</span>
      <span>{behind}</span>
    </div>
  ) : (
    <div className={`text-[clamp(0.7rem,4.2cqw,0.95rem)] font-text leading-none ${muted}`}>
      {date} · {behind}
    </div>
  );

  return (
    <div
      ref={ref}
      data-id={zone.id}
      style={{ containerType: "size" }}
      onPointerDown={gripProps.onPointerDown}
      onPointerEnter={(e) => e.pointerType === "mouse" && onHover(zone.id)}
      onPointerLeave={() => onHover(null)}
      className={`relative flex min-h-0 touch-none rounded-2xl border select-none ${
        list
          ? "flex-row items-center justify-between gap-3 py-2 pr-11 pl-4 text-left"
          : "flex-col items-center justify-center gap-1.5 p-3 text-center"
      } ${card} ${hovered ? "z-30" : ""} ${dragging ? "pointer-events-none z-40 cursor-grabbing shadow-2xl" : "cursor-grab"}`}
    >
      <div className={list ? "absolute top-1/2 right-1.5 flex -translate-y-1/2 flex-col gap-0.5" : "contents"}>
        <button
          type="button"
          aria-pressed={pinned}
          aria-label={`${pinned ? "Unpin" : "Pin"} ${zone.name}`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onPin}
          className={`${list ? "" : "absolute top-1.5 left-1.5"} grid size-6 cursor-pointer place-items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${pinCls}`}
        >
          <PinIcon filled={pinned} />
        </button>
        <button
          type="button"
          aria-label={`Move ${zone.name} card`}
          className={`${list ? "" : "absolute top-1.5 right-1.5"} grid size-6 cursor-grab touch-none place-items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${grip}`}
          onKeyDown={gripProps.onKeyDown}
        >
          <GripIcon />
        </button>
      </div>

      {list ? (
        <>
          <div className="flex min-w-0 flex-col gap-2">
            {nameEl}
            {dateEl}
          </div>
          {timeEl}
        </>
      ) : (
        <>
          {nameEl}
          {timeEl}
          {dateEl}
        </>
      )}

      {hovered && (
        <div
          ref={popRef}
          role="tooltip"
          className={`pointer-events-none absolute right-0 left-0 z-30 rounded-xl border p-2.5 text-center shadow-xl ${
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