// What the trip log can and cannot say. Pure functions, tested by ../test.mjs.
import {isId, MAX} from "./photos.js";
import {getMoonIllumination} from "./vendor/suncalc.js";

export const caught = t => t.catches.reduce((n, c) => n + c.n, 0);
export const hours = t => Math.max(.25, (t.end - t.start) / 36e5);
const middle = t => (t.start + t.end) / 2;
const hourOf = ms => +new Intl.DateTimeFormat("en-GB", {timeZone: "America/Sao_Paulo", hour: "2-digit"}).format(ms) % 24;

// Each factor puts a trip in one group, or null when unknown.
export const FACTORS = {
  "Lugar": t => t.place?.name || null,
  "Horário": t => { const h = hourOf(middle(t)); return h < 5 || h >= 19 ? "À noite" : h < 11 ? "De manhã" : h < 15 ? "No meio do dia" : "No fim da tarde"; },
  "Isca": t => t.natural && t.artificial ? "Natural e artificial" : t.natural ? "Só isca natural" : t.artificial ? "Só isca artificial" : null,
  "Pressão": t => !t.wx ? null : t.wx.change <= -2 ? "Pressão mais baixa que na véspera" : t.wx.change >= 2 ? "Pressão mais alta que na véspera" : "Pressão parecida com a véspera",
  "Vento": t => !t.wx ? null : t.wx.wind < 10 ? "Vento fraco" : t.wx.wind < 20 ? "Vento médio" : "Vento forte",
  "Lua": t => { const p = getMoonIllumination(new Date(middle(t))).phase * 2 % 1; return Math.min(p, 1 - p) < .25 ? "Perto da lua cheia ou nova" : "Perto dos quartos da lua"; }
};
export const FIRST = 6, EACH = 3;   // trips before comparing, and trips needed in a group and outside it

