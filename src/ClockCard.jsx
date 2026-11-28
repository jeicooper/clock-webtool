import { formatDate, formatTime, offsetHours, zoneAbbr } from "./time.js";

const GripIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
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
  const name = home
    ? "text-black dark:text-yellow-400"
    : "text-violet-600 dark:text-violet-400";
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
      className={`relative flex min-h-[220px] flex-col gap-1 rounded-2xl border p-5 ${card} ${
        dragging ? "pointer-events-none z-10 cursor-grabbing shadow-2xl" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className={`font-semibold ${name}`}>
          {zone.name}
          {!home && " time"}
          <span className={`ml-2 text-sm font-normal ${muted}`}>
            {home ? zone.abbr : zoneAbbr(zone.tz, now)}
          </span>
        </div>
        <button
          type="button"
          aria-label={`Move ${zone.name} card`}
          className={`grid size-8 flex-none cursor-grab touch-none place-items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${grip}`}
          {...gripProps}
        >
          <GripIcon />
        </button>
      </div>

      <div className="mt-2 text-5xl font-medium leading-tight tracking-tight tabular-nums">
        {text}
        {period && <small className={`ml-1 text-lg ${muted}`}>{period}</small>}
      </div>
      <div className={`text-sm ${muted}`}>{formatDate(zone.tz, now)}</div>
      <div className={`text-sm ${muted}`}>
        {home ? "UTC+8, no daylight saving" : `${behind} hours behind Manila`}
      </div>

      <div className="mt-auto flex flex-wrap gap-1 pt-4">
        {(home ? ["Philippines"] : zone.states).map((s) => (
          <span key={s} className={`rounded-md px-2 py-0.5 text-xs font-medium ${chip}`}>
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}
