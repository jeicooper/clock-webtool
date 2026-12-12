import { useEffect, useRef, useState } from "react";

// One reading of the real time: server time plus how long the request took.
async function sample() {
  const t0 = performance.now();
  let server;
  try {
    const r = await fetch(`/api/now?t=${Date.now()}`, { cache: "no-store" });
    const j = await r.json();
    if (typeof j.now !== "number") throw new Error("bad response");
    server = j.now;
  } catch {
    // Fallback (for example `npm run dev`): the Date header of the page itself.
    const r = await fetch(`/?t=${Date.now()}`, { method: "HEAD", cache: "no-store" });
    const date = Date.parse(r.headers.get("date"));
    if (Number.isNaN(date)) throw new Error("no date header");
    server = date + (Number(r.headers.get("age")) || 0) * 1000 + 500; // header has 1s resolution
  }
  const t1 = performance.now();
  // The server stamped its time about halfway through the round trip.
  return { server, perf: (t0 + t1) / 2, rtt: t1 - t0 };
}

// Take a few readings and keep the one with the shortest round trip (most accurate).
async function measure() {
  let best = null;
  for (let i = 0; i < 3; i++) {
    try {
      const s = await sample();
      if (!best || s.rtt < best.rtt) best = s;
    } catch {
      break; // offline or blocked: keep whatever we have
    }
  }
  return best;
}

// Current time that does not depend on the device clock being right.
// Falls back to the device clock only if the server can't be reached.
export function useAccurateNow(timerWin) {
  const anchor = useRef(null);
  const read = () =>
    new Date(anchor.current ? anchor.current.server + (performance.now() - anchor.current.perf) : Date.now());
  const [now, setNow] = useState(read);

  useEffect(() => {
    let alive = true;
    let busy = false;
    let timer;
    const w = timerWin || window; // a floating window keeps its own, unthrottled timers

    const tick = () => {
      const n = read();
      setNow(n);
      timer = w.setTimeout(tick, 1000 - (n.getTime() % 1000) + 5); // land just after each second
    };
    tick();

    const sync = async () => {
      if (busy) return;
      busy = true;
      const s = await measure();
      busy = false;
      if (alive && s) {
        anchor.current = s;
        setNow(read());
      }
    };
    sync();

    const every = setInterval(sync, 5 * 60 * 1000);
    const onVisible = () => document.visibilityState === "visible" && sync();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", sync);

    return () => {
      alive = false;
      try {
        w.clearTimeout(timer);
      } catch {}
      clearInterval(every);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", sync);
    };
  }, [timerWin]);

  return now;
}