/** Mulberry32: the same trips always give the same answer. */
function random(seed) {
  return () => { seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
}

/** Best group: fish caught against fish expected, pulled towards "no difference" while there are few. */
function best(labels, got, expected) {
  const g = new Map();
  labels.forEach((l, i) => { const x = g.get(l) || {label: l, trips: 0, got: 0, expected: 0}; x.trips++; x.got += got[i]; x.expected += expected[i]; g.set(l, x); });
  let top = null;
  for (const x of g.values()) {
    if (x.trips < EACH || labels.length - x.trips < EACH) continue;
    x.ratio = (x.got + 2) / (x.expected + 2);
    if (!top || x.ratio > top.ratio) top = x;
  }
  return top;
}

/**
 * Patterns in finished trips, the strongest first. Every factor but the place is compared inside the same place,
 * so a good pond does not make its usual bait look good. `p` is how often shuffled trips look at least as good.
 */
export function patterns(trips, rounds = 400) {
  if (trips.length < FIRST) return [];
  const rate = list => list.reduce((n, t) => n + caught(t), 0) / list.reduce((n, t) => n + hours(t), 0), out = [];
  for (const [factor, group] of Object.entries(FACTORS)) {
    const list = trips.filter(t => group(t) !== null), place = t => factor === "Lugar" ? "" : t.place?.name || "";
    if (list.length < FIRST) continue;
    const pools = Object.values(list.reduce((o, t, i) => { (o["@" + place(t)] ||= []).push(i); return o; }, {}));
    const got = list.map(caught), expected = [], labels = list.map(group), rnd = random(7);
    for (const pool of pools) { const r = rate(pool.map(i => list[i])); for (const i of pool) expected[i] = r * hours(list[i]); }
    const top = best(labels, got, expected);
    if (!top || top.ratio < 1.25) continue;
    let asGood = 0;
    for (let k = 0; k < rounds; k++) {
      const mixed = [...labels];
      for (const pool of pools) for (let a = pool.length - 1; a > 0; a--) {
        const b = Math.floor(rnd() * (a + 1)), i = pool[a], j = pool[b];
        [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
      }
      if ((best(mixed, got, expected)?.ratio || 0) >= top.ratio - 1e-9) asGood++;
    }
    const p = (asGood + 1) / (rounds + 1);
    if (p <= .15) out.push({factor, label: top.label, trips: top.trips, ratio: top.ratio, p, firm: p <= .02});
  }
  return out.sort((a, b) => a.p - b.p);
}

/** Totals for one place or one fish. */
export function mine(trips, {place, fish}) {
  const list = trips.filter(t => !place || t.place?.key === place), hits = list.flatMap(t => t.catches).filter(c => !fish || c.fish === fish), baits = {};
  for (const c of hits) if (c.bait) baits[c.bait.trim().toLowerCase()] = (baits[c.bait.trim().toLowerCase()] || 0) + c.n;
  return {trips: list.length, n: hits.reduce((n, c) => n + c.n, 0), hours: list.reduce((n, t) => n + hours(t), 0),
    bait: Object.entries(baits).sort((a, b) => b[1] - a[1])[0]?.[0] || "", biggest: Math.max(0, ...hits.map(c => c.cm || 0))};
}

/** Every place you rated or wrote about, by key: {place, mean, n, visits}. The best first. `place` has the newest known position. */
export function ratings(trips) {
  const out = new Map();
  for (const t of [...trips].sort((a, b) => b.start - a.start)) {
    if (!t.place?.key) continue;
    const r = out.get(t.place.key) || {place: {...t.place}, mean: 0, n: 0, visits: []};
    if (r.place.lat == null && t.place.lat != null) Object.assign(r.place, {lat: t.place.lat, lng: t.place.lng});
    if (t.stars) { r.mean = (r.mean * r.n + t.stars) / (r.n + 1); r.n++; }
    if (t.stars || t.notes?.trim()) r.visits.push(t);
    out.set(t.place.key, r);
  }
  for (const [k, r] of out) if (!r.visits.length) out.delete(k);
  return new Map([...out].sort(([, a], [, b]) => b.mean - a.mean || b.n - a.n));
}

const num = v => typeof v === "number" && isFinite(v), str = v => typeof v === "string" ? v.slice(0, 2000) : "";
/** A trip from outside this phone with only the fields the log knows, or null. A trip still going on has no end. */
export function clean(t) {
  if (!t || !str(t.id) || !num(t.start) || !(t.end === null || num(t.end) && t.end >= t.start) || !Array.isArray(t.catches)) return null;
  const p = t.place, wx = ["temp", "wind", "hpa", "change", "rain"];
  return {id: str(t.id), rev: num(t.rev) ? t.rev : 1, start: t.start, end: t.end, ...(t.draft ? {draft: true} : {}), natural: !!t.natural, artificial: !!t.artificial, notes: str(t.notes), ...([1, 2, 3, 4, 5].includes(t.stars) ? {stars: t.stars} : {}),
    place: p && str(p.name) ? {name: str(p.name), key: str(p.key), ...(num(p.lat) && num(p.lng) ? {lat: p.lat, lng: p.lng} : {})} : null,
    wx: t.wx && wx.every(k => num(t.wx[k])) ? Object.fromEntries(wx.map(k => [k, t.wx[k]])) : null,
    catches: t.catches.filter(c => c && str(c.fish) && num(c.n) && c.n > 0).map(c => ({fish: str(c.fish), n: Math.round(c.n), bait: str(c.bait), kind: c.kind === "artificial" ? "artificial" : "natural",
      kept: !!c.kept, ...(num(c.cm) ? {cm: c.cm, ...(c.est ? {est: true} : {})} : {}), ...(Array.isArray(c.pics) && c.pics.some(isId) ? {pics: c.pics.filter(isId).slice(0, MAX)} : {}), ...(num(c.at) ? {at: c.at} : {})}))};
}
const newest = (a, b) => b.start - a.start;

/** Trips from a backup file, or an error. A trip already on the phone wins over the copy. */
export function merge(here, file) {
  if (file?.app !== "pesca-rs" || !Array.isArray(file.trips)) throw new Error("not a backup");
  const have = new Set(here.map(t => t.id)), good = file.trips.map(clean).filter(t => t?.end && !t.draft && !have.has(t.id));
  return {trips: [...here, ...good].sort(newest), added: good.length};
}

/** Takes in what another device saved. `server` is a Map of id to document; `gone` is {id: rev} of trips deleted here. */
export function sync(here, gone, server) {
  const trips = [...here], left = {...gone};
  let news = false;
  for (const [id, doc] of server) {
    const i = trips.findIndex(t => t.id === id), rev = num(doc?.rev) ? doc.rev : 0;
    if (rev <= Math.max(i < 0 ? 0 : trips[i].rev || 0, left[id] || 0)) continue;
    if (doc.gone) { if (i >= 0) { trips.splice(i, 1); news = true; } left[id] = rev; continue; }
    const t = clean(doc);
    if (t?.id !== id) continue;
    delete left[id]; news = true;
    i < 0 ? trips.push(t) : Object.assign(trips[i], {draft: undefined, stars: undefined}, t);   // same object: an open form keeps pointing at it
  }
  return {trips: trips.sort(newest), gone: left, news};
}
