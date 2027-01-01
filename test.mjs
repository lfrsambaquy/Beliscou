import assert from "node:assert/strict";
import {existsSync, readdirSync, readFileSync} from "node:fs";
import {ids as baitModels, size} from "./app/bait3d.js";
import {canSwim, ids as models} from "./app/fish3d.js";
import {clean, merge, mine, patterns, ratings, sync} from "./app/learn.js";
import {habit, moonTable, plan, river, stretches, tide} from "./app/hours.js";
import {activeRules, areasAt, around, cellsAround, coastKm, daysSince, hourIndex, inSeason, inside, km, largest, localDay, nearestOn, samePond, sky, turns} from "./app/lib.js";

const read = f => JSON.parse(readFileSync(new URL(`./app/${f}.json`, import.meta.url)));
const ponds = read("ponds"), spots = read("spots"), waters = read("waters"), dams = read("dams"), species = read("species"), {rules, areas} = read("rules");
const at = town => spots.find(s => s.town === town);
const titles = (town, day) => activeRules(rules, areasAt([at(town)], at(town)), new Date(day)).map(r => r.title);

// Distances
assert.ok(Math.abs(km(at("Porto Alegre"), at("Caxias do Sul")) - 107.6) < 1);
assert.ok(coastKm(at("Tramandaí")) < 3 && coastKm(at("Torres")) < 3 && coastKm(at("Rio Grande")) < 12);
assert.ok(coastKm(at("Caxias do Sul")) > 100 && coastKm(at("Porto Alegre")) > 60);

// Closed seasons: first and last day, in Brazilian time, and across New Year
const U = "Defeso na bacia do Uruguai", L = "Defeso nos demais rios do RS";
for (const [town, day, title, on] of [
  ["Uruguaiana", "2026-09-30T23:30:00-03:00", U, false], ["Uruguaiana", "2026-10-01T00:30:00-03:00", U, true],
  ["Uruguaiana", "2027-01-31T23:30:00-03:00", U, true], ["Uruguaiana", "2027-02-01T00:30:00-03:00", U, false],
  ["Caxias do Sul", "2026-10-31T23:30:00-03:00", L, false], ["Caxias do Sul", "2026-12-29T12:00:00-03:00", L, true],
  ["Caxias do Sul", "2026-12-29T12:00:00-03:00", U, false], ["Tramandaí", "2026-12-29T12:00:00-03:00", L, false], ["Osório", "2026-12-29T12:00:00-03:00", L, true]])
  assert.equal(titles(town, day).includes(title), on, `${title} in ${town} on ${day}`);
assert.ok(titles("Uruguaiana", "2026-06-01").includes("Dourado: não pescar"), "species rules hold all year");
assert.ok(areasAt(spots, {lat: -28.45, lng: -51.6}).length > 1, "near a divide both rule areas show");

// Seasons, dates, series
assert.ok(inSeason([9, 4], 1) && inSeason([9, 4], 9) && !inSeason([9, 4], 6) && inSeason([5, 8], 6) && !inSeason([5, 8], 1));
assert.equal(localDay(new Date("2027-01-01T01:00:00Z")).key, "12-31");
assert.equal(daysSince("2026-12-29", new Date("2027-01-02T12:00:00-03:00")), 4);
assert.deepEqual(turns([0, 1, 2, 3, 4], [1, 3, 2, 0, 1]).map(x => [x.t, x.high]), [[1, true], [3, false]]);
assert.deepEqual(turns([0, 1, 2], [null, 1, null]), []);
assert.deepEqual(largest([{daily: {time: ["a"], river_discharge: [9.3]}}, {daily: {time: ["b"], river_discharge: [10813]}}, {daily: {time: ["c"], river_discharge: [null]}}]), {day: ["b"], flow: [10813]});
assert.ok(cellsAround({lat: -29.75, lng: -57.08}).length === 9 && cellsAround({lat: -29.75, lng: -57.08}).some(c => c.lat === -29.7 && c.lng === -57.13));
// Real sea levels at Tramandaí on 2026-12-29: small ripples must not count as tides
const sea = [-0.25, -0.22, -0.12, -0.1, -0.16, -0.22, -0.21, -0.16, -0.1, -0.06, -0.03, -0.02, -0.02, 0.0, 0.07, 0.12, 0.07, -0.04, -0.12, -0.15,
  -0.16, -0.17, -0.17, -0.16, -0.17, -0.17, -0.11, -0.02, 0.0, -0.06, -0.11, -0.1, -0.07, -0.03, 0.03, 0.1, 0.14, 0.14, 0.18, 0.25, 0.29, 0.22, 0.09];
