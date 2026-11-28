// An asterisk means only part of that state is in the zone.
export const ZONES = [
  { id: "manila", name: "Manila", tz: "Asia/Manila", abbr: "PHT", home: true, states: [] },
  { id: "et", name: "Eastern", tz: "America/New_York",
    states: "CT DE DC FL* GA IN* KY* ME MD MA MI* NH NJ NY NC OH PA RI SC TN* VT VA WV".split(" ") },
  { id: "ct", name: "Central", tz: "America/Chicago",
    states: "AL AR FL* IL IN* IA KS* KY* LA MI* MN MS MO NE* ND* OK SD* TN* TX* WI".split(" ") },
  { id: "mt", name: "Mountain", tz: "America/Denver",
    states: "AZ CO ID* KS* MT NE* NV* NM ND* OR* SD* TX* UT WY".split(" ") },
  { id: "pt", name: "Pacific", tz: "America/Los_Angeles",
    states: "CA ID* NV* OR* WA".split(" ") },
  { id: "ak", name: "Alaska", tz: "America/Anchorage", states: ["AK*"] },
];

export const DEFAULT_ORDER = ZONES.map((z) => z.id);
