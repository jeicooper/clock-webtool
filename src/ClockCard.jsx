import { formatDate, formatTime, offsetHours, zoneAbbr } from "./time.js";

const GripIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    {[3, 8, 13].flatMap((y) => [5, 11].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" />))}
  </svg>
);

export default function ClockCard({ zone, now, hour12, manilaOffset, dragging, gripProps }) {
  const home = zone.home;
  const { text, period } = formatTime(zone.tz, now, hour12);
  const behind = Math.round(manilaOffset - offsetHours(zone.tz, now));

  const card = home
    ? "border-yellow-400 bg-yellow-300 text-black dark:bg-neutral-950 dark:text-white"
    : "border-neutral-200 bg-white text-black dark:border-violet-500/30 dark:bg-neutral-950 dark:text-white";
  const name = home ? "text-black dark:text-yellow-400" : "text-violet-600 dark:text-violet-400";
  const muted = home ? "text-black/70 dark:text-neutral-400" : "text-neutral-500 dark:text-neutral-400";
  const chip = home
    ? "bg-black/10 text-black dark:bg-yellow-400/20 dark:text-yellow-300"
    : "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300";
  const grip = home
    ? "text-black/60 hover:bg-black/10 dark:text-neutral-400 dark:hover:bg-yellow-400/20"
    : "text-neutral-400 hover:bg-violet-100 dark:hover:bg-violet-500/20";

  return (
    <div
      data-id={zone.id}
      className={`@container relative flex min-h-0 flex-col justify-between gap-2 rounded-2xl border p-3 ${card} ${
        dragging ? "pointer-events-none z-10 cursor-grabbing shadow-2xl" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className={`text-sm font-bold ${name}`}>
          {zone.name}
          {!home && " time"}
          <span className={`ml-1.5 text-xs font-medium ${muted}`}>
            {home ? zone.abbr : zoneAbbr(zone.tz, now)}
          </span>
        </div>
        <button
          type="button"
          aria-label={`Move ${zone.name} card`}
          className={`grid size-7 flex-none cursor-grab touch-none place-items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${grip}`}
          {...gripProps}
        >
          <GripIcon />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-center">
        <div
          className="whitespace-nowrap font-extrabold leading-none tracking-tight tabular-nums"
          style={{ fontSize: "clamp(1.5rem, 18cqw, 4.5rem)" }}
        >
          {text}
          {period && <small className={`ml-1 text-[0.32em] font-bold ${muted}`}>{period}</small>}
        </div>
        <div className={`mt-1.5 text-xs ${muted}`}>
          {formatDate(zone.tz, now)} · {home ? "UTC+8" : `${behind}h behind Manila`}
        </div>
      </div>

      <div className="flex flex-wrap gap-1">
        {(home ? ["Philippines"] : zone.states).map((s) => (
          <span key={s} className={`rounded px-1.5 py-px text-[10px] font-semibold ${chip}`}>
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}
