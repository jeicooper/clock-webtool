const cache = new Map();
function dtf(options) {
  const key = JSON.stringify(options);
  let f = cache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", options);
    cache.set(key, f);
  }
  return f;
}

export function offsetHours(tz, now) {
  const part = dtf({ timeZone: tz, timeZoneName: "longOffset" })
    .formatToParts(now)
    .find((p) => p.type === "timeZoneName");
  const m = part && part.value.match(/GMT([+-])(\d{2}):(\d{2})/);
  return m ? (m[1] === "-" ? -1 : 1) * (parseInt(m[2], 10) + parseInt(m[3], 10) / 60) : 0;
}

export function zoneAbbr(tz, now) {
  return dtf({ timeZone: tz, timeZoneName: "short" })
    .formatToParts(now)
    .find((p) => p.type === "timeZoneName").value;
}

export function formatTime(tz, now, hour12) {
  const parts = {};
  dtf({
    timeZone: tz, hour: "numeric", minute: "2-digit", second: "2-digit",
    hourCycle: hour12 ? "h12" : "h23",
  }).formatToParts(now).forEach((p) => (parts[p.type] = p.value));
  const hour = hour12 ? parts.hour : parts.hour.padStart(2, "0");
  return { text: `${hour}:${parts.minute}:${parts.second}`, period: hour12 ? parts.dayPeriod : "" };
}

export function formatDate(tz, now) {
  return dtf({ timeZone: tz, weekday: "short", month: "short", day: "numeric" }).format(now);
}