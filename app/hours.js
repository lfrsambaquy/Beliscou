// The hours worth fishing: when the fish is active, then water and weather to choose among them. Pure functions; hourcard.js shows them.
import {hourIndex, localDay, turns} from "./lib.js";
import * as Sun from "./vendor/suncalc.js";

const H = 36e5;
export const RISING = .3;   // a river up 30% in three days
const midnight = ms => { const d = localDay(new Date(ms)); return +new Date(`${d.year}-${d.key}T00:00:00-03:00`); };
const dayKey = ms => { const d = localDay(new Date(ms)); return `${d.year}-${d.key}`; };

/** When a fish is active: its own `hour.best`, else read from its general advice, else dawn and dusk. */
export function habit(f) {
  const w = f?.when || "";
  return f?.hour?.best || (/noite/.test(w) ? "noite" : /quente/.test(w) ? "calor" : /manhã/.test(w) ? "manha" : /\bdia\b/.test(w) ? "dia" : "lusco");
}

/** How the river changes: against three days before; within 15% it is steady, as in the Wisconsin study named in the decisions note. Null without numbers for that day. */
export function river(water, ms) {
  const i = water?.day?.indexOf(dayKey(ms)) ?? -1, now = water?.flow?.[i], before = water?.flow?.[i - 3];
  if (i < 3 || now == null || !(before >= .05)) return null;
  const change = now / before - 1;
  return {change, now, fast: change >= RISING, name: change >= RISING ? "subindo rápido" : change >= .15 ? "subindo" : change <= -.15 ? "baixando" : "estável"};
}

/** Is the sea level moving? 1 rising, -1 falling, 0 near a turn or without numbers. */
export function tide(water, sec) {
  const i = water?.time ? hourIndex(water.time, sec * 1000) : -1, v = water?.sea_level_height_msl;
  if (i < 0 || v[i] == null || v[i + 1] == null) return 0;
  const step = v[i + 1] - v[i];
  return Math.abs(step) < .03 ? 0 : Math.sign(step);
}

/**
 * Three days, hour by hour, for one fish or, without one, for any. Habits: noite, dia, manha, lusco (dawn and dusk) and calor (by day, and only the warm hours of a cold day).
 * `kind`: pp, rio or mar. `daylight`: only while there is light.
 * A cell is off, good, best or bad (heavy rain, thunder or strong gusts).
 */
export function plan({fish, kind, p, now, w, water, daylight, days = 3}) {
  const first = midnight(now), want = habit(fish), out = [];
  for (let d = 0; d < days; d++) {
    const start = first + d * 24 * H, sun = Sun.getTimes(new Date(start + 12 * H), p.lat, p.lng, 0, -180), rise = +sun.sunrise, set = +sun.sunset;
    const flow = kind === "rio" ? river(water, start + 12 * H) : null, cells = [];
    for (let h = 0; h < 24; h++) {
      const t = start + h * H, mid = t + H / 2, i = w ? hourIndex(w.t, mid) : -1, low = Math.abs(mid - rise) < 1.5 * H || Math.abs(mid - set) < 1.5 * H, night = mid < rise || mid >= set;
      cells.push({t, low, night, edge: mid < 12 * H + start ? "amanhecer" : "anoitecer", past: t + H <= now, temp: i < 0 ? null : w.temp[i], wind: i < 0 ? null : w.wind[i], rain: i < 0 ? null : w.rain[i] || 0,
        moving: kind === "mar" ? tide(water, mid / 1000) : 0, bad: i >= 0 && ((w.rain[i] || 0) >= 4 || (w.gust?.[i] || 0) >= 50 || (w.code?.[i] || 0) >= 95), dark: mid < rise - H * .75 || mid > set + H * .75});
    }
    const known = cells.filter(c => c.temp != null), cool = known.length > 12 && known.reduce((n, c) => n + c.temp, 0) / known.length < 20;
    const warm = new Set([...known].sort((a, b) => b.temp - a.temp).slice(0, 5));
    for (const c of cells) {
      const active = want === "noite" ? c.night || c.low : want === "calor" && cool ? warm.has(c) : want === "lusco" ? c.low : !c.night && (want !== "manha" || c.edge === "amanhecer");
      c.level = c.bad ? "bad" : active && !(daylight && c.dark) ? "good" : "off";
      c.score = (c.low ? .5 : 0) + (c.moving ? 1 : 0) - (c.rain > .3 ? 1 : 0) - (c.wind ?? 10) / 20;
    }
    out.push({start, sun, flow, cells, cool: want === "calor" && cool, tides: kind === "mar" && water?.time ? turns(water.time, water.sea_level_height_msl).filter(x => x.t * 1000 >= start && x.t * 1000 < start + 24 * H) : []});
  }
  // The best stretch of each day: up to three good hours in a row. A river rising fast has none.
  for (const day of out) {
    if (day.flow?.fast && !fish?.hour?.muddy) { for (const c of day.cells) if (c.level === "good") c.level = "off"; continue; }
    let top = null;
    day.cells.forEach((c, i) => {
      for (let n = 3; n > 0; n--) {
        const run = day.cells.slice(i, i + n);
        if (run.length < n || run.some(x => x.level !== "good" || x.past)) continue;
        const score = run.reduce((s, x) => s + x.score, 0) / n + n * .35;   // an hour more counts for more than a little less wind
        if (!top || score > top.score + 1e-9) top = {score, run};
      }
    });
    if (top) { top.run.forEach(c => { c.level = "best"; }); day.best = {from: top.run[0].t, to: top.run.at(-1).t + H, cells: top.run}; }
  }
  return out;
}

/** Stretches of good hours of a day still to come, as [{from, to}]. */
export function stretches(cells) {
  const out = [];
  for (const c of cells) {
    if (c.past || c.level === "off" || c.level === "bad") continue;
    const last = out.at(-1);
    if (last?.to === c.t) last.to = c.t + H; else out.push({from: c.t, to: c.t + H});
  }
  return out;
}

/** The hours of the solunar tables, for a local day: majors when the moon is highest and lowest, minors when it rises and sets. */
export function moonTable(ms, p) {
  const start = midnight(ms), alt = t => Sun.getMoonPosition(new Date(t), p.lat, p.lng).altitude, out = [], STEP = H / 6;
  for (let t = start; t < start + 24 * H; t += STEP) {
    const a = alt(t - STEP), b = alt(t), c = alt(t + STEP);
    if (b >= a && b > c || b <= a && b < c) out.push({major: true, from: t - H, to: t + H});
    if (a < 0 !== b < 0) out.push({major: false, from: t - H / 2 - STEP / 2, to: t + H / 2 - STEP / 2});
  }
  return out.sort((x, y) => x.from - y.from);
}