assert.deepEqual(turns([...sea.keys()], sea).map(x => [x.t, x.high]),
  [[3, true], [5, false], [15, true], [21, false], [28, true], [30, false], [40, true]]);
assert.equal(hourIndex([0, 3600, 7200], 3600e3), 1);
assert.equal(hourIndex([0, 3600], 9e6), -1);

// Moon: compared with astronomy-engine for Caxias do Sul
const s = sky(new Date("2026-12-29T15:00:00Z"), at("Caxias do Sul")), near = (d, iso, min) => Math.abs(d - new Date(iso)) < min * 6e4;
assert.ok(near(s.moonset, "2026-12-29T14:22:10Z", 5) && near(s.moonrise, "2026-12-30T02:39:48Z", 5), "moonrise and moonset");
for (const d of ["2026-12-29", "2027-01-07", "2027-01-22", "2027-06-30"]) {
  const x = sky(new Date(d), at("Caxias do Sul"));
  assert.ok(sky(x.full, at("Caxias do Sul")).lit >= 99 && sky(x.fresh, at("Caxias do Sul")).lit <= 1, d);
  assert.ok([x.full, x.fresh].every(n => n - new Date(d) > 0 && n - new Date(d) < 29.9 * 864e5), d);
}

// Places
const caxias = at("Caxias do Sul");
assert.equal(around(ponds, caxias, 1).length, 3, "always the three nearest");
assert.ok(around(ponds, caxias, 50).length >= 8 && around(ponds, caxias, 50).every((x, i, a) => !i || a[i - 1].km <= x.km));
assert.equal(around(ponds, caxias, 1, 0).length, 0);
assert.ok(samePond("Pesque Pague Wiest", "Pesqueiro Wiest") && samePond("Pesque e Pague Mützenberg", "Pague e Pesque Mutzenberg"));
assert.ok(!samePond("Pesque Pague Wiest", "Pesque e Pague") && !samePond("Pesque Pague Stein", "Haupt Pesque Pague"));

