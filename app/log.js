// The trip log. Everything stays on the phone; only a rounded position goes out, to fetch the weather of the trip.
import {caught, EACH, FIRST, hours, merge, mine, patterns} from "./learn.js";

export function openLog({root, el, saved, species, getJSON, about, num, places, here, changed}) {
  let trips = saved.get("trips") || [], open = null, form = null, message = "";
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

  function store() {
    if (!saved.set("trips", trips)) message = "Não consegui salvar neste aparelho. Salve uma cópia agora.";
    changed();
    draw();
  }

  /** Weather over the trip, and the pressure against the same hour the day before. Tried again each time the app opens. */
  async function weather(t) {
    if (t.wx || !t.end || t.draft || t.place?.lat == null || t.end > Date.now()) return;
    const mid = (t.start + t.end) / 2, a = about(t.place), iso = ms => new Intl.DateTimeFormat("en-CA", {timeZone: "America/Sao_Paulo"}).format(ms);
    const q = new URLSearchParams({latitude: a.lat, longitude: a.lng, start_date: iso(mid - 864e5), end_date: iso(t.end), timeformat: "unixtime", timezone: "America/Sao_Paulo",
      hourly: "temperature_2m,precipitation,wind_speed_10m,pressure_msl"});
    const h = (await getJSON((Date.now() - mid > 85 * 864e5 ? "https://archive-api.open-meteo.com/v1/archive?" : "https://api.open-meteo.com/v1/forecast?") + q)).hourly;
    const at = ms => h.time.findIndex(x => x * 1000 <= ms && ms < (x + 3600) * 1000), from = at(t.start), to = at(t.end), i = at(mid), before = at(mid - 864e5);
    const mean = k => { const v = h[k].slice(from, to + 1).filter(x => x != null); return v.reduce((x, y) => x + y, 0) / v.length; };
    if ([from, to, i, before].includes(-1) || h.pressure_msl[i] == null || h.pressure_msl[before] == null) return;
    const wx = {temp: mean("temperature_2m"), wind: mean("wind_speed_10m"), hpa: h.pressure_msl[i], change: h.pressure_msl[i] - h.pressure_msl[before],
      rain: h.precipitation.slice(from, to + 1).reduce((x, y) => x + (y || 0), 0)};
    if (Object.values(wx).every(isFinite)) { t.wx = wx; return true; }
  }
  async function weatherForAll() {
    let any = false;
    for (const t of done().filter(t => !t.wx).slice(0, 5)) any = await weather(t).catch(() => false) || any;
    // Do not redraw over someone typing: the weather shows the next time the log is drawn.
    if (any) { saved.set("trips", trips); if (!form && !open) draw(); }
  }

  const placeOf = p => ({name: p.name, key: `${p.type}:${p.name}:${p.town || ""}`, lat: p.lat, lng: p.lng});
  const newTrip = (place, start, end) => ({id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, place, start, end, natural: false, artificial: false, catches: [], notes: "", wx: null});

  function begin(p) {
    const pos = here(), spot = p ? placeOf(p) : pos && {name: pos.name, key: `meu:${pos.name}`, lat: pos.lat, lng: pos.lng};
    if (!live()) { trips.unshift(newTrip(spot || null, Date.now(), null)); form = null; message = ""; store(); } else draw();
  }

  function catchForm(t) {
    const known = places().find(p => placeOf(p).key === t.place?.key), first = species.filter(s => known?.fish?.includes(s.id)), rest = species.filter(s => !first.includes(s));
    const fish = document.createElement("select"), last = t.catches.at(-1), group = (label, list) => { const g = Object.assign(document.createElement("optgroup"), {label}); g.append(...list.map(s => new Option(s.name, s.id))); return g; };
    if (first.length) fish.append(group("Criados aqui", first));
    fish.append(group(first.length ? "Todos" : "Peixes", rest), new Option("Outro peixe", "outro"));
    if (last) fish.value = last.fish;
    const n = input({type: "number", min: 1, max: 99, value: 1, inputMode: "numeric"}), cm = input({type: "number", min: 1, max: 250, inputMode: "numeric", placeholder: "cm"});
    const bait = input({type: "text", value: last?.bait || "", placeholder: "Minhoca, massa, spinner…", maxLength: 60}), kept = check("Soltei o peixe", !(last?.kept)), art = check("Isca artificial", last ? last.kind === "artificial" : t.artificial && !t.natural);
    bait.setAttribute("list", "baits");
    const hint = el("p.note"), tell = () => { const s = species.find(x => x.id === fish.value); hint.textContent = s?.natural ? `Costuma funcionar: ${s.natural}` : ""; };
    fish.onchange = tell; tell();
    const used = [...new Set(trips.flatMap(x => x.catches.map(c => c.bait)).filter(Boolean))], list = Object.assign(document.createElement("datalist"), {id: "baits"});
    list.append(...used.map(b => new Option(b)));
    return el("div.form", field("Peixe", fish), el("div.two", field("Quantos", n), field("Maior, em cm", cm)), field("Isca", bait), list, hint, art, kept,
      el("div.actions", button("Guardar peixe", () => {
        const artificial = art.firstChild.checked, size = Math.round(+cm.value);
        t.catches.push({fish: fish.value, n: Math.min(99, Math.max(1, Math.round(+n.value) || 1)), bait: bait.value.trim(), kind: artificial ? "artificial" : "natural", kept: !kept.firstChild.checked,
          ...(size > 0 && size <= 250 ? {cm: size} : {}), ...(t.end ? {} : {at: Date.now()})});
        t[artificial ? "artificial" : "natural"] = true;
        form = null; store();
      }), button("Cancelar", () => { form = null; draw(); }, ".alt")));
  }

  function editor(t) {
    const keep = () => { saved.set("trips", trips); changed(); }, all = places(), names = Object.assign(document.createElement("datalist"), {id: "places"});
    const full = p => `${p.name}${p.town ? `, ${p.town}` : ""}`;
    names.append(...all.map(p => new Option(full(p))));
    const known = all.find(p => placeOf(p).key === t.place?.key);
    const where = input({type: "text", value: known ? full(known) : t.place?.name || "", placeholder: "Escolha ou escreva", maxLength: 80}, e => {
      const v = e.target.value.trim(), p = all.find(x => full(x) === v), pos = here();
      // A place that is not on the list gets this phone's position only during a trip that is happening now.
      t.place = p ? placeOf(p) : v ? {name: v, key: `meu:${v}`, ...(!t.end && pos ? {lat: pos.lat, lng: pos.lng} : {})} : null;
      t.wx = null; keep();
    });
    where.setAttribute("list", "places");
    const time = key => input({type: "datetime-local", value: localTime(t[key])}, e => { const v = +new Date(e.target.value); if (v) { t[key] = v; t.wx = null; keep(); } });
    const notes = Object.assign(el("textarea"), {rows: 2, value: t.notes, placeholder: "Profundidade, cor da água, o que funcionou…", oninput: e => { t.notes = e.target.value; saved.set("trips", trips); }});
    return [field("Lugar", where), names, el("div.two", field("Começo", time("start")), t.end && field("Fim", time("end"))),
      ...t.catches.map((c, i) => el("div.catch", Object.assign(document.createElement("img"), {src: `fish/${c.fish}.jpg`, alt: "", onerror: e => e.target.remove()}),
        el("div", el("b", `${c.n} ${fishName(c.fish)}`), el("small", [c.at && clock(c.at), c.cm && `${c.cm} cm`, c.bait || (c.kind === "artificial" ? "artificial" : "natural"), c.kept ? "levei" : "soltei"].filter(Boolean).join(", "))),
        Object.assign(button("Tirar", () => { t.catches.splice(i, 1); store(); }, ".alt"), {ariaLabel: `Tirar ${fishName(c.fish)}`}))),
      form === t.id ? catchForm(t) : button("Peguei um peixe", () => { form = t.id; draw(); }, ".big"),
      el("p.note", "Marque toda isca que você tentou, mesmo sem pegar nada:"),
      el("div.two", check("Isca natural", t.natural, e => { t.natural = e.target.checked; keep(); }), check("Isca artificial", t.artificial, e => { t.artificial = e.target.checked; keep(); })),
      field("Anotações", notes)];
  }

  const remove = t => button("Apagar", () => { if (confirm("Apagar esta pescaria?")) { trips = trips.filter(x => x !== t); open = null; store(); } }, ".alt");
  function finish(t) {
    const end = t.end || Date.now();
    if (end <= t.start || end > Date.now() + 6e4) { message = end <= t.start ? "O fim precisa ser depois do começo." : "O fim não pode estar no futuro."; return draw(); }
    if (end - t.start > 48 * 36e5) { message = "Mais de 48 horas em uma pescaria? Corrija o começo ou o fim."; if (!t.end) { t.end = end; t.draft = true; saved.set("trips", trips); } return draw(); }
    t.end = end; delete t.draft; form = null; open = null; message = "Pescaria guardada."; trips.sort((a, b) => b.start - a.start); store(); weatherForAll();
  }

  function learned() {
    const list = done(), found = patterns(list), fish = list.reduce((n, t) => n + caught(t), 0), time = list.reduce((n, t) => n + hours(t), 0);
    const out = [el("h2", "O que aprendi com você")];
    if (list.length) out.push(el("p", `${many(list.length, "pescaria", "pescarias")}, ${num(time, time < 10 ? 1 : 0)} h na água, ${many(fish, "peixe", "peixes")}. Média de ${num(fish / time, 1)} por hora.`));
    if (list.length < FIRST) out.push(el("p", `Começo a comparar com ${FIRST} pescarias: ${list.length ? `faltam ${FIRST - list.length}` : "anote a primeira"}. Anote também os dias sem peixe, eles ensinam tanto quanto os bons.`));
    else if (!found.length) out.push(el("p", `Nada claro ainda em lugar, horário, isca, pressão, vento ou lua. Preciso de pelo menos ${EACH} pescarias de cada jeito para comparar.`));
    for (const x of found) out.push(el("div.row", el("span", `${x.factor}: ${x.firm ? "padrão que se repete" : "só uma pista, pode ser acaso"}`), `${x.label}: ${num((x.ratio - 1) * 100)}% mais peixe que o seu normal`
      + `${x.factor === "Lugar" ? "" : " no mesmo lugar"}, em ${x.trips} pescarias`));
    return el("section.card", ...out);
  }

  function backup() {
    const ios = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone, since = done().length - (saved.get("copied") || 0);
    const say = el("p.note", ios ? "No iPhone, adicione o app à Tela de Início: o Safari pode apagar os dados de um site depois de 7 dias sem uso. " : "",
      "O diário fica só neste aparelho. A cópia inclui os lugares onde você pescou.");
    const file = input({type: "file", accept: ".json,application/json", hidden: true}, async e => {
      try {
        const data = JSON.parse(await e.target.files[0].text()), r = merge(trips, data);
        trips = r.trips;
        for (const [k, v] of Object.entries(data.notes || {})) if (k.startsWith("nota:") && typeof v === "string" && !saved.get(k)) saved.set(k, v);
        message = `${many(r.added, "pescaria recuperada", "pescarias recuperadas")}.`; store();
      } catch { message = "Este arquivo não é uma cópia do Pesca RS."; draw(); }
    });
    return el("section.card", el("h2", "Cópia de segurança"), since >= 3 && el("p.old", `${since} pescarias ainda sem cópia.`), say, el("div.actions", button("Salvar cópia", async () => {
      const notes = Object.fromEntries(saved.keys("nota:").map(k => [k, saved.get(k)])), name = `pesca-rs-${new Date().toISOString().slice(0, 10)}.json`;
      const f = new File([JSON.stringify({app: "pesca-rs", trips: done(), notes})], name, {type: "application/json"});
      try {
        if (navigator.canShare?.({files: [f]})) await navigator.share({files: [f]});
        else { const a = Object.assign(document.createElement("a"), {href: URL.createObjectURL(f), download: name}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); }
        saved.set("copied", done().length); draw();
      } catch (e) { if (e.name !== "AbortError") { message = "Não consegui salvar a cópia."; draw(); } }
    }, since >= 3 ? "" : ".alt"), button("Recuperar cópia", () => file.click(), ".alt"), file));
  }

  function draw() {
    const now = live(), draft = trips.find(t => t.draft), out = [];
    if (message) { out.push(Object.assign(el("p.banner.check", message), {role: "status"})); message = ""; }
    if (now) out.push(el("section.card", el("h2", "Pescando agora"), el("p.timer", span(Date.now() - now.start), el("small", ` desde ${clock(now.start)}`)), ...editor(now),
      el("div.actions", button("Terminar pescaria", () => finish(now)), remove(now))));
    else if (draft) out.push(el("section.card", el("h2", "Pescaria passada"), ...editor(draft), el("div.actions", button("Guardar pescaria", () => finish(draft)), remove(draft))));
    else out.push(el("section.card", el("h2", "Diário"), el("p", "Comece quando chegar e termine quando for embora. O tempo e a lua entram sozinhos."),
      el("div.actions", button("Começar agora", () => begin()), button("Anotar uma passada", () => {
        const end = Math.floor(Date.now() / 36e5) * 36e5; trips.unshift({...newTrip(null, end - 3 * 36e5, end), draft: true}); store();
      }, ".alt"))));
    out.push(learned());
    const list = done();
    if (list.length) out.push(el("h3", "Suas pescarias"));
    for (const t of list) {
      const d = el("details.place", el("summary", el("b", t.place?.name || "Sem lugar"), el("span.sub", `${day(t.start)}, ${span(t.end - t.start)}`), el("span.tags", caught(t) ? el("span.good", many(caught(t), "peixe", "peixes")) : el("span", "Sem peixe"))));
      const body = () => [t.wx ? el("p", `${num(t.wx.temp)}°C, vento ${num(t.wx.wind)} km/h, ${num(t.wx.rain, 1)} mm de chuva, ${num(t.wx.hpa)} hPa (${t.wx.change >= 0 ? "+" : "−"}${num(Math.abs(t.wx.change), 1)} em um dia).`)
        : el("p.note", t.place?.lat == null ? "Sem tempo: este lugar não tem posição no mapa." : "O tempo entra quando houver conexão."), ...editor(t), el("div.actions", button("Pronto", () => finish(t)), remove(t))];
      if (open === t.id) { d.open = true; d.append(...body()); }
      d.ontoggle = () => { if (d.open && open !== t.id) { open = t.id; form = null; draw(); } else if (!d.open && open === t.id) { open = null; form = null; } };
      out.push(d);
    }
    if (list.length || saved.get("copied")) out.push(backup()); else out.push(el("section.card", el("p.note", "Trocou de aparelho? "), ...backup().querySelectorAll(".actions")));
    root.replaceChildren(...out);
  }

  setInterval(() => { const t = live(), box = root.querySelector(".timer"); if (t && box) box.firstChild.data = span(Date.now() - t.start); }, 3e4);
  addEventListener("online", weatherForAll);
  navigator.storage?.persist?.().catch(() => {});
  draw(); weatherForAll();
  return {draw, begin, live: () => !!live(), place: key => mine(done(), {place: key}), fish: id => mine(done(), {fish: id})};
}
