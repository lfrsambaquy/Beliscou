// The trip log. It stays on the phone, or in the viewer's own Claude account when the page runs there (cloud.js).
// Only a rounded position goes out, to fetch the weather of the trip. Photos never leave the phone (photos.js).
import {dangerTag} from "./care.js";
import {inSeason} from "./lib.js";
import {caught, EACH, FIRST, hours, merge, mine, patterns, ratings, sync} from "./learn.js";
import {openMeasure} from "./measure.js";
import * as photos from "./photos.js";
import {badge, picker, reviews} from "./rate.js";

export function openLog({root, el, sheet, care, measure, which, saved, species, getJSON, about, num, places, here, changed, forecast, saveFile, cloud, gps, show}) {
  let trips = saved.get("trips") || [], gone = saved.get("gone") || {}, open = null, form = null, message = "", account = null, kept = cloud ? "late" : "local", stale = false, details = false, ready = null, rating = null, timer;
  const done = () => trips.filter(t => t.end && !t.draft), live = () => trips.find(t => !t.end);
  const day = ms => new Date(ms).toLocaleDateString("pt-BR", {weekday: "short", day: "numeric", month: "short", year: "numeric"});
  const clock = ms => new Date(ms).toLocaleTimeString("pt-BR", {hour: "2-digit", minute: "2-digit"});
  const span = ms => { const m = Math.max(0, Math.round(ms / 6e4)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`; };
  const fishName = id => species.find(s => s.id === id)?.name || (id === "outro" ? "Outro peixe" : id);
  const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
  const button = (text, onclick, cls = "") => Object.assign(el("button" + cls, text), {type: "button", onclick});
  const field = (label, input) => el("label", label, input);
  const input = (props, onchange) => Object.assign(document.createElement("input"), props, onchange && {onchange});
  const check = (text, checked, onchange) => el("label.check", input({type: "checkbox", checked}, onchange), text);
  const localTime = ms => { const d = new Date(ms); return new Date(ms - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };

  const face = t => JSON.stringify({...t, rev: 0}), seen = new Map(trips.map(t => [t.id, face(t)]));
  /** Saves on the phone, marks what changed, and sends it to the account after a pause. */
  function keepAll() {
    for (const t of trips) if (seen.get(t.id) !== face(t)) { seen.set(t.id, face(t)); t.rev = Math.max(Date.now(), (t.rev || 0) + 1); }
    saved.set("gone", gone);
    clearTimeout(timer); timer = setTimeout(send, 800);
    return saved.set("trips", trips);
  }
  function send() {
    const notes = Object.fromEntries(saved.keys("nota:").map(k => [k, {v: saved.get(k), at: saved.at(k)}])), rev = Math.max(0, ...Object.values(notes).map(n => n.at));
    account?.push([...trips.map(t => [t.id, JSON.parse(JSON.stringify({rev: 1, ...t}))]), ...Object.entries(gone).map(([id, r]) => [id, {gone: true, rev: r}]), ...(rev ? [["notas", {rev, notes}]] : [])]);
  }
  /** The account has answered: take in what is newer there, then send what is newer here. */
  function receive(server) {
    let fresh = false;
    for (const [k, n] of Object.entries(server.get("notas")?.notes || {})) if (k.startsWith("nota:") && typeof n?.v === "string" && n.at > saved.at(k)) { saved.set(k, n.v, n.at); fresh = true; }
    const r = sync(trips, gone, new Map([...server].filter(([id]) => id !== "notas")));
    trips = r.trips; gone = r.gone;
    if (r.news) { for (const t of trips) seen.set(t.id, face(t)); saved.set("trips", trips); saved.set("gone", gone); }
    send();
    if (!r.news && !fresh) return;
    changed();
    if (root.contains(document.activeElement)) stale = true; else draw();   // never redraw under someone typing
  }
  root.addEventListener("focusout", () => setTimeout(() => { if (stale && !root.contains(document.activeElement)) draw(); }));

  const close = () => { form = null; saved.set("half", null); };
  const inUse = () => new Set([...trips.flatMap(t => t.catches), form].flatMap(c => c?.pics || []));

  function store() {
    ready = null;
    if (!keepAll()) message = kept === "account" ? "" : "Não consegui salvar neste aparelho. Salve uma cópia agora.";
    changed();
    draw();
  }

  /** Weather over the trip, and the pressure against the same hour the day before. Tried again each time the app opens. */
  async function weather(t) {
    if (t.wx || !t.end || t.draft || t.place?.lat == null || t.end > Date.now()) return;
    const mid = (t.start + t.end) / 2, a = about(t.place), iso = ms => new Intl.DateTimeFormat("en-CA", {timeZone: "America/Sao_Paulo"}).format(ms);
    const q = new URLSearchParams({latitude: a.lat, longitude: a.lng, start_date: iso(mid - 864e5), end_date: iso(t.end), timeformat: "unixtime", timezone: "America/Sao_Paulo",
      hourly: "temperature_2m,precipitation,wind_speed_10m,pressure_msl"});
    let h = forecast?.(t.place);
    if (!forecast) {
      const x = (await getJSON((Date.now() - mid > 85 * 864e5 ? "https://archive-api.open-meteo.com/v1/archive?" : "https://api.open-meteo.com/v1/forecast?") + q)).hourly;
      h = {t: x.time, temp: x.temperature_2m, rain: x.precipitation, wind: x.wind_speed_10m, hpa: x.pressure_msl};
    }
    if (!h) return;
    const at = ms => h.t.findIndex(x => x * 1000 <= ms && ms < (x + 3600) * 1000), from = at(t.start), to = at(t.end), i = at(mid), before = at(mid - 864e5);
    const mean = k => { const v = h[k].slice(from, to + 1).filter(x => x != null); return v.reduce((x, y) => x + y, 0) / v.length; };
    if ([from, to, i, before].includes(-1) || h.hpa[i] == null || h.hpa[before] == null) return;
    const wx = {temp: mean("temp"), wind: mean("wind"), hpa: h.hpa[i], change: h.hpa[i] - h.hpa[before],
      rain: h.rain.slice(from, to + 1).reduce((x, y) => x + (y || 0), 0)};
    if (Object.values(wx).every(isFinite)) { t.wx = wx; return true; }
  }
  async function weatherForAll() {
    let any = false;
    for (const t of done().filter(t => !t.wx).slice(0, 5)) any = await weather(t).catch(() => false) || any;
    // Do not redraw over someone typing: the weather shows the next time the log is drawn.
    if (any) { keepAll(); if (!form && !open) draw(); }
  }

  const placeOf = p => ({name: p.name, key: p.own || `${p.type}:${p.name}:${p.town || ""}`, lat: p.lat, lng: p.lng});
  const newTrip = (place, start, end) => ({id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, place, start, end, natural: false, artificial: false, catches: [], notes: "", wx: null});

  function begin(p) {
    const pos = here(), spot = p ? placeOf(p) : pos && {name: pos.name, key: `meu:${pos.name}`, lat: pos.lat, lng: pos.lng};
    if (!live()) { trips.unshift(newTrip(spot || null, Date.now(), null)); close(); message = ""; store(); } else draw();
  }

  const BAITS = [["Minhoca"], ["Massa"], ["Milho"], ["Lambari"], ["Spinner", 1], ["Plug", 1]].map(([bait, art]) => ({bait, kind: art ? "artificial" : "natural"}));
  const same = (a, b) => a.kind === b.kind && a.bait.toLowerCase() === b.bait.toLowerCase();
  const photo = id => Object.assign(document.createElement("img"), {src: `fish/${id}.jpg`, alt: "", onerror: e => e.target.remove()});
  const baitName = c => c.bait || (c.kind === "artificial" ? "artificial" : "natural");

  /** One of your photos. Empty when it is on another phone. */
  function shot(id, onclick) {
    const img = el("img"), b = button("", onclick, ".shot"); b.append(img); b.ariaLabel = "Ver a foto"; img.alt = "Sua foto";
    photos.get(id).then(blob => { if (!blob) throw 0; img.src = URL.createObjectURL(blob); img.onload = () => URL.revokeObjectURL(img.src); }).catch(() => { b.disabled = true; b.replaceChildren(el("small", "Foto em outro aparelho")); });
    return b;
  }
  /** The photo over the app. `actions` are the buttons for a catch still being written. */
  async function lookAt(id, name, actions = () => []) {
    const blob = await photos.get(id).catch(() => null); if (!blob) return;
    const img = Object.assign(el("img.full"), {src: URL.createObjectURL(blob), alt: name}), file = new File([blob], "peixe.jpg", {type: "image/jpeg"});
    const row = el("div.actions"), box = sheet(name, img, row);
    row.append(...actions(blob, () => box.close()), ...(!cloud && navigator.canShare?.({files: [file]}) ? [button("Enviar ou salvar", () => navigator.share({files: [file]}).catch(() => {}), ".alt")] : []));
  }

  /** The fish to offer: caught on this trip, then stocked at the place, then your usual ones, then what lives in this kind of water now. */
  function likely(t) {
    const known = places().find(p => placeOf(p).key === t.place?.key), water = known?.type === "pond" ? "pp" : known?.type, all = {}, month = new Date(t.start).getMonth() + 1;
    for (const c of trips.flatMap(x => x.catches)) all[c.fish] = (all[c.fish] || 0) + 1;
    const last = s => t.catches.findLastIndex(c => c.fish === s.id);
    const score = s => (last(s) >= 0 ? 1e4 + last(s) : 0) + (known?.fish?.includes(s.id) ? 1000 : 0) + Math.min(all[s.id] || 0, 99) * 5 + (water && s.where.includes(water) ? 3 : 0) + (inSeason(s.months, month) ? 1 : 0);
    return species.map(s => [score(s), s]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  }

  /** Photos to tap. Tapping one opens the panel with the bait last used on this trip already chosen. */
  function fishGrid(t) {
    const list = likely(t), pick = id => { const last = t.catches.at(-1); form = {trip: t.id, fish: id, n: 1, cm: "", pics: [], kept: false, bait: last?.bait ?? "", kind: last?.kind || "", ...(t.end ? {} : {at: Date.now()})}; draw(); };
    const other = document.createElement("select");
    other.append(new Option("Outro peixe…", ""), ...[...species].sort((a, b) => a.name.localeCompare(b.name, "pt")).map(s => new Option(s.name, s.id)), new Option("Não está na lista", "outro"));
    other.ariaLabel = "Outro peixe"; other.onchange = () => other.value && pick(other.value);
    return el("div.grid", ...list.slice(0, 6).map(s => { const b = button("", () => pick(s.id), ".tap"); b.append(photo(s.id), el("span", s.name, dangerTag(s, el))); return b; }), other, button("Não sei que peixe é", which, ".alt"));
  }

  /** One catch: new, or an old one being corrected (form.was). Everything typed lives in `form`, so a redraw loses nothing. */
  function catchPanel(t) {
    const f = form, box = el("div.panel"), used = [];
    for (const c of trips.flatMap(x => [...x.catches].reverse())) if (c.bait && !used.some(u => same(u, c))) used.push({bait: c.bait, kind: c.kind});
    const chips = [...used.slice(0, 5), ...BAITS.filter(b => !used.slice(0, 5).some(u => same(u, b)))].slice(0, 6);
    if (f.kind && f.bait && !f.other && !chips.some(c => same(c, f))) chips[chips.length - 1] = {bait: f.bait, kind: f.kind};
    const save = () => {
      const size = Math.round(+f.cm), bait = f.bait.trim(), c = {fish: f.fish, n: f.n, bait, kind: f.kind, kept: f.kept, ...(size > 0 && size <= 250 ? {cm: size, ...(f.est ? {est: true} : {})} : {}), ...(f.pics.length ? {pics: f.pics} : {}), ...(f.at ? {at: f.at} : {})};
      const i = f.was ? t.catches.findIndex(x => JSON.stringify(x) === f.was) : -1;
      i < 0 ? t.catches.push(c) : t.catches.splice(i, 1, c);
      t[f.kind] = true;
      message = i < 0 ? `Guardado: ${f.n} ${fishName(f.fish)}. Nesta pescaria: ${many(caught(t), "peixe", "peixes")}.` : "Peixe corrigido.";
      close(); store();
    };
    /** The phone may close the page while the camera is open: the catch comes back with the page. */
    const hold = () => saved.set("half", f), album = el("div.shots"), trouble = el("p.bad");
    async function take(e) {
      const file = e.target.files[0]; e.target.value = ""; if (!file) return;
      trouble.textContent = "Guardando a foto…";
      try { f.pics.push(await photos.add(file)); trouble.textContent = ""; hold(); }
      catch (x) { console.warn("photo", x); trouble.textContent = x?.name === "QuotaExceededError" ? "Sem espaço no aparelho para mais fotos." : "Não consegui guardar esta foto. Tente outra."; }
      showShots();
    }
    const camera = input({type: "file", accept: "image/*", hidden: true}, take), gallery = input({type: "file", accept: "image/*", hidden: true}, take); camera.setAttribute("capture", "environment");
    const sizeUp = blob => openMeasure({el, sheet, blob, min: species.find(s => s.id === f.fish)?.min?.cm, name: fishName(f.fish), done: s => { Object.assign(f, {cm: s.cm, est: true, more: true}); hold(); paint(); }}).catch(e => { console.warn("measure", e); trouble.textContent = "Não consegui abrir esta foto."; });
    const showShots = () => album.replaceChildren(...f.pics.map(id => shot(id, () => lookAt(id, fishName(f.fish), (blob, shut) => [
      button("Medir o peixe", () => { shut(); sizeUp(blob); }),
      button("Remover a foto", () => { f.pics = f.pics.filter(x => x !== id); hold(); shut(); showShots(); }, ".alt")]))),
      f.pics.length ? button("Medir pela foto", async () => { const blob = await photos.get(f.pics.at(-1)).catch(() => null); if (blob) sizeUp(blob); }) : "",
      ...(f.pics.length < photos.MAX ? [button(f.pics.length ? "Outra foto" : "Tirar foto", () => { hold(); camera.click(); }, ".alt"), button("Da galeria", () => { hold(); gallery.click(); }, ".alt")] : []));
    showShots();
    const paint = () => {
      const chip = (text, on, act) => { const b = button(text, act, ".chip"); b.setAttribute("aria-pressed", on); return b; }, set = x => () => { Object.assign(f, x); paint(); };
      const tip = species.find(s => s.id === f.fish), go = button(f.kind ? "Guardar" : "Escolha a isca", save, ".big"); go.disabled = !f.kind;
      const count = el("b", String(f.n)), step = (label, text, d) => Object.assign(button(text, () => { f.n = Math.min(99, Math.max(1, f.n + d)); count.textContent = f.n; }, ".step"), {ariaLabel: label});
      const pond = places().find(p => placeOf(p).key === t.place?.key)?.type === "pond", small = el("p.bad"), guess = el("p.note"), warn = () => {
        const under = +f.cm < tip?.min?.cm, near = f.est && f.cm * .9 < tip?.min?.cm;
        small.hidden = !(tip?.min && !pond && f.kept && +f.cm > 0 && (under || near));
        small.textContent = small.hidden ? "" : under ? `Menor que o mínimo de ${tip.min.cm} cm: solte.` : `Perto do mínimo de ${tip.min.cm} cm, e a foto erra uns 10%: confira com uma fita métrica antes de levar.`;
        guess.textContent = f.est && +f.cm > 0 ? `Cerca de ${f.cm} cm pela foto. Pode errar uns 10%.` : "";
      };
      const more = el("details.more", el("summary", "Tamanho e destino"), field("Maior, em cm", input({type: "number", min: 1, max: 250, inputMode: "numeric", value: f.cm, oninput: e => { f.cm = e.target.value; f.est = false; warn(); }})), button("Medir na régua", () => measure(tip), ".alt"),
        check("Soltei o peixe", !f.kept, e => { f.kept = !e.target.checked; warn(); }), small);
      warn();
      more.open = !!f.more; more.ontoggle = () => { f.more = more.open; };
      box.replaceChildren(el("div.catch", photo(f.fish), el("div", el("b", fishName(f.fish)), el("small", f.was ? "Corrigir" : "Com qual isca?")), button("Voltar", () => { close(); draw(); }, ".alt")), !f.was && tip && tip.care.kind !== "calmo" ? care(tip) : "",
        el("div.chips", ...chips.map(c => chip(c.bait, !f.other && !!f.kind && same(c, f), set({...c, other: false}))), chip("Outra", !!f.other, set({other: true, bait: "", kind: f.kind || "natural"}))),
        f.other ? el("div", field("Qual isca", input({type: "text", value: f.bait, maxLength: 60, placeholder: "Pode deixar em branco", oninput: e => { f.bait = e.target.value; }})),
          check("É artificial", f.kind === "artificial", e => { f.kind = e.target.checked ? "artificial" : "natural"; })) : "",
        !f.kind && tip?.natural ? el("p.note", `Costuma funcionar: ${tip.natural}`) : "",
        el("div.saverow", el("div.stepper", step("Menos um", "−", -1), count, step("Mais um", "+", 1)), go), album, trouble, guess, camera, gallery, f.pics.length ? "" : el("p.note", "Para medir pela foto, ponha um cartão deitado ao lado do peixe e fotografe bem de cima. Use um cartão sem dados, como o de transporte ou fidelidade."), more);
    };
    paint();
    return box;
  }

  const fixable = (t, c, i) => el("div.catch", c.pics ? shot(c.pics[0], () => lookAll(c)) : photo(c.fish), el("div", el("b", `${c.n} ${fishName(c.fish)}`), el("small", [c.at && clock(c.at), c.cm && `${c.est ? "cerca de " : ""}${c.cm} cm`, c.pics?.length > 1 && `${c.pics.length} fotos`, baitName(c), c.kept ? "levei" : "soltei"].filter(Boolean).join(", "))),
    Object.assign(button("Corrigir", () => { form = {trip: t.id, was: JSON.stringify(c), other: false, more: true, ...c, cm: c.cm || "", pics: [...(c.pics || [])]}; if (!c.bait) form.other = true; draw(); root.querySelector(".panel")?.scrollIntoView({block: "center"}); }, ".alt"), {ariaLabel: `Corrigir ${fishName(c.fish)}`}),
    Object.assign(button("Tirar", () => { t.catches.splice(i, 1); close(); store(); }, ".alt"), {ariaLabel: `Tirar ${fishName(c.fish)}`}));

  const lookAll = c => c.pics.length < 2 ? lookAt(c.pics[0], fishName(c.fish)) : sheet(fishName(c.fish), el("div.shots", ...c.pics.map(id => shot(id, () => lookAt(id, fishName(c.fish))))));

  const keep = () => { keepAll(); changed(); };
  /** The place of a trip, from the list or in your own words. `rename`: a new name for the same point. */
  function whereField(t, rename) {
    const all = places(), names = Object.assign(document.createElement("datalist"), {id: "places"});
    const full = p => `${p.name}${p.town ? `, ${p.town}` : ""}`;
    names.append(...all.map(p => new Option(full(p))));
    const known = all.find(p => placeOf(p).key === t.place?.key);
    const where = input({type: "text", value: known ? full(known) : t.place?.name || "", placeholder: "Escolha ou escreva", maxLength: 80}, e => {
      const v = e.target.value.trim(), p = all.find(x => full(x) === v), pos = here();
      // A place that is not on the list gets this phone's position only during a trip that is happening now.
      t.place = p ? placeOf(p) : v ? {name: v, key: `meu:${v}`, ...(rename && t.place?.lat != null ? {lat: t.place.lat, lng: t.place.lng} : !t.end && pos ? {lat: pos.lat, lng: pos.lng} : {})} : null;
      t.wx = null; keep();
    });
    where.setAttribute("list", "places");
    return [field(rename ? "Nome do lugar" : "Lugar", where), names];
  }

  const notesField = (t, label, placeholder) => field(label, Object.assign(el("textarea"), {rows: 3, maxLength: 2000, value: t.notes, placeholder, oninput: e => { t.notes = e.target.value; keepAll(); }, onchange: changed}));
  const rateFields = (t, after) => [picker(el, t.stars || 0, n => { if (n) t.stars = n; else delete t.stars; keep(); after?.(n); }),
    notesField(t, "Observações", "Acesso, sombra, estacionamento, movimento, o que funcionou…")];

  /** Asked once, when a trip ends. A place of your own can get a better name and the exact point. */
  function rateCard(t) {
    const own = !t.place || t.place.key.startsWith("meu:"), label = n => n ? "Pronto" : "Agora não", out = button(label(t.stars), () => { rating = null; draw(); weatherForAll(); });
    const say = el("p.note", !own ? "" : !t.place ? "Dê um nome para guardar este lugar." : t.place.lat != null ? "Com estrelas, este lugar entra na sua lista e no mapa." : "Sem posição, este lugar aparece só no diário.");
    const here = own && gps && Date.now() - t.end < 36e5 && button("Marcar onde estou agora", async () => {
      say.textContent = "Procurando você…";
      try { const p = await gps(); t.place = {name: "Meu lugar", key: "meu:Meu lugar", ...t.place, lat: p.lat, lng: p.lng}; t.wx = null; keep(); draw(); weatherForAll(); } catch { say.textContent = "Não consegui achar você. O lugar fica com o ponto de antes."; }
    }, ".alt");
    return el("section.card", el("h2", t.place && !own ? `Como foi em ${t.place.name}?` : "Como foi este lugar?"), ...(own ? whereField(t, true) : []), ...rateFields(t, n => { out.textContent = label(n); }), say,
      el("div.actions", out, here));
  }

  function spotList() {
    const all = [...ratings(done()).values()];
    return all.length ? [el("h3", "Seus lugares"), ...all.map(r => el("details.place", el("summary", el("b", r.place.name), el("span.sub", `Última: ${day(r.visits[0].start)}`), el("span.tags", badge(el, num, r) || el("span", "Sem nota"))),
      reviews(el, day, r, 20), r.place.lat == null ? el("p.note", "Este lugar não tem posição no mapa.") : el("div.actions", button("Ver em Lugares", () => show(r.place)))))] : [];
  }

  function editor(t) {
    const time = key => input({type: "datetime-local", value: localTime(t[key])}, e => { const v = +new Date(e.target.value); if (v) { t[key] = v; t.wx = null; keep(); } });
    const past = t.end && !t.draft, facts = [...whereField(t), field("Começo", time("start")), t.end && field("Fim", time("end")), !past && notesField(t, "Observações", "Profundidade, cor da água, o que funcionou…")].filter(Boolean);
    const more = el("details.more", el("summary", past ? "Lugar e horário" : "Lugar, horário e observações"), ...facts);
    more.open = details; more.ontoggle = () => { details = more.open; };
    const fish = form?.trip === t.id ? catchPanel(t) : el("div", el("p", el("b", t.end ? "Que peixes você pegou?" : "Pegou? Toque no peixe.")), fishGrid(t));
    return [...(t.draft ? facts : []), fish,
      ...t.catches.map((c, i) => fixable(t, c, i)).reverse(),
      el("p.note", "Marque toda isca que você tentou, mesmo sem pegar nada:"),
      el("div.two", check("Isca natural", t.natural, e => { t.natural = e.target.checked; keep(); }), check("Isca artificial", t.artificial, e => { t.artificial = e.target.checked; keep(); })),
      ...(past ? [el("p", el("b", "Nota do lugar")), ...rateFields(t)] : []), t.draft ? "" : more];
  }

  const remove = t => button("Apagar", e => {
    const b = e.currentTarget;
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Toque de novo para apagar"; setTimeout(() => { delete b.dataset.sure; b.textContent = "Apagar"; }, 4000); return; }
    gone[t.id] = Math.max(Date.now(), (t.rev || 0) + 1); trips = trips.filter(x => x !== t); open = null; close(); store();
  }, ".alt");
  function finish(t) {
    const end = t.end || Date.now();
    if (end <= t.start || end > Date.now() + 6e4) { message = end <= t.start ? "O fim precisa ser depois do começo." : "O fim não pode estar no futuro."; return draw(); }
    if (end - t.start > 48 * 36e5) { message = "Mais de 48 horas em uma pescaria? Corrija o começo ou o fim."; if (!t.end) { t.end = end; t.draft = true; keepAll(); } return draw(); }
    if (!t.end || t.draft) rating = t.id;
    t.end = end; delete t.draft; close(); open = null; message = "Pescaria guardada."; trips.sort((a, b) => b.start - a.start); store(); weatherForAll();
  }

  function learned() {
    const list = done(), found = patterns(list), fish = list.reduce((n, t) => n + caught(t), 0), time = list.reduce((n, t) => n + hours(t), 0);
    const out = [el("h2", "O que aprendi com você")];
    if (list.length) out.push(el("p", `${many(list.length, "pescaria", "pescarias")}, ${num(time, time < 10 ? 1 : 0)} h na água, ${many(fish, "peixe", "peixes")}. Média de ${num(fish / time, fish / time < .1 ? 2 : 1)} por hora.`));
    if (list.length < FIRST) out.push(el("p", `Começo a comparar com ${FIRST} pescarias: ${list.length ? `faltam ${FIRST - list.length}` : "anote a primeira"}. Anote também os dias sem peixe, eles ensinam tanto quanto os bons.`));
    else if (!found.length) out.push(el("p", `Nada claro ainda em lugar, horário, isca, pressão, vento ou lua. Preciso de pelo menos ${EACH} pescarias de cada jeito para comparar.`));
    for (const x of found) out.push(el("div.row", el("span", `${x.factor}: ${x.firm ? "padrão que se repete" : "só uma pista, pode ser acaso"}`), `${x.label}: ${num((x.ratio - 1) * 100)}% mais peixe que o seu normal`
      + `${x.factor === "Lugar" ? "" : " no mesmo lugar"}, em ${x.trips} pescarias`));
    return el("section.card", ...out);
  }

  function backup() {
    const ios = !cloud && /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone, since = done().length - (saved.get("copied") || 0);
    const say = el("p.note", ios ? "No iPhone, adicione o app à Tela de Início: o Safari pode apagar os dados de um site depois de 7 dias sem uso. " : "",
      kept === "account" ? "Diário salvo na sua conta Claude, só você vê. " : kept === "late" ? "Ainda sem contato com a sua conta: por enquanto o diário está só neste aparelho. " : "O diário fica só neste aparelho. ",
      "As fotos ficam só neste aparelho, sem a localização. A cópia leva as fotos e os lugares onde você pescou.");
    const file = input({type: "file", accept: ".json,application/json", hidden: true}, async e => {
      try {
        const data = JSON.parse(await e.target.files[0].text()), r = merge(trips, data);
        trips = r.trips;
        const back = await photos.unpack(data.photos, inUse()).catch(() => 0);
        for (const [k, v] of Object.entries(data.notes || {})) if (k.startsWith("nota:") && typeof v === "string" && !saved.get(k)) saved.set(k, v);
        message = `${many(r.added, "pescaria recuperada", "pescarias recuperadas")}${back ? ` e ${many(back, "foto", "fotos")}` : ""}.`; store();
      } catch { message = "Este arquivo não é uma cópia do Beliscou."; draw(); }
    });
    return el("section.card", el("h2", "Cópia de segurança"), since >= 3 && kept !== "account" && el("p.old", `${since} pescarias ainda sem cópia.`), say, el("div.actions", button("Salvar cópia", async () => {
      const notes = Object.fromEntries(saved.keys("nota:").map(k => [k, saved.get(k)])), name = `beliscou-${new Date().toISOString().slice(0, 10)}.json`;
      try {
        const f = ready || new File([JSON.stringify({app: "pesca-rs", trips: done(), notes, photos: await photos.pack(done().flatMap(t => t.catches).flatMap(c => c.pics || []))})], name, {type: "application/json"});
        ready = null;
        if (saveFile) await saveFile(name, f);
        else if (navigator.canShare?.({files: [f]})) await navigator.share({files: [f]}).catch(e => { if (e.name !== "NotAllowedError") throw e; ready = f; });   // gathering the photos took longer than a tap lasts
        else { const a = Object.assign(document.createElement("a"), {href: URL.createObjectURL(f), download: name}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); }
        if (ready) message = "Cópia pronta. Toque de novo em Salvar cópia."; else saved.set("copied", done().length);
        draw();
      } catch (e) { if (e.name !== "AbortError" && e.code !== "declined") { message = "Não consegui salvar a cópia."; draw(); } }
    }, since >= 3 ? "" : ".alt"), button("Recuperar cópia", () => file.click(), ".alt"), file));
  }

  function draw() {
    stale = false;
    const now = live(), draft = trips.find(t => t.draft), out = [];
    if (message) { out.push(Object.assign(el("p.banner.check", message), {role: "status"})); message = ""; }
    const rated = trips.find(t => t.id === rating && t.end && !t.draft);
    if (rated) out.push(rateCard(rated));
    if (now) out.push(el("section.card", el("h2", now.place?.name ? `Pescando em ${now.place.name}` : "Pescando agora"), el("p.timer", span(Date.now() - now.start), el("small", ` desde ${clock(now.start)}`)), ...editor(now),
      el("div.actions", button("Terminar pescaria", () => finish(now)), remove(now))));
    else if (draft) out.push(el("section.card", el("h2", "Pescaria passada"), ...editor(draft), el("div.actions", button("Guardar pescaria", () => finish(draft)), remove(draft))));
    else out.push(el("section.card", el("h2", "Diário"), el("p", "Comece quando chegar e termine quando for embora. O tempo e a lua entram sozinhos."),
      el("div.actions", button("Começar agora", () => begin()), button("Anotar uma passada", () => {
        const end = Math.floor(Date.now() / 36e5) * 36e5; trips.unshift({...newTrip(null, end - 3 * 36e5, end), draft: true}); store();
      }, ".alt"))));
    out.push(learned(), ...spotList());
    const list = done();
    if (list.length) out.push(el("h3", "Suas pescarias"));
    for (const t of list) {
      const d = el("details.place", el("summary", el("b", t.place?.name || "Sem lugar"), el("span.sub", `${day(t.start)}, ${span(t.end - t.start)}`), el("span.tags", t.stars && el("span.stars", `★ ${t.stars}`), caught(t) ? el("span.good", many(caught(t), "peixe", "peixes")) : el("span", "Sem peixe"))));
      const body = () => [t.wx ? el("p", `${num(t.wx.temp)}°C, vento ${num(t.wx.wind)} km/h, ${num(t.wx.rain, 1)} mm de chuva, ${num(t.wx.hpa)} hPa (${t.wx.change >= 0 ? "+" : "−"}${num(Math.abs(t.wx.change), 1)} em um dia).`)
        : el("p.note", t.place?.lat == null ? "Sem tempo: este lugar não tem posição no mapa." : forecast ? "Sem previsão guardada para esta data." : "O tempo entra quando houver conexão."), ...editor(t), el("div.actions", button("Pronto", () => finish(t)), remove(t))];
      if (open === t.id) { d.open = true; d.append(...body()); }
      d.ontoggle = () => { if (d.open && open !== t.id) { open = t.id; close(); draw(); } else if (!d.open && open === t.id) { open = null; close(); } };
      out.push(d);
    }
    if (list.length || saved.get("copied")) out.push(backup()); else out.push(el("section.card", el("p.note", "Trocou de aparelho? "), ...backup().querySelectorAll(".actions")));
    root.replaceChildren(...out);
  }

  setInterval(() => { const t = live(), box = root.querySelector(".timer"); if (t && box) box.firstChild.data = span(Date.now() - t.start); }, 3e4);
  addEventListener("online", weatherForAll);
  navigator.storage?.persist?.().catch(() => {});
  draw(); weatherForAll();
  cloud?.({changed: receive, status: s => { if (s === kept) return; kept = s; if (!live() && !form && !open && !root.contains(document.activeElement)) draw(); }}).then(a => { account = a; send(); }).catch(() => { kept = "local"; });
  if (cloud) addEventListener("online", send);
  const page = {draw, begin, live: () => !!live(), place: key => mine(done(), {place: key}), spots: () => ratings(done()), hour: () => patterns(done()).find(x => x.factor === "Horário"), fish: id => mine(done(), {fish: id}), noted: () => keepAll(),
    // A catch not saved yet, for the page to put back after a reload.
    halfway: () => form,
    resume(d) {
      if (!d?.fish || !trips.some(t => t.id === d.trip)) return;
      form = {...d, pics: d.pics || []}; if (live()?.id !== d.trip) open = d.trip;
      draw();
    }};
  page.resume(saved.get("half", 30 * 6e4));
  if (trips.length) photos.tidy(inUse()).catch(e => console.warn("photos", e));
  return page;
}