// Data files
const ids = new Set(species.map(f => f.id)), banned = new Set(rules.map(r => r.fish).filter(Boolean));
assert.ok(spots.every(p => areas[p.rules] && p.kinds.length) && [...banned].every(id => ids.has(id)));
assert.ok(rules.every(r => (r.areas || []).every(a => areas[a])));
assert.equal(new Set(ponds.map(p => p.name + p.town)).size, ponds.length);
const gids = ponds.map(p => p.gid).filter(Boolean), {state} = JSON.parse(readFileSync(new URL("./artifact/geo.json", import.meta.url)));
assert.equal(new Set(gids).size, gids.length, "two ponds share a Google listing");
for (const p of ponds) {
  assert.ok(p.src.length && p.src.every(([, u]) => /^https?:\/\//.test(u)), p.name);
  assert.ok((p.fish || []).every(id => species.find(f => f.id === id)?.where.includes("pp")), p.name);
  assert.ok((p.fish || []).filter(id => banned.has(id)).every(id => p.sport?.includes(id)), `${p.name}: a protected fish must be catch and release`);
  assert.ok(!p.phone || /^\(5[1345]\) (9\d{4}|3\d{3})-\d{4}$/.test(p.phone), p.name);
  assert.ok(!p.release || (["sim", "talvez"].includes(p.release[0]) && p.release[1]), p.name);
  assert.ok(!p.closed || (p.open && p.closed.every(d => d >= 0 && d < 7)), p.name);
  assert.ok((p.sport || []).every(id => p.fish.includes(id)) && (!p.wa || p.phone), p.name);
  assert.ok(inside(state, p), `${p.name}: the point is outside the state`);
  assert.ok(!p.gid || /^ChIJ[\w-]{23}$/.test(p.gid), `${p.name}: not a Google place id`);
  assert.ok(!p.seen || (/^20\d\d-\d\d-\d\d$/.test(p.seen) && Date.parse(p.seen) <= Date.now() + 864e5), `${p.name}: bad date`);
}
for (const f of species) {
  assert.ok(f.key && f.eats && f.where.length && (f.native || f.where.join() === "pp"), f.id);
  assert.ok(existsSync(new URL(`./app/fish/${f.id}.jpg`, import.meta.url)) && /^CC(0| BY(-NC)?(-SA)?)$/.test(f.photo[1]) && f.photo[0] && f.photo[2] && canSwim(f.id), f.id);
  assert.ok(banned.has(f.id) || (["natural", "artificial", "ambas"].includes(f.prefer) && f.natural && f.artificial && f.how), f.id);
}
assert.equal(models.length, species.length);

// Baits: text, model and picture for each, and every one is of use to some fish
const baits = JSON.parse(readFileSync(new URL("./app/baits.json", import.meta.url))), fishFor = b => species.filter(f => !banned.has(f.id) && new RegExp(b.match, "i").test(f[b.kind] || "")).map(f => f.id);
assert.deepEqual(baits.map(b => b.id).sort(), [...baitModels].sort());
for (const b of baits) {
  assert.ok(["natural", "artificial"].includes(b.kind) && b.name && b.what && b.use && (!b.src || /^https:/.test(b.src[1])) && fishFor(b).length, b.id);
  assert.ok(existsSync(new URL(`./app/bait/${b.id}.webp`, import.meta.url)), `${b.id}: run node tools/bait-pictures.mjs`);
  assert.ok(!b.match.includes("(?<"), `${b.id}: older iPhones do not know lookbehind`);
  if (b.id === "lambari") continue;   // drawn by fish3d.js
  const m = size(b.id);
  assert.ok(m.whole && m.points < 65536 && m.reach > .5 && m.reach < 1, `${b.id}: model`);
}
// Best hours: a night fish at night, a day fish by day, no storm, no river rising fast, and the reasons behind the order
{
  const p = at("Porto Alegre"), H = 36e5, now = +new Date("2026-07-10T03:00:00Z"), t = [...Array(72).keys()].map(h => now / 1000 + h * 3600), flat = v => t.map(() => v), f = id => species.find(x => x.id === id);
  const calm = {t, temp: t.map((x, i) => 12 + 6 * Math.sin((i % 24 - 8) / 24 * 2 * Math.PI)), rain: flat(0), wind: flat(8), gust: flat(15), code: flat(1)}, hourOf = ms => (ms - now) / H % 24;
  const run = x => plan({kind: "pp", p, now, w: calm, ...x}), good = d => d.cells.filter(c => c.level === "good" || c.level === "best").map(c => hourOf(c.t));
  for (const s of species) assert.ok(["noite", "dia", "manha", "lusco", "calor"].includes(habit(s)) && (!s.hour || s.hour.say && s.hour.src.length && s.hour.src.every(x => /^https:/.test(x[1]))), s.id);
  assert.equal(habit(f("cascudo")), "noite"); assert.equal(habit(f("lambari")), "dia"); assert.equal(habit(f("truta")), "manha"); assert.equal(habit(undefined), "lusco");
  assert.deepEqual(good(run({fish: undefined})[0]), [6, 7, 8, 16, 17, 18]);
  assert.ok(good(run({fish: f("traira")})[0]).includes(23) && !good(run({fish: f("traira")})[0]).includes(12));
  assert.deepEqual(good(run({fish: f("traira"), daylight: true})[0]), [7, 8, 16, 17]);   // sunrise 7:20, sunset 17:40
  assert.ok(good(run({fish: f("lambari")})[0]).includes(12) && !good(run({fish: f("lambari")})[0]).includes(2) && Math.max(...good(run({fish: f("truta")})[0])) < 12);
  assert.deepEqual(good(run({fish: f("tambaqui")})[0]), [12, 13, 14, 15, 16]);   // a cold day: only its warm hours
  const day = run({fish: undefined})[1]; assert.ok(day.best && (day.best.to - day.best.from) / H === 3 && day.cells.filter(c => c.level === "best").length === 3);
  const storm = {...calm, code: t.map((x, i) => i >= 5 && i < 10 ? 95 : 1)}; assert.equal(hourOf(run({w: storm})[0].best.from), 16); assert.equal(run({w: storm})[0].cells[7].level, "bad");
  assert.equal(run({now: now + 23 * H})[0].best, undefined);   // nothing is recommended in the past
  const flow = (...v) => ({day: ["2026-07-07", "2026-07-08", "2026-07-09", "2026-07-10"], flow: v}), rio = (w, id) => run({kind: "rio", water: w, fish: f(id)})[0];
  assert.equal(river(flow(10, 10, 12, 20), now).name, "subindo rápido"); assert.equal(river(flow(10, 10, 9, 8), now).name, "baixando"); assert.equal(river(flow(10, 10, 10, 11.4), now).name, "estável"); assert.equal(river(flow(10, 10, 10, 11.6), now).name, "subindo"); assert.equal(river(flow(null, 1, 1, 2), now), null);
  assert.ok(!good(rio(flow(10, 10, 12, 20), "traira")).length && !rio(flow(10, 10, 12, 20), "traira").best && rio(flow(10, 10, 12, 20), "jundia").best && !good(rio(flow(10, 10, 12, 20), "jundia")).includes(12) && rio(flow(10, 10, 10, 10), "traira").best);
  const sea = {time: t, sea_level_height_msl: t.map((x, i) => i % 24 > 14 && i % 24 < 20 ? .1 * (i % 24) : 0)};
  assert.equal(hourOf(run({kind: "mar", water: sea})[0].best.from), 16); assert.equal(tide(sea, t[2] + 60), 0); assert.equal(tide(sea, t[16] + 60), 1);
  assert.ok(run({w: null}).every(d => d.best) && stretches(run({w: null})[0].cells).length === 2);
  const moon = moonTable(now, p); assert.ok(moon.filter(x => x.major).length >= 1 && moon.filter(x => x.major).length <= 3 && moon.every(x => x.to - x.from === (x.major ? 2 : 1) * H));
  const rise = sky(new Date(now + 12 * H), p).moonrise; if (rise) assert.ok(moon.some(x => !x.major && Math.abs((x.from + x.to) / 2 - rise) < 12 * 6e4), "a minor is at moonrise");
}

// Working a bait: every artificial one has its film, which stays in the water, never jumps and says something at each step
const {WORK, film} = await import("./app/work.js"), {size: sceneSize} = await import("./app/work3d.js");
assert.deepEqual(Object.keys(WORK).sort(), baits.filter(b => b.kind === "artificial").map(b => b.id).sort());
for (const [id, w] of Object.entries(WORK)) {
  const f = film(w), m = sceneSize(id);
  assert.ok(m.whole && m.points < 65536, `${id}: scene`);
  assert.ok(w.say.length === w.moves.length && w.say.every(s => s.length < 150) && f.long < 25 && (!w.src || /^https:/.test(w.src[1])), `${id}: steps`);
  assert.ok(w.moves.flat().some(m => m.fish), `${id}: no fish comes`);
  f.rows.forEach((r, i) => { const b = f.rows[i - 1]; assert.ok(Object.values(r).every(x => typeof x !== "number" || Number.isFinite(x)) && r.y >= -1 && (r.air || r.y <= 0) && (!b || Math.hypot(r.x - b.x, r.y - b.y) < .06), `${id} at ${i / 60}`); });
}
const depth = (id, step) => { const f = film(WORK[id]), y = f.rows.slice(f.ends[step - 1] * 60 + 60, f.ends[step] * 60).map(r => r.y); return [Math.min(...y), Math.max(...y)]; };
assert.ok(depth("popper", 2)[0] === 0 && depth("sapo", 2)[0] === 0, "these two stay on the surface");
assert.ok(depth("shad", 2)[1] < -.7 && depth("silicone", 2)[0] < -.9, "and these work the bottom");
const for_ = id => fishFor(baits.find(b => b.id === id));
assert.ok(for_("racao").includes("pacu") && !for_("racao").includes("pintado"), "coração is not ração");
assert.ok(!for_("lambari").includes("tambica") && for_("lambari").includes("traira"), "a piece of lambari is not a live fish");
assert.ok(!for_("silicone").includes("corvina"), "a silicone shad is not a worm");

// Rivers, lagoons, dams and beaches
const water = (name, town) => waters.find(w => w.name === name && (!town || w.town === town)), far = (w, p) => w.line ? nearestOn(w.line, p).km : km(w, p);
assert.equal(new Set(waters.map(w => w.name + ":" + w.town)).size, waters.length, "a water is listed twice");
for (const w of waters) {
  const all = ["fish", "cited", "basin"].flatMap(k => w[k] || []), box = p => p.lat > -34 && p.lat < -26.9 && p.lng > -57.8 && p.lng < -49.5;
  assert.ok(["rio", "lagoa", "represa", "mar"].includes(w.kind) && areas[w.rules] && w.town && box(w), w.name);
  assert.ok(all.every(id => ids.has(id)) && new Set(all).size === all.length, `${w.name}: unknown or repeated fish`);
  assert.ok(!w.basin || (!w.fish && !w.cited), `${w.name}: the basin list is only for waters without their own`);
  assert.ok((w.line || []).every(l => l.length > 1 && l.every(([lat, lng]) => box({lat, lng}))), `${w.name}: line`);
  assert.ok((w.src || []).every(([, u]) => u.startsWith("https://")), w.name);
}
assert.ok(waters.filter(w => w.kind === "rio").length > 200 && dams.length > 100 && dams.every(d => d.name && d.lat < -26.9 && d.lng < -49.5));
const line = nearestOn([[[0, 0], [0, 1]], [[5, 5], [6, 6]]], {lat: .1, lng: .5});
assert.ok(Math.abs(line.km - 11.12) < .05 && Math.abs(line.lat) < 1e-9 && Math.abs(line.lng - .5) < 1e-9, "nearest point in the middle of a stretch");
for (const [name, town] of [["Rio Uruguai", "Uruguaiana"], ["Rio Uruguai", "Porto Xavier"], ["Rio Taquari", "Lajeado"], ["Rio dos Sinos", "Taquara"], ["Rio Ibirapuitã", "Alegrete"], ["Guaíba", "Porto Alegre"], ["Rio Jacuí", "Cachoeira do Sul"]])
  assert.ok(far(water(name), at(town)) < 4, `${name} passes by ${town}`);
// The outline of the lagoon in ANA's register reaches Porto Alegre, and one river's line runs on through the lagoons to the sea
assert.ok(far(water("Lagoa dos Patos"), at("Porto Alegre")) > 60 && water("Lagoa dos Patos, norte").rules === "leste" && far(water("Rio Três Forquilhas"), at("Tramandaí")) > 40);
// Fish that do not live in a basin (Bertaco and others, 2016)
assert.ok(waters.every(w => !w.fish?.includes("surubim") || w.rules === "uruguai") && waters.every(w => !w.fish?.includes("tambica") || w.rules !== "uruguai"));
assert.ok(["grumata", "dourado", "surubim", "pintado"].every(id => water("Rio Uruguai").fish.includes(id)));

// Learning from trips
const rnd = (seed => () => (seed = seed * 48271 % 2147483647) / 2147483647)(11);
const trip = (i, o) => ({id: "t" + i, start: Date.UTC(2026, 5, 1 + i, o.h ?? 12), end: Date.UTC(2026, 5, 1 + i, (o.h ?? 12) + 3), place: {name: o.at || "A", key: o.at || "A"}, natural: !o.art, artificial: !!o.art, wx: null, notes: "",
  catches: o.n ? [{fish: "traira", n: o.n, bait: o.art ? "Spinner" : "Minhoca", kind: o.art ? "artificial" : "natural", kept: false}] : []});
assert.deepEqual(patterns([]), []);
assert.deepEqual(patterns([1, 2, 3, 4, 5].map(i => trip(i, {n: i, art: i > 2}))), [], "five trips are too few");
const real = patterns([...Array(14)].map((_, i) => trip(i, {art: i % 2, n: i % 2 ? 6 : 1})));
assert.ok(real.find(x => x.label === "Só isca artificial")?.firm, "a strong difference is found");
assert.deepEqual(real, patterns([...Array(14)].map((_, i) => trip(i, {art: i % 2, n: i % 2 ? 6 : 1}))), "same trips, same answer");
// A good pond where only artificial bait was used must not make the bait look good
const mixed = patterns([...Array(16)].map((_, i) => trip(i, {at: i % 2 ? "Bom" : "Ruim", art: i % 2, n: i % 2 ? 7 : 1})));
assert.ok(mixed.some(x => x.factor === "Lugar" && x.label === "Bom") && !mixed.some(x => x.factor === "Isca"));
// Luck alone: few claims, and hardly ever a firm one
let claims = 0, firm = 0;
for (let k = 0; k < 60; k++) for (const x of patterns([...Array(16)].map((_, i) => trip(i, {at: rnd() < .5 ? "A" : "B", art: rnd() < .5, h: 8 + Math.floor(rnd() * 12), n: Math.floor(rnd() * 5)})), 150)) { claims++; if (x.firm) firm++; }
console.log(`luck only, 60 anglers: ${claims} hints, ${firm} called a repeated pattern`);
assert.ok(firm <= 8 && claims <= 45);
const two = [trip(1, {n: 2}), trip(2, {at: "B", n: 3, art: 1})];
assert.deepEqual([mine(two, {place: "A"}).n, mine(two, {fish: "traira"}).n, mine(two, {fish: "traira"}).bait, mine(two, {place: "A"}).hours], [2, 5, "spinner", 3]);
const copy = JSON.parse(JSON.stringify({app: "pesca-rs", trips: two}));
assert.deepEqual(merge([], copy).trips.map(t => t.id), ["t2", "t1"]);
assert.equal(merge(two, copy).added, 0);
assert.equal(merge([], {app: "pesca-rs", trips: [{id: "x", start: 5, end: 1, catches: []}, {id: 3}, null, "x"]}).added, 0);
assert.throws(() => merge([], {trips: []}));

// The same log on two devices
const srv = (...docs) => new Map(docs.map(d => [d.id, d]));
const a1 = {...trip(1, {n: 1}), rev: 10};
assert.deepEqual(sync([], {}, srv(a1)).trips, [clean(a1)], "a new device gets the trip");
assert.equal(sync([a1], {}, srv({...a1, rev: 9, notes: "old"})).news, false, "an older copy does not win");
assert.equal(sync([{...a1}], {}, srv({...a1, rev: 11, notes: "new"})).trips[0].notes, "new");
assert.equal(sync([{...a1, stars: 4}], {}, srv({...a1, rev: 11})).trips[0].stars, undefined, "a rating taken away elsewhere goes here too");
// Stars: an average for each place, the best first, and only from one to five
{
  const r = ratings([{...trip(1, {at: "A"}), stars: 2}, {...trip(3, {at: "A"}), stars: 5, notes: "sombra"}, {...trip(2, {at: "B"}), stars: 4, place: {name: "B", key: "B", lat: -30, lng: -51}}, trip(4, {at: "C"})]);
  assert.deepEqual([...r].map(([k, x]) => [k, x.mean, x.n]), [["B", 4, 1], ["A", 3.5, 2]]);
  assert.ok(r.get("A").visits[0].notes === "sombra" && r.get("B").place.lat === -30);
  assert.ok(clean({...trip(1, {}), stars: 3}).stars === 3 && !("stars" in clean({...trip(1, {}), stars: 9})) && !("stars" in clean({...trip(1, {}), stars: "5"})));
}
assert.deepEqual(sync([a1], {}, new Map()).trips, [a1], "missing on the server is not deleted here");
assert.equal(sync([a1], {}, srv({id: "t1", gone: true, rev: 12})).trips.length, 0, "deleted on the other device");
assert.equal(sync([], {t1: 12}, srv(a1)).trips.length, 0, "deleted here, not back from the server");
assert.equal(sync([], {}, srv({id: "t1", rev: 5, start: "x"})).trips.length, 0);
assert.equal(clean({...a1, end: null}).end, null);

// The built-in map
const geo = JSON.parse(readFileSync(new URL("./artifact/geo.json", import.meta.url)));
for (const s of spots) assert.ok(!inside(geo.near, s), `${s.town} is outside the state on the map`);
assert.ok(inside(geo.state, at("Santa Maria")) && !inside(geo.near, at("Porto Alegre")) && !inside(geo.state, {lat: -31.2, lng: -51.2}), "the lagoon is water");
assert.ok(inside(geo.near, {lat: -27.6, lng: -50.3}) && inside(geo.near, {lat: -32.5, lng: -56}));

// Which fish is this: every fish has traits the questions offer, and its own answers find it
const {QUESTIONS, rank} = await import("./app/identify.js"), {KNOTS, draw, strands} = await import("./app/knots.js"), {size: knotSize} = await import("./app/knot3d.js"), {rules: laws} = JSON.parse(readFileSync(new URL("./app/rules.json", import.meta.url)));
for (const s of species) {
  assert.ok(s.tell, `${s.id} has no telling sign`);
  for (const [key,,, options] of QUESTIONS) { assert.ok(s.looks[key]?.length, `${s.id}: ${key}`); for (const v of s.looks[key]) assert.ok(options.some(o => o[0] === v), `${s.id}: ${key} ${v}`); }
  const best = rank(species.filter(x => x.where.some(w => s.where.includes(w))), {body: s.looks.body[0], tail: s.looks.tail[0], marks: s.looks.marks});
  assert.equal(best.find(x => x.s === s).off, 0); assert.ok(best.findIndex(x => x.s === s) < 6, `${s.id} comes out as number ${best.findIndex(x => x.s === s) + 1}`);
}
for (const [key,,, options] of QUESTIONS) for (const [v] of options) assert.ok(species.some(s => s.looks[key].includes(v)), `no fish for ${key} ${v}`);
assert.deepEqual(rank(species, {body: "fita"})[0].s.id, "espada");
assert.deepEqual(rank(species, {}).filter(x => x.off).length, 0, "no answer excludes nobody");

// Minimum sizes: each with a source, never on a fish that must be released
for (const s of species) if (s.min) { assert.ok(s.min.cm >= 10 && s.min.cm <= 100 && /^https:/.test(s.min.src[1]), s.id); assert.ok(!laws.some(r => r.fish === s.id) && s.where.join() !== "pp", `${s.id} should have no size`); }
for (const id of ["miraguaia", "bagre", "surubim", "dourado"]) assert.equal(laws.find(r => r.fish === id)?.level, "stop", id);

// How to hold each fish: every one has advice, every bagre warns of its stings, and first aid never says to cut or tie
const {DANGER, SOURCES} = await import("./app/care.js"), {fishSize} = await import("./app/measure.js");
for (const s of species) {
  assert.ok(s.care.kind in DANGER && s.care.say && s.care.hold && s.care.say.length < 75 && (!s.care.src || SOURCES[s.care.src]), `${s.id}: care`);
  assert.equal(s.care.kind === "ferrao", ["pintado", "bagre", "catfish", "jundia", "surubim"].includes(s.id), `${s.id}: only the bagres sting`);
}

// Size from a photo: a fish of 40 cm at half height, a card on the ground, the phone 60 cm above. It must fall inside the range, however the photo is turned
for (const turn of [0, .4, 1.5, 3]) {
  const px = (x, y, z) => { const k = 1500 / (60 - z), c = Math.cos(turn), s = Math.sin(turn); return {x: 800 + k * (x * c - y * s), y: 600 + k * (x * s + y * c)}; };
  const r = fishSize([px(-4.28, 12, 0), px(4.28, 12, 0)], [px(-20, 0, 2.4), px(20, 0, 2.4)], 8.56);
  assert.ok(r.low <= 40 && r.high >= 40 && Math.abs(r.cm - 40) <= 1, JSON.stringify(r));
}
// Photos of a catch survive the backup and the account; anything else in their place does not
const snap = clean({...a1, catches: [{fish: "traira", n: 1, bait: "", kind: "natural", kept: false, cm: 38, est: true, pics: ["myadsr36rqjf8o", "<img>", 3]}]}).catches[0];
assert.deepEqual([snap.pics, snap.est, snap.cm], [["myadsr36rqjf8o"], true, 38]);
assert.ok(!("pics" in clean({...a1, catches: [{fish: "traira", n: 1, kind: "natural", pics: "x"}]}).catches[0]));

// Knots: the 3D needs the same number of points at every moment, all of them numbers, and no line may jump
for (const k of KNOTS) {
  assert.ok(/^https:/.test(k.src[1]) && k.video && k.use && knotSize(k) < 65536, k.id);
  k.say.forEach((say, i) => assert.ok(!/NaN|undefined/.test(draw(k, i + 1)), `${k.name}: ${say}`));
  const flat = t => strands(k, t).flatMap(s => s.at), n = flat(0).length;
  for (let t = 0, before; t <= k.say.length + 1e-9; t += .02) {
    const now = flat(t);
    assert.ok(now.length === n && now.every(p => p.every(Number.isFinite)), `${k.id} at ${t}`);
    if (before && t % 1 > .02) assert.ok(now.every((p, i) => p[0] < -7 || p[0] > 7 || Math.hypot(...p.map((x, j) => x - before[i][j])) < 1.2), `${k.id} jumps at ${t.toFixed(2)}`);
    before = now;
  }
}
assert.deepEqual(KNOTS.filter(k => k.first).map(k => k.id), ["clinch", "palomar", "uni"], "the knots of the first trip");

// The documentation: links reach a file and a heading, and every module is described
const doc = path => readFileSync(new URL(path, import.meta.url), "utf8"), docs = ["README.md", "CHANGELOG.md", ...readdirSync(new URL("./docs/", import.meta.url)).map(f => `docs/${f}`)];
const anchors = text => [...text.matchAll(/^#+ (.+)$/gm)].map(m => m[1].toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, "").replace(/ /g, "-"));
for (const file of docs) for (const [, target] of doc(file).matchAll(/\]\((?!https?:)([^)]+)\)/g)) {
  const [path, heading] = target.split("#"), url = new URL(path || file.split("/").pop(), new URL(file, import.meta.url));
  assert.ok(existsSync(url), `${file}: ${target} does not exist`);
  assert.ok(!heading || anchors(readFileSync(url, "utf8")).includes(heading), `${file}: no heading for ${target}`);
}
for (const f of readdirSync(new URL("./app/", import.meta.url)).filter(f => f.endsWith(".js"))) assert.ok(doc("docs/beliscou-architecture.md").includes(`app/${f}`), `${f} is not in the architecture note`);
console.log("ok");
