import {activeRules, areasAt, around, cellsAround, coastKm, daysSince, hourIndex, inSeason, inside, km, largest, localDay, nearest, nearestOn, samePond, sky, turns} from "./lib.js";
import {connect} from "./cloud.js";
import {show as showBait} from "./bait3d.js";
import {canSwim, swim} from "./fish3d.js";
import {careBox, dangerTag} from "./care.js";
import {openLog} from "./log.js";
import {openGuide} from "./guide.js";
import {openHours} from "./hourcard.js";
import {askFish} from "./identify.js";
import {showKnots} from "./knot3d.js";
import {openMap} from "./map.js";
import {badge, reviews} from "./rate.js";
import {stop} from "./stage3d.js";
import {WORK} from "./work.js";
import {workPlayer} from "./work3d.js";

const $ = id => document.getElementById(id), DAY = 864e5, RECHECK_DAYS = 120;
const saved = {
  get(k, maxAge = Infinity) {
    try { const x = JSON.parse(localStorage.getItem("pesca:" + k)); return x && Date.now() - x.at < maxAge ? x.v : null; } catch { return null; }
  },
  at(k) { try { return JSON.parse(localStorage.getItem("pesca:" + k))?.at || 0; } catch { return 0; } },
  set(k, v, at = Date.now()) { try { localStorage.setItem("pesca:" + k, JSON.stringify({at, v})); return true; } catch { return false; } },
  keys(start) { try { return Object.keys(localStorage).filter(k => k.startsWith("pesca:" + start)).map(k => k.slice(6)); } catch { return []; } }
};
const state = {pos: null, radius: saved.get("radius") || 50, filter: "all", places: [], zones: [], extra: [], found: null, force: [], release: saved.get("release") || false};
// On claude.ai the page may not call other sites or ask for the position: build.py --artifact ships that data beside it.
const HOSTED = !!document.querySelector("meta[name=hosted]");
let snapshot, geo;
let ponds, spots, waters, dams, species, baits, rules, weather, map, log, guide, best, run = 0;

/** el("p.note", "text", child, ...): text is always inserted as text, never as HTML. */
function el(tag, ...kids) {
  const [name, ...cls] = tag.split("."), n = document.createElement(name);
  n.className = cls.join(" ");
  n.append(...kids.filter(k => k != null && k !== "" && k !== false));
  return n;
}
const link = (text, href, cls = "") => Object.assign(el("a" + cls, text), {href, target: "_blank", rel: "noopener"});
const show = (id, ...kids) => $(id).replaceChildren(...kids.filter(k => k || k === 0));
const fmt = opts => { const f = new Intl.DateTimeFormat("pt-BR", {timeZone: "America/Sao_Paulo", ...opts}); return d => d ? f.format(d) : "não há"; };
const hhmm = fmt({hour: "2-digit", minute: "2-digit"}), dayName = fmt({weekday: "short", day: "numeric", month: "short"});
const num = (v, digits = 0) => v.toLocaleString("pt-BR", {minimumFractionDigits: digits, maximumFractionDigits: digits});
const COMPASS = ["N", "NE", "L", "SE", "S", "SO", "O", "NO"], compass = d => COMPASS[Math.round(d / 45) % 8];
const about = p => ({lat: +p.lat.toFixed(2), lng: +p.lng.toFixed(2)});   // about 1 km: what other services see
const byId = id => species.find(s => s.id === id);
// `gid` is Google's id of the place. With it the link opens that listing instead of a search.
const google = (q, gid) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q) + (gid ? "&query_place_id=" + gid : "");
const route = (q, gid) => "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(q) + (gid ? "&destination_place_id=" + gid : "");

async function getJSON(url, seconds = 20) {
  const r = await fetch(url, {signal: AbortSignal.timeout(seconds * 1000)});
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

/** Saved copy when fresh, else the network, else an old saved copy. */
async function cached(key, days, load) {
  const hit = saved.get(key, days * DAY);
  if (hit) return hit;
  try { const v = await load(); saved.set(key, v); return v; }
  catch (e) { const old = saved.get(key); if (old) return old; throw e; }
}

// ---------- weather

async function openMeteo(p) {
  const q = new URLSearchParams({latitude: p.lat, longitude: p.lng, timeformat: "unixtime", timezone: "America/Sao_Paulo", forecast_days: 3,
    hourly: "temperature_2m,precipitation,precipitation_probability,wind_speed_10m,wind_gusts_10m,wind_direction_10m,pressure_msl,cloud_cover,weather_code"});
  const h = (await getJSON("https://api.open-meteo.com/v1/forecast?" + q)).hourly;
  return {t: h.time, temp: h.temperature_2m, rain: h.precipitation, pop: h.precipitation_probability, wind: h.wind_speed_10m,
    gust: h.wind_gusts_10m, dir: h.wind_direction_10m, hpa: h.pressure_msl, cloud: h.cloud_cover, code: h.weather_code};
}

async function findWeather(p) {
  const s = nearest(spots.filter(x => weather.spots[x.town]), p)[0];
  const from = s && {w: weather.spots[s.town], where: s.km < 3 ? s.town : `${s.town}, a ${num(s.km)} km`,
    source: weather.source || ["WeatherAPI.com", "https://www.weatherapi.com/"], built: weather.built, sample: weather.sample};
  const covers = from && hourIndex(from.w.t, Date.now()) >= 0;
  if (covers && s.km <= 40 && Date.now() / 1000 - weather.built < 12 * 3600) return from;
  if (HOSTED) { if (covers && s.km <= 90) return from; throw new Error("saved forecast is over"); }
  const a = about(p);
  try {
    const x = await cached(`tempo:${a.lat},${a.lng}`, 1 / 24, async () => ({w: await openMeteo(a), built: Date.now() / 1000}));
    if (hourIndex(x.w.t, Date.now()) < 0) throw new Error("old forecast");
    return {...x, where: "este ponto", source: ["Open-Meteo", "https://open-meteo.com/"]};
  } catch (e) { if (covers && s.km <= 90) return from; throw e; }
}

const tile = (label, value, note) => el("div.tile", el("span", label), el("b", value), el("small", note || ""));

function showWeather({w, where, source, built, sample: madeUp}) {
  const i = hourIndex(w.t, Date.now()), sum = a => a.reduce((x, y) => x + (y || 0), 0);
  if (i < 0) throw new Error("no current hour");
  const rain = sum(w.rain.slice(i, i + 6)), past = Math.max(0, i - 3), change = w.hpa[i] - w.hpa[past];
  const trend = i === past ? "" : Math.abs(change) < 1 ? "Estável" : `${change > 0 ? "Subiu" : "Caiu"} ${num(Math.abs(change))} em ${i - past} h`;
  const rows = [];
  for (let k = i; k < Math.min(i + 24, w.t.length); k += 3)
    rows.push(el("tr", el("th", hhmm(w.t[k] * 1000)), el("td", Math.round(w.temp[k]) + "°"), el("td", `${w.pop[k] ?? 0}%`),
      el("td", `${Math.round(w.wind[k])} ${compass(w.dir[k])}`), el("td", Math.round(w.hpa[k]))));
  const sample = madeUp ? "TEMPO DE EXEMPLO, não é real. " : "";
  show("now", el("b", `${madeUp ? "EXEMPLO: " : ""}${Math.round(w.temp[i])}°C, vento ${Math.round(w.wind[i])} ${compass(w.dir[i])}`), el("span", rain < .1 ? "Sem chuva em 6 h" : `Chuva em 6 h: ${num(rain, 1)} mm`));
  show("weather",
    el("div.tiles", tile("Ar", Math.round(w.temp[i]) + "°C", `Nuvens ${w.cloud[i]}%`),
      tile("Vento", `${Math.round(w.wind[i])} km/h`, `${compass(w.dir[i])}, rajadas ${Math.round(w.gust[i])}`),
      tile("Chuva em 6 h", num(rain, 1) + " mm", `Chance ${Math.max(...w.pop.slice(i, i + 6).map(x => x || 0))}%`),
      tile("Pressão", Math.round(w.hpa[i]) + " hPa", trend)),
    el("table", el("thead", el("tr", ...["Hora", "Ar", "Chuva", "Vento km/h", "hPa"].map(x => el("th", x)))), el("tbody", ...rows)),
    el("p.note", sample, `Previsão para ${where}, atualizada ${dayName(built * 1000)} às ${hhmm(built * 1000)}. `, link(...source)));
}

// ---------- moon and sun

function moonPicture(phase) {
  // Drawn as seen from the southern hemisphere: a waxing moon is lit on the left.
  const r = 30, x = r * Math.cos(2 * Math.PI * phase), waxing = phase < .5;
  const lit = `M32 2A${r} ${r} 0 0 ${waxing ? 0 : 1} 32 62A${Math.abs(x)} ${r} 0 0 ${(x > 0) === waxing ? 1 : 0} 32 2`;
  const box = el("div.moon");
  box.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" class="dark"/><path d="${lit}" class="lit"/></svg>`;
  return box;
}

function showSky(p) {
  const s = sky(new Date(), p);
  show("sky", el("div.moonrow", moonPicture(s.phase), el("div", el("b", s.name), el("span", `${s.lit}% iluminada`),
      el("span", `Lua cheia: ${dayName(s.full)}`), el("span", `Lua nova: ${dayName(s.fresh)}`))),
    el("div.tiles", tile("Clareia", hhmm(s.dawn), `Sol nasce ${hhmm(s.sunrise)}`), tile("Escurece", hhmm(s.dusk), `Sol se põe ${hhmm(s.sunset)}`),
      tile("Lua nasce", hhmm(s.moonrise)), tile("Lua se põe", hhmm(s.moonset))),
    el("p.note", "A lua pesa pouco: um estudo com 341.959 capturas de muskie achou cerca de 5% a mais perto da lua cheia e da nova. ",
      link("Estudo", "https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4037224/")));
}

// ---------- water: sea near the coast, river flow inland

/** {time, wave_height, ...} by the hour near the coast, or {day, flow} of the river. */
async function waterAt(p) {
  const coast = coastKm(p) <= 15;
  if (HOSTED) {
    const s = nearest(spots.filter(x => snapshot.water[x.town] && !!snapshot.water[x.town].time === coast), p)[0];
    if (!s || s.km > 90) throw new Error("no saved water data");
    return {...snapshot.water[s.town], town: s.town};
  }
  const a = about(p), at = `latitude=${a.lat}&longitude=${a.lng}`;
  if (coast) return (await getJSON(`https://marine-api.open-meteo.com/v1/marine?${at}&hourly=sea_level_height_msl,sea_surface_temperature,wave_height&timeformat=unixtime&forecast_days=3`)).hourly;
  const cells = cellsAround(a);
  return largest(await getJSON(`https://flood-api.open-meteo.com/v1/flood?latitude=${cells.map(c => c.lat)}&longitude=${cells.map(c => c.lng)}&daily=river_discharge&past_days=8&forecast_days=3`));
}

function showWater(h) {
  const credit = link("Open-Meteo", "https://open-meteo.com/"), where = h.town ? `Dados de ${h.town}. ` : "";
  if (h.time) {
    const i = hourIndex(h.time, Date.now());
    if (i < 0 || h.wave_height[i] == null) return show("water", el("p.note", "Sem dados do mar para este ponto."));
    const next = turns(h.time, h.sea_level_height_msl).filter(x => x.t * 1000 > Date.now()).slice(0, 2), sea = h.sea_surface_temperature[i];
    return show("water", el("div.tiles", tile("Mar", sea == null ? "?" : `${num(sea)}°C`), tile("Ondas", `${num(h.wave_height[i], 1)} m`),
        ...next.map(x => tile(x.high ? "Maré alta" : "Maré baixa", hhmm(x.t * 1000), `${dayName(x.t * 1000)}, cerca de ${num(x.v, 1)} m`))),
      el("p.note", where, "A maré é pequena nesta costa e o vento pode pesar mais. Os níveis vêm de um modelo e erram perto das lagoas. Nunca use para navegar. ", credit));
  }
  const d = localDay(new Date()), today = h.day.indexOf(`${d.year}-${d.key}`), q = h.flow, now = q[today], before = q[today - 7], size = v => num(v, v < 10 ? 1 : 0) + " m³/s";
  if (now == null || before == null) return show("water", el("p.note", "Sem dados de rio para este ponto."));
  const pct = Math.round((now / before - 1) * 100);
  show("water", el("div.tiles", tile("Vazão do rio", size(now), "Maior rio perto"),
      tile("Em uma semana", before < .05 ? "?" : Math.abs(pct) < 10 ? "Estável" : `${pct > 0 ? "Subiu" : "Baixou"} ${Math.abs(pct)}%`),
      tile("Daqui a 2 dias", q[today + 2] == null ? "?" : size(q[today + 2]))),
    el("p.note", where, "Estimativa de um modelo, não é medição. Barragens e arroios podem ser bem diferentes. ", credit));
}

// ---------- rules

function ruleCard(r) {
  const d = el("details.rule." + r.level, el("summary", r.title, r.disputed && el("em", "Confirme")), el("p", r.text));
  if (r.sources.length) d.append(el("p.note", "Fonte: ", ...r.sources.flatMap(([n, u], i) => [i ? ", " : "", link(n, u)])));
  return d;
}

async function stateAt(p) {
  if (HOSTED) return inside(geo.near, p) || (!inside(geo.state, p) && nearest(spots, p)[0].km > 60) ? "outra região" : "Rio Grande do Sul";
  const a = about(p);
  try {
    const found = await cached(`uf:${a.lat},${a.lng}`, 365, async () =>
      (await getJSON(`https://api.gbif.org/v1/geocode/reverse?lat=${a.lat}&lng=${a.lng}`, 10)).filter(x => x.type === "GADM1" && x.distance === 0).map(x => x.title));
    if (found.length) return found[0];
  } catch { /* offline: decide by distance */ }
  return nearest(spots, p)[0].km < 90 ? "Rio Grande do Sul" : "outra região";
}

function showRules(p, uf) {
  const chip = $("season");
  if (uf !== "Rio Grande do Sul") {
    chip.className = "banner check"; show("season", el("b", `Fora do RS (${uf})`), el("span", "Regras não cobertas"));
    return show("rules", el("div.banner.stop", `Este ponto fica em ${uf}. As regras daqui valem só para o Rio Grande do Sul: confira as locais antes de pescar.`));
  }
  const areas = areasAt(spots, p), list = state.force, closed = list.find(r => r.from), special = list.some(r => r.areas && !r.from);
  const age = daysSince(rules.checked, Date.now()), [m, d] = closed ? closed.to.split("-") : [];
  chip.className = "banner " + (closed ? "stop" : special ? "check" : "ok");
  const [head, line] = closed ? [`Rios em defeso até ${d}/${m}`, "Ver o que pode"] : special ? ["Lagoas com regras próprias", "Confirme antes"] : ["Sem defeso de rios", "Registrado aqui hoje"];
  show("season", el("b", head), el("span", line));
  show("rules", closed && el("p", el("b", `Rios em defeso até ${d}/${m}. Pesque e pague em geral funciona.`)), special && !closed && el("p", el("b", "Lagoas com regras próprias, e rios perto podem estar em defeso. Confirme antes.")), el("p", areas.length > 1 ? `Você está perto da divisa entre áreas (${areas.map(a => rules.areas[a]).join("; ")}). Vale a regra do rio em que você pescar.` : rules.areas[areas[0]]),
    ...list.map(ruleCard),
    el(age > RECHECK_DAYS ? "p.note.old" : "p.note", `Conferido ${age <= 0 ? "hoje" : `há ${age} dias`}${age > RECHECK_DAYS ? ": antigo demais para confiar. " : ". "}`
      + "O defeso vem do texto do IBAMA; o resto, também de notícias e guias. Confirme com a Patram, da Brigada Militar."));
}

// ---------- places

const BIG = ["Porto Alegre", "Caxias do Sul", "Pelotas", "Santa Maria", "Passo Fundo", "Uruguaiana", "Rio Grande", "Torres", "Bagé", "Ijuí", "Erechim"];
const key = p => p.own || `${p.type}:${p.name}:${p.town || ""}`;
const RELEASE = {sim: ["good", "Dá para soltar"], talvez: ["warn", "Talvez dê para soltar"]};
const plural = (n, one, more) => `${n} ${n === 1 ? one : more}`;
/** What the log knows about a place: trips, and what you thought of it. */
function yours(p) {
  const m = log.place(key(p)), r = log.spots().get(key(p));
  return m.trips ? el("div", el("p.yours", `Você aqui: ${plural(m.trips, "pescaria", "pescarias")}, ${plural(m.n, "peixe", "peixes")}, ${num(m.n / m.hours, 1)} por hora${m.bait ? `, mais com ${m.bait}` : ""}.`), reviews(el, ms => dayName(ms), r)) : null;
}
const starred = p => badge(el, num, log.spots().get(key(p)));
/** Places of your own, once you gave them stars. */
function ownSpots() {
  return [...log?.spots().values() || []].filter(r => r.n && r.place.lat != null && r.place.key.startsWith("meu:")).map(r => ({name: r.place.name, own: r.place.key, lat: r.place.lat, lng: r.place.lng, type: "own", exact: true, sub: "Lugar seu"}));
}
const fishHere = p => Object.assign(el("button.btn", log.live() ? "Ver pescaria em andamento" : "Pescar aqui"), {onclick: () => { tab("log"); log.begin(p); }});
const dist = p => p.km < 1 ? "aqui perto" : `${p.exact ? "" : "cerca de "}${num(p.km)} km`;

function pondCard(p) {
  const today = new Date(new Date().toLocaleString("en-US", {timeZone: "America/Sao_Paulo"})).getDay(), q = `${p.name}, ${p.town}, RS`;
  const status = !p.closed ? null : p.closed.includes(today) ? el("span.bad", "Costuma fechar hoje") : el("span.good", "Costuma abrir hoje");
  const digits = p.phone?.replace(/\D/g, ""), row = (label, value) => el("div.row", el("span", label), value || el("i", "Não encontrado, pergunte ao ligar"));
  const notes = Object.assign(el("textarea"), {value: saved.get("nota:" + key(p)) || "", rows: 2, placeholder: "Preço que me passaram, melhor horário…"});
  const ok = el("small");
  notes.setAttribute("aria-label", `Minhas anotações sobre ${p.name}`);
  notes.oninput = () => { ok.textContent = saved.set("nota:" + key(p), notes.value) ? "Salvo" : "Não foi possível salvar"; log.noted(); };
  return el("details.place.pond", el("summary", el("b", p.name), el("span.sub", `${p.town}, ${dist(p)}`), el("span.tags", starred(p), p.release && el("span." + RELEASE[p.release[0]][0], RELEASE[p.release[0]][1]), status, notes.value && el("span", "Com anotação"))),
    yours(p),
    row("Soltar o peixe", p.release ? p.release[1] : el("i", "Não encontrado. Em muitos lugares todo peixe fisgado é cobrado e não volta: pergunte antes.")),
    row("Preço", p.price), row("Dias e horário", p.open), row("Regras e dicas", p.rules),
    row("Peixes", p.fish && p.fish.map(id => byId(id).name + (p.sport?.includes(id) ? " (só pesque e solte)" : "")).join(", ")),
    row("Telefone", p.phone), p.addr && row("Endereço", p.addr),
    el("div.actions", fishHere(p), p.phone && Object.assign(el("a.btn.alt", "Ligar"), {href: "tel:+55" + digits}), p.wa && link("WhatsApp", "https://wa.me/55" + digits, ".btn.alt"),
      link("Ver no Google Maps", google(q, p.gid), ".btn.alt"), link("Como chegar", route(q, p.gid), ".btn.alt")),
    el("label", "Minhas anotações", notes, ok),
    el("p.note", p.official ? "Inclui dados do próprio local. " : "Dados de guias, podem estar velhos. ", p.seen && `Telefone e horário vistos em ${p.seen.split("-").reverse().join("/")}. `, "Confirme antes de ir. ", p.approx && "O ponto no mapa é aproximado. ", "Fonte: ",
      ...p.src.flatMap(([n, u], i) => [i ? ", " : "", link(n, u)])));
}

const FEW = 5;   // open waters shown in "Tudo", so that they do not bury the ponds
const KIND = {rio: "Rio", lagoa: "Lagoa", represa: "Barragem", mar: "Praia"};
const typeOf = w => w.kind === "mar" ? "mar" : "rio", fishOf = w => [...(w.fish || []), ...(w.cited || []), ...(w.basin || [])];
const banned = id => rules.rules.find(r => r.fish === id);

/** Rivers, lagoons, dams or beaches near p, each at its nearest point. */
function watersNear(type, p, radius, least = 0) {
  const at = waters.filter(w => typeOf(w) === type).map(w => ({...w, type, ...(w.line ? nearestOn(w.line, p) : {})}));
  return around(at, p, radius, least);
}

function waterCard(p) {
  const season = p.type === "rio" && !p.closed && activeRules(rules.rules, [p.rules], new Date()).find(r => r.from), at = `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`;
  const row = (label, ...value) => value.some(Boolean) && el("div.row", el("span", label), ...value);
  const names = (ids = [], also = []) => (ids.length || also.length) > 0 && el("div", ids.length > 0 && el("div.picks", ...[...ids].sort((a, b) => byId(b).native - byId(a).native).map(id =>
    Object.assign(el("button.pick", byId(id).name + (banned(id) ? " (soltar)" : "")), {onclick: () => openCard("fish", id)}))), also.length > 0 && el("p.note", `${ids.length ? "Também" : "Sem ficha aqui"}: ${also.join(", ")}.`));
  return el("details.place." + p.type, el("summary", el("b", p.name), el("span.sub", p.kind === "rio" ? `${KIND.rio}, ponto mais perto a ${p.km < 1 ? "menos de 1" : num(p.km)} km` : `${KIND[p.kind]}, ${p.town}, ${dist(p)}`),
      el("span.tags", starred(p), p.closed ? el("span.bad", "Área protegida, não pesque") : season && el("span.bad", "Em defeso, com limites"))),
    yours(p),
    p.closed && el("p", el("b", p.closed)),
    row("Peixes registrados aqui", names(p.fish, p.also)), row("Citados por guia de pesca, sem registro aqui", names(p.cited, p.alsoCited)),
    row("Sem lista para este lugar. Comuns na mesma bacia", names(p.basin)), !p.fish && !p.cited && !p.basin && el("p", "Nenhuma fonte lista os peixes daqui."),
    row("Limites", p.limits && el("ul", ...p.limits.map(t => el("li", t)))),
    season && row("Agora", `${season.title}, até ${season.to.split("-").reverse().join("/")}. Nada a menos de 1.500 m de barragens, cachoeiras e corredeiras, nem em lagoas marginais.`),
    row("Barragens no caminho", p.dams?.join(", ")), row("Pontos citados pelo guia", p.points?.join("; ")),
    row(p.kind === "rio" ? "Passa por" : "Municípios", (p.towns || (p.kind === "rio" ? [p.town] : [])).join(", ") + (p.more ? ` e mais ${p.more}` : "")),
    el("p.note", "O ponto no mapa é o trecho mais perto, não um acesso conferido. As margens costumam ser particulares: peça licença ao dono."),
    el("div.actions", !p.closed && fishHere(p), link("Ver no Google Maps", google(at), ".btn.alt"), link("Como chegar", route(at), ".btn.alt")),
    el("p.note", "Fonte: ", ...[...(p.kind === "mar" ? [] : [["ANA", "https://www.snirh.gov.br/"]]), ...(p.fish || p.basin ? [["GBIF", "https://www.gbif.org/"], ["Bertaco e outros, 2016", "https://zenodo.org/records/15611990"]] : []), ...(p.src || [])]
      .flatMap(([n, u], i) => [i ? ", " : "", link(n, u)]), ". Registro mostra que a espécie já foi achada ali, não a quantidade."));
}


const extraCard = p => el("details.place." + p.type, el("summary", el("b", p.name), el("span.sub", `${p.sub}, ${dist(p)}`), el("span.tags", starred(p))),
  el("p", p.own ? "Você guardou este lugar no diário. Ele só aparece para você." : "Mapeado por voluntários do OpenStreetMap. Estar no mapa não quer dizer que a pesca é permitida."),
  yours(p), el("div.actions", fishHere(p), link("Ver no Google Maps", google(`${p.lat},${p.lng}`), ".btn.alt"), link("Como chegar", route(`${p.lat},${p.lng}`), ".btn.alt")));

function showPlaces() {
  const p = state.pos, f = state.filter, want = t => f === "all" || f === t, r = state.radius;
  state.zones = want("rio") && state.force.some(x => x.from) ? nearest(dams, p, dams.length).filter(x => x.km <= r + 2) : [];
  const rivers = want("rio") ? watersNear("rio", p, r, f === "rio" ? 3 : 0) : [], few = f === "all" ? rivers.slice(0, FEW) : rivers;
  const mapped = [...state.extra, ...ownSpots().filter(x => km(p, x) <= r)].map(x => ({...x, km: km(p, x)})).filter(x => want(x.type) || (f === "all" && ["other", "own"].includes(x.type)));
  state.places = [...(want("pond") ? around(ponds.filter(x => !state.release || x.release).map(x => ({...x, type: "pond"})), p, r) : []), ...few,
    ...(want("mar") ? watersNear("mar", p, r, f === "mar" ? 3 : 0) : []), ...mapped].sort((a, b) => a.km - b.km);
  show("list", ...state.places.map(x => { const c = x.exact ? extraCard(x) : x.type === "pond" ? pondCard(x) : waterCard(x); c.id = "p:" + key(x); return c; }),
    rivers.length > few.length && Object.assign(el("button.btn.alt", `Ver os ${rivers.length} rios, lagoas e barragens em até ${r} km`), {onclick: () => { filter("rio"); window.scrollTo(0, 0); }}),
    state.zones.length && want("rio") && el("p.note", "Círculos vermelhos no mapa: 1.500 m em volta de barragens de hidrelétrica, onde não se pesca no defeso. Cachoeiras e corredeiras têm o mesmo limite e não estão no mapa."));
  $("release").hidden = $("filters").hidden || !want("pond");
  const inside = state.places.filter(x => x.km <= r).length + rivers.length - few.length;
  $("count").textContent = inside ? `${inside} ${inside > 1 ? "lugares" : "lugar"} em até ${r} km` + (state.places.length + rivers.length - few.length > inside ? ", mais os próximos" : "")
    : `Nada em até ${r} km. Os mais próximos:`;
  const town = nearest(spots, p)[0].town;
  show("search", el("span", "Procurar no Google Maps:"), ...[["Pesque e pague", "pesque e pague"], ["Loja de pesca", "loja de pesca"], ["Rampa de barco", "rampa para barco"]]
    .map(([t, q]) => link(t, google(`${q} perto de ${town}, RS`), ".btn.alt")));
  map.draw(state);
}

/** From the log: the card of a place, moving there when it is not on the list now. */
function showSpot(s) {
  const card = () => $("p:" + s.key);
  tab("where");
  if (!card()) { filter("all"); if (!card()) { $("town").value = ""; go({lat: s.lat, lng: s.lng}); } }
  const c = card();
  if (c) { c.open = true; c.scrollIntoView({block: "start"}); }
}

function openPlace(p) {
  if (!state.pos) go({lat: p.lat, lng: p.lng, town: p.town});   // tapped on the first screen, before choosing a town
  const c = $("p:" + key(p));
  if (!c) return;
  c.open = true;
  c.scrollIntoView({block: "start", behavior: "smooth"});
}

const KINDS = [[t => /pesque|pesqueiro/i.test(t.name || ""), "Pesque e pague", "pond"], [t => t.leisure === "fishing", "Local de pesca", "other"],
  [t => t.shop, "Loja de pesca", "other"], [t => t.man_made === "pier", "Trapiche ou píer", "other"], [t => t.leisure === "slipway", "Rampa de barco", "other"],
  [t => t.waterway, "Rio", "rio"], [() => true, "Lago ou barragem", "rio"]];

async function findMore() {
  const p = state.pos, mine = run, r = Math.min(state.radius, 30), a = about(p), here = `(around:${r * 1000},${a.lat},${a.lng})`;
  const btn = $("find"), say = $("found");
  btn.disabled = true; say.textContent = "Procurando no OpenStreetMap…";
  try {
    const list = await cached(`osm:${a.lat},${a.lng},${r}`, 30, async () => {
      const q = `[out:json][timeout:25];(nwr[name~"pesque|pesqueiro",i]${here};nwr[leisure=fishing]${here};nwr[shop=fishing]${here};way[natural=water][name]${here};`
        + `relation[natural=water][name]${here};way[waterway=river][name]${here};nwr[man_made=pier]${here};nwr[leisure=slipway]${here};);out tags center 400;`;
      const best = {};
      for (const e of (await getJSON("https://overpass-api.de/api/interpreter?data=" + encodeURIComponent(q), 30)).elements) {
        const c = e.center || e, [, sub, type] = KINDS.find(([is]) => is(e.tags)), name = e.tags.name || sub;
        if (c.lat == null) continue;
        const x = {lat: c.lat, lng: c.lon, name, sub, type, exact: true, town: "", km: km(a, {lat: c.lat, lng: c.lon})};
        const id = sub + (e.tags.name ? name : e.id);   // a river comes in many pieces: keep the nearest
        if (!best[id] || x.km < best[id].km) best[id] = x;
      }
      return Object.values(best).sort((x, y) => x.km - y.km).slice(0, 60);
    });
    if (mine !== run) return;
    state.extra = list.filter(x => x.type !== "pond" || !ponds.some(k => samePond(k.name, x.name) && km(k, x) < 25));
    showPlaces();
    say.textContent = state.extra.length ? `${state.extra.length} lugares incluídos na lista e no mapa.` : `Nada novo em até ${r} km.`;
  } catch {
    if (mine === run) say.textContent = "O OpenStreetMap não respondeu. Tente em um minuto ou use os botões do Google Maps.";
  } finally { btn.disabled = false; }
}

// ---------- fish

async function records(p, radius) {
  if (HOSTED) {
    const s = nearest(spots.filter(x => snapshot.fish[x.town]), p)[0];
    if (!s || s.km > 60) throw new Error("no saved records");
    return {...snapshot.fish[s.town], where: `50 km de ${s.town}`};
  }
  const a = {lat: Math.round(p.lat * 20) / 20, lng: Math.round(p.lng * 20) / 20}, local = species.filter(s => s.native);
  return cached(`peixes:${a.lat.toFixed(2)},${a.lng.toFixed(2)},${radius}`, 30, async () => {
    const base = `https://api.gbif.org/v1/occurrence/search?limit=0&facet=speciesKey&facetLimit=100&geoDistance=${a.lat},${a.lng},${radius}km&`
      + local.map(s => "taxonKey=" + s.key).join("&");
    const [all, recent] = await Promise.all([base, `${base}&year=2010,${localDay(new Date()).year}`].map(u => getJSON(u, 30)));
    const count = j => Object.fromEntries((j.facets[0]?.counts || []).map(c => [c.name, c.count]));
    return {all: count(all), recent: count(recent)};
  });
}

const PREFER = {natural: "Isca natural", artificial: "Isca artificial", ambas: "Natural ou artificial"};

/** The photo, with a button that swaps it for a swimming toy fish. */
function picture(s) {
  const [by, licence, id] = s.photo, box = el("div.photo"), img = Object.assign(el("img"), {src: `fish/${s.id}.jpg`, alt: s.name, loading: "lazy"});
  const credit = el("p.note", "Foto: ", link(by, `https://www.inaturalist.org/photos/${id}`), `, ${licence}`), toy = el("p.note", "Só por diversão, não use para identificar. Arraste para girar, toque para acelerar.");
  const back = () => { box.classList.remove("water"); box.replaceChildren(img); toy.replaceWith(credit); btn.textContent = "Ver em 3D"; };
  const btn = Object.assign(el("button.btn.alt", "Ver em 3D"), {onclick: () => {
    if (box.classList.contains("water")) return stop();
    box.replaceChildren();
    if (!swim(s.id, box, back)) { box.append(img); btn.replaceWith(el("p.note", "Este aparelho não mostra 3D.")); return; }
    box.classList.add("water"); credit.replaceWith(toy); btn.textContent = "Ver a foto";
  }});
  box.append(img);
  return el("div", box, credit, canSwim(s.id) && btn);
}

/** What the law says about size, and the ruler. A fish without a rule says so. Private ponds set their own rules. */
function sizeRow(s) {
  if (s.where.join() === "pp") return "";
  const open = Object.assign(el("button.pick", "Medir na régua"), {type: "button", onclick: () => guide.ruler(s.min?.cm, s.name)}), m = s.min;
  return el("div.row", el("span", "Tamanho mínimo"), ...(m ? [el("b", `${m.cm} cm`), `, do focinho à ponta da cauda. ${m.note ? `${m.note} ` : ""}`, link(m.src[0], m.src[1])] : [`Não encontramos na lei. ${s.nomin ? `${s.nomin} ` : ""}Na dúvida, solte os pequenos.`]),
    s.where.includes("pp") && el("p.note", "No pesque e pague, vale a regra da casa."), el("div.picks", open));
}

function fishCard(s, tags, where) {
  const row = (label, value, more) => value && el("div.row", el("span", label), value, more), month = i => new Date(2026, i - 1, 15).toLocaleDateString("pt-BR", {month: "long"});
  const you = log.fish(s.id), thumb = Object.assign(el("img"), {src: `fish/${s.id}.jpg`, alt: "", loading: "lazy"});
  const card = el("details.fish", el("summary", thumb, el("div", el("b", s.name), el("span.tags", ...tags, dangerTag(s, el), s.prefer && el("span", PREFER[s.prefer])))), picture(s),
    careBox(s, {el, link, hurt: guide.hurt}), you.n > 0 && el("p.yours", `Você já pegou ${you.n}${you.biggest ? `, o maior com ${you.biggest} cm` : ""}${you.bait ? `, mais com ${you.bait}` : ""}.`),
    row("Come", s.eats), row("Melhor isca", s.prefer && {natural: "Natural", artificial: "Artificial", ambas: "As duas funcionam"}[s.prefer]),
    row("Naturais", s.natural, baitPicks(s, "natural")), row("Artificiais", s.artificial, baitPicks(s, "artificial")), row("Como pescar", s.how),
    !banned(s.id) && sizeRow(s), row("Quando", s.when && `${s.months[0] === 1 && s.months[1] === 12 ? "Ano todo" : `De ${month(s.months[0])} a ${month(s.months[1])}`}, melhor: ${s.when}`,
      Object.assign(el("button.pick", "Ver as melhores horas"), {onclick: () => { best.fish(s.id); tab("weather"); }})),
    row("Horas", s.hour?.say),
    row("Onde", where), el("p.note", el("i", s.sci), s.native ? "" : ". Não é nativo do RS: não solte em rios", ". ",
      ...(s.src ? ["Fonte: ", link(...s.src)] : ["Orientação geral, sem estudo local."])));
  card.dataset.id = s.id;
  return card;
}

const takes = (s, b) => new RegExp(b.match, "i").test(s[b.kind] || "") && !banned(s.id);
const baitPicks = (s, kind) => {
  const list = baits.filter(b => b.kind === kind && takes(s, b));
  return list.length > 0 && el("div.picks", ...list.map(b => Object.assign(el("button.pick", b.name), {onclick: () => openCard("baits", b.id)})));
};

/** A bait: a still picture that comes alive when the card opens. */
function baitCard(b, fish) {
  const still = cls => Object.assign(el("img" + cls), {src: `bait/${b.id}.webp`, alt: "", loading: "lazy"}), box = el("div.photo.water", still(""));
  const water = WORK[b.id] && workPlayer(b.id, {el, link, still: () => still("")}), look = el("div", box, el("p.note", "Modelo ilustrativo, sem escala: cor e tamanho variam. Arraste para girar.")), tabs = el("div.seg");
  const card = el("details.fish.bait", el("summary", still(""), el("div", el("b", b.name), el("span.tags", el("span", `Para ${plural(fish.length, "peixe", "peixes")}`)))), water ? tabs : "", look, water ? water.root : "",
    el("div.row", el("span", "O que é"), b.what), el("div.row", el("span", b.kind === "natural" ? "Como iscar" : "Como trabalhar"), b.use),
    el("div.row", el("span", "Boa para"), el("div.picks", ...fish.map(s => Object.assign(el("button.pick", s.name), {onclick: () => openCard("fish", s.id)})))),
    el("p.note", ...(b.src ? ["Fonte: ", link(...b.src)] : ["Orientação geral, sem fonte local."])));
  card.dataset.id = b.id;
  card.ontoggle = () => {
    if (!card.open) return card.querySelector("canvas") && stop();
    turn(false);
  };
  /** The model by itself, or the bait being worked in the water. */
  const turn = working => {
    [...tabs.children].forEach((x, i) => x.setAttribute("aria-pressed", !!i === working));
    look.hidden = working; if (water) water.root.hidden = !working;
    if (working) return water.open();
    box.replaceChildren();
    if (!showBait(b.id, box, () => box.replaceChildren(still("")))) box.append(still(""));
  };
  tabs.append(...["Ver a isca", "Como trabalhar"].map((label, i) => Object.assign(el("button", label), {type: "button", onclick: () => turn(!!i)})));
  return card;
}

/** Baits for the fish of the chosen kind of water. */
function showBaits() {
  const where = {pond: "pp", rio: "rio", mar: "mar"}[state.filter], out = [];
  for (const [kind, title] of [["natural", "Naturais"], ["artificial", "Artificiais"]]) {
    const list = baits.filter(b => b.kind === kind).map(b => [b, species.filter(s => (!where || s.where.includes(where)) && takes(s, b))]).filter(([, fish]) => fish.length);
    out.push(el("h3", title), ...list.sort((a, b) => b[1].length - a[1].length).map(([b, fish]) => baitCard(b, fish)));
  }
  show("baits", ...out, el("p.note", "No defeso, só vale o que a regra do lugar permite. Veja a aba Regras."));
}

/** "Que peixe é este?" among the fish of the chosen kind of water. */
function showWhich() {
  const where = {pond: "pp", rio: "rio", mar: "mar"}[state.filter];
  askFish($("which"), {el, list: species.filter(s => !where || s.where.includes(where)), open: id => openCard("fish", id), tags: s => [banned(s.id) && el("span.bad", "Soltar"), dangerTag(s, el)].filter(Boolean)});
}

/** Peixes, Iscas, Nós or Que peixe é?, inside the same tab. */
function view(name) {
  for (const b of $("views").children) b.setAttribute("aria-pressed", b.dataset.view === name);
  for (const id of ["fish", "baits", "knots", "which"]) $(id).hidden = id !== name;
}

/** From a name on another card to the card of that fish or bait. */
function openCard(name, id) {
  tab("fish"); view(name);
  const find = () => [...$(name).querySelectorAll(`[data-id=${id}]`)].pop();   // the open water section comes last
  if (!find() && name === "fish") $("fish").append(el("h3", "Outro peixe"), fishCard(byId(id), [], "Não aparece perto do lugar escolhido."));
  if (!find() && name === "baits") { const b = baits.find(x => x.id === id); $("baits").append(el("h3", "Outra isca"), baitCard(b, species.filter(s => takes(s, b)))); }
  const c = find();
  if (c) { c.open = true; c.scrollIntoView({block: "start"}); }
}

function showFish() {
  const p = state.pos, f = state.filter, month = localDay(new Date()).month, closed = state.force.some(r => r.from), out = [];
  const season = s => inSeason(s.months, month) ? el("span.good", "Boa época") : el("span", "Fora da época");
  if (f === "all" || f === "pond") {
    const near = around(ponds.filter(x => !state.release || x.release), p, state.radius), at = id => near.filter(x => x.fish?.includes(id));
    const list = species.filter(s => s.where.includes("pp") && at(s.id).length).sort((a, b) => inSeason(b.months, month) - inSeason(a.months, month) || at(b.id).length - at(a.id).length);
    const unknown = near.filter(x => !x.fish).length;
    out.push(el("h3", "Nos pesque e pague perto"),
      ...list.map(s => fishCard(s, [at(s.id).every(x => x.sport?.includes(s.id)) ? el("span.bad", "Só pesque e solte") : season(s)], at(s.id).map(x => `${x.name} (${x.town})`).join(", "))),
      el("p.note", (list.length ? "" : "Não encontramos a lista de peixes dos locais mais próximos. ") + (unknown ? `${unknown} de ${near.length} locais perto não informam os peixes: ligue para saber.` : "")));
  }
  const coast = coastKm(p) <= state.radius;
  for (const [t, title] of [["rio", "Em rios e lagoas perto"], ["mar", "No mar"]]) {
    if (f !== "all" && f !== t) continue;
    if (t === "mar" && !coast) { if (f === "mar") out.push(el("h3", title), el("p", `O mar fica a ${num(coastKm(p))} km, fora do raio de ${state.radius} km.`)); continue; }
    out.push(el("h3", title));
    if (state.found === "loading") { out.push(el("p.note", "Buscando registros…")); continue; }
    const near = watersNear(t, p, state.radius, f === t ? 3 : 0).filter(w => !w.closed), inWater = s => near.filter(w => w.fish?.includes(s.id) || w.cited?.includes(s.id));
    const n = (s, k) => state.found?.[k][s.key] || 0, wild = species.filter(s => (s.native && s.where.includes(t) && (!state.found || n(s, "all"))) || inWater(s).length);
    const line = s => {
      const w = inWater(s), named = w.slice(0, 6).map(x => x.name).join(", ") + (w.length > 6 ? ` e mais ${w.length - 6}` : "");
      const count = n(s, "all") ? `${n(s, "all")} registro${n(s, "all") > 1 ? "s" : ""} em até ${state.found.where || `${Math.min(state.radius, 50)} km`}, ${n(s, "recent")} desde 2010` : "";
      return [named, count].filter(Boolean).join(". ") || "Espécie do RS, sem consulta de registros agora";
    };
    const free = wild.filter(s => !banned(s.id)).sort((a, b) => inSeason(b.months, month) - inSeason(a.months, month) || n(b, "recent") - n(a, "recent") || n(b, "all") - n(a, "all"));
    out.push(...free.map(s => fishCard(s, [t === "rio" && closed ? el("span.bad", "Defeso, com limites") : season(s)], line(s))),
      ...wild.filter(s => banned(s.id)).map(s => fishCard({...s, prefer: "", natural: "", artificial: "", how: banned(s.id).text}, [el("span.bad", "Soltar")], line(s))));
    if (!wild.length) out.push(el("p", "Sem registros das espécies da nossa lista neste raio."));
  }
  if (f !== "pond") out.push(el("p.note", "Registros mostram onde cientistas e voluntários acharam a espécie, não a quantidade de peixes. ", link("GBIF.org", "https://www.gbif.org/")));
  show("fish", ...out);
}

// ---------- page

function tab(name) {
  for (const b of document.querySelectorAll("nav button")) b.dataset.tab === name ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current");
  for (const s of document.querySelectorAll("[data-page]")) s.hidden = s.dataset.page !== name;
  $("filters").hidden = !["where", "fish"].includes(name);
  $("release").hidden = $("filters").hidden || !["all", "pond"].includes(state.filter);
  $("count").hidden = name !== "where"; $("bar").hidden = $("filters").hidden;
  if (name === "log") log.draw();
  if (name === "weather") best?.draw();   // the hour may have passed since
  window.scrollTo(0, 0);
  if (name === "where") map.resize();
}

/** A dot on the log tab while a trip is on. */
const fishing = () => document.querySelector("[data-tab=log]").classList.toggle("live", !!log?.live());

function filter(f) {
  state.filter = f;
  for (const b of $("filters").children) b.setAttribute("aria-pressed", b.dataset.filter === f);
  if (state.pos) { showPlaces(); showFish(); }
  showBaits(); showWhich();
}

function load() {
  const p = state.pos, mine = ++run;
  const safe = (ids, what, job) => job.catch(e => { console.warn(what, e); if (mine === run) for (const id of ids) show(id, el("p.note", `${what}: indisponível agora.`)); });
  $("empty").hidden = true; $("sheet").hidden = false; $("tabs").hidden = false; $("found").textContent = "";
  const s = nearest(spots, p)[0];
  $("where").textContent = p.town || (s.km < 3 ? `Perto de ${s.town}` : s.km < 90 ? `A ${num(s.km)} km de ${s.town}` : `${num(p.lat, 2)}; ${num(p.lng, 2)}`);
  $("town").options[0].textContent = p.town ? "Cidade" : $("where").textContent;
  $("grow").hidden = false; document.body.classList.add("placed");
  Object.assign(state, {extra: [], found: "loading", force: activeRules(rules.rules, areasAt(spots, p), new Date())});
  for (const id of ["now", "weather", "water"]) show(id, el("span.note", "Carregando…"));
  showPlaces(); map.fit(state); showFish(); showSky(p); showRules(p, "Rio Grande do Sul");
  stateAt(p).then(uf => { if (mine === run && uf !== "Rio Grande do Sul") { state.force = []; showRules(p, uf); showFish(); } });
  best.place(p, coastKm(p) <= 15);
  const wx = findWeather(p), water = waterAt(p);
  safe(["now", "weather"], "Tempo", wx.then(x => mine === run && showWeather(x)));
  safe(["water"], "Dados da água", water.then(x => mine === run && showWater(x)));
  wx.catch(() => null).then(x => mine === run && best.weather(x?.w));
  water.catch(() => null).then(x => mine === run && best.water(x));
  records(p, Math.min(state.radius, 50)).catch(() => null).then(x => { if (mine === run) { state.found = x; showFish(); } });
}

function go(pos) { state.pos = pos; if (pos.town) $("town").value = pos.town; saved.set("pos", pos); load(); }

function locate() {
  const say = t => { $("status").textContent = t; };
  if (!navigator.geolocation) return say("Este navegador não informa a localização. Escolha uma cidade ou toque no mapa.");
  say("Procurando você…");
  navigator.geolocation.getCurrentPosition(
    g => { say(""); $("town").value = ""; go({lat: g.coords.latitude, lng: g.coords.longitude}); },
    e => say(e.code === 1 ? "A localização está desligada para esta página. Escolha uma cidade ou toque no mapa." : "Não consegui achar você. Escolha uma cidade ou toque no mapa."),
    {timeout: 15000, maximumAge: 300000, enableHighAccuracy: true});
}

async function start() {
  guide = openGuide({el, link, saved});   // needs no data: the buttons work while the rest loads
  $("begin").onclick = $("first").onclick = guide.first; $("ruler").onclick = () => guide.ruler(); $("hurt").onclick = guide.hurt;
  if (!HOSTED && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").then(() => navigator.serviceWorker.ready).then(r => r.active.postMessage("photos")).catch(e => console.warn("offline copy", e));
  [ponds, spots, waters, dams, species, baits, rules, weather] = await Promise.all([..."ponds spots waters dams species baits rules".split(" ").map(f => getJSON(f + ".json")),
    getJSON("weather.json").catch(() => ({spots: {}, built: 0}))]);
  if (HOSTED) {
    [snapshot, geo] = await Promise.all(["snapshot.json", "geo.json"].map(f => getJSON(f)));
    $("me").hidden = $("start").hidden = $("find").hidden = true;
    $("privacy").textContent = "Escolha uma cidade acima ou toque no mapa. Tempo, água e registros de peixes foram salvos junto com a página, com a data de cada um.";
  }
  const towns = {};
  for (const x of [...ponds, ...spots]) towns[x.town] = x;   // open water last: its point is the town itself
  $("town").append(...Object.keys(towns).sort((a, b) => a.localeCompare(b, "pt")).map(t => new Option(t, t)));
  $("radius").value = state.radius;
  map = openMap("map", (lat, lng) => { $("town").value = ""; go({lat, lng}); }, openPlace, geo, [...spots].sort((a, b) => BIG.includes(b.town) - BIG.includes(a.town)));
  log = openLog({root: $("log"), el, sheet: guide.sheet, care: s => careBox(s, {el, link, hurt: guide.hurt, brief: true}), measure: s => guide.ruler(s?.min?.cm, s?.name), which: () => { tab("fish"); view("which"); }, gps: HOSTED || !navigator.geolocation ? null : () => new Promise((ok, no) => navigator.geolocation.getCurrentPosition(g => ok({lat: g.coords.latitude, lng: g.coords.longitude}), no, {timeout: 15000, enableHighAccuracy: true})), saved, species, getJSON, about, num, here: () => state.pos && {...state.pos, name: $("where").textContent},
    places: () => [...ponds.map(x => ({...x, type: "pond"})), ...waters.map(x => ({...x, type: typeOf(x), fish: fishOf(x)})),
      ...spots.map(x => ({...x, type: x.kinds.includes("mar") ? "mar" : "rio", name: x.water})), ...state.extra, ...ownSpots()], show: showSpot,
    ...(HOSTED ? {cloud: window.claude && connect, forecast: p => { const s = nearest(spots.filter(x => weather.spots[x.town]), p)[0]; return s?.km <= 90 ? weather.spots[s.town] : null; },
      saveFile: async (filename, data) => { const d = await window.claude?.use("downloads"); if (!d) throw new Error("no downloads here"); await d.save({filename, data}); }} : {}),
    changed: () => { fishing(); if (state.pos) { showPlaces(); showFish(); } }});
  best = openHours($("hours"), {el, link, species, banned, inSeason, month: () => localDay(new Date()).month, saved, num, hhmm, dayName, closed: () => state.force.some(r => r.from), toRules: () => tab("rules"), yours: log.hour});
  map.draw({places: ponds.map(x => ({...x, type: "pond"}))});
  $("me").onclick = $("start").onclick = locate;
  $("find").onclick = findMore;
  $("grow").onclick = () => {
    const big = document.body.classList.toggle("bigmap");
    $("grow").textContent = big ? "Reduzir" : "Ampliar"; $("grow").setAttribute("aria-expanded", big);
    map.fit(state);
  };
  $("town").onchange = e => { const x = towns[e.target.value]; if (x) go({lat: x.lat, lng: x.lng, town: x.town}); };
  $("radius").onchange = e => { state.radius = +e.target.value; saved.set("radius", state.radius); if (state.pos) load(); };
  for (const b of document.querySelectorAll("nav button")) b.onclick = () => tab(b.dataset.tab);
  for (const b of $("filters").children) b.onclick = () => filter(b.dataset.filter);
  const release = $("release").querySelector("input");
  release.checked = state.release;
  release.onchange = () => { state.release = release.checked; saved.set("release", state.release); showPlaces(); showFish(); };
  for (const b of $("views").children) b.onclick = () => view(b.dataset.view);
  showBaits(); showWhich(); showKnots($("knots"), {el, link});
  $("season").onclick = () => tab("rules");
  $("now").onclick = () => tab("weather");
  const last = saved.get("pos");
  if (last) { state.pos = last; if (last.town) $("town").value = last.town; load(); fishing(); if (log.live() || log.halfway()) tab("log"); }   // back at the water: straight to the trip
}

// A new version of a page on claude.ai reloads it: come back to the same tab.
start().then(() => {
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({tab: document.querySelector("nav [aria-current]")?.dataset.tab, catch: log.halfway()}));
  hot?.ready?.(d => { if (d?.tab && state.pos) { tab(d.tab); log.resume(d.catch); } });
}).catch(e => { console.error(e); $("status").textContent = "A página não carregou. Verifique a conexão e recarregue."; });
