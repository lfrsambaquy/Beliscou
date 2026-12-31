// "Melhores horas": three days hour by hour for the chosen place, water and fish, with the reasons. The choosing is in hours.js.
import {habit, moonTable, plan, stretches} from "./hours.js";

const KINDS = {pp: "Pesque e pague", rio: "Rio e lagoa", mar: "Mar"}, NEAR = 36e5;
const GENERAL = {noite: "Mais ativo no escuro, ao anoitecer e ao amanhecer.", dia: "Costuma comer de dia.", lusco: "Costuma comer mais ao amanhecer e ao anoitecer.",
  manha: "Costuma comer mais de manhã.", calor: "Costuma comer mais com calor. Em dia frio, vá nas horas mais quentes."};
const DOUBT = ["um estudo com truta", "https://link.springer.com/article/10.1007/s42452-023-05379-8"];

/** The card. Give it the place, the forecast and the water as each arrives; it draws what it has. */
export function openHours(root, {el, link, species, banned, inSeason, month, saved, num, hhmm, dayName, closed, toRules, yours}) {
  const s = {kind: saved.get("hours:kind") || "pp", fish: saved.get("hours:fish") || "", daylight: saved.get("hours:daylight") ?? true, p: null, coast: false, w: null, water: null, wait: 0};
  const keep = (k, v) => { s[k] = v; saved.set("hours:" + k, v); draw(); };
  const byId = id => species.find(x => x.id === id), fits = (f, kind) => f.where.includes(kind) && (kind === "pp" || !banned(f.id));
  const hour = t => `${+hhmm(t).slice(0, 2)}h`, span = (a, b) => `${hour(a)} às ${hour(b) === "0h" ? "24h" : hour(b)}`;

  function why(day, f) {
    const c = day.best.cells, out = [], some = k => c.filter(k).length * 2 >= c.length;
    if (day.cool) out.push("horas mais quentes do dia");
    else if (some(x => x.low)) out.push(c.find(x => x.low).edge);
    else out.push(some(x => x.night) ? "de noite" : "de dia");
    const wind = c[0].wind == null ? null : c.reduce((n, x) => n + x.wind, 0) / c.length, rain = c.reduce((n, x) => n + (x.rain || 0), 0);
    if (wind != null) out.push(wind < 12 ? "vento fraco" : `vento de ${Math.round(wind)} km/h`);
    if (rain > .5) out.push(`chuva de ${num(rain, 1)} mm`);
    const up = c.filter(x => x.moving > 0).length, down = c.filter(x => x.moving < 0).length;
    if (up + down) out.push(up >= down ? "maré enchendo" : "maré vazando");
    return out.join(", ") + ".";
  }

  function dayRow(day, n, f) {
    const others = stretches(day.cells.map(c => c.level === "best" ? {...c, level: "off"} : c)).slice(0, 3);
    const bad = day.cells.filter(c => c.bad && !c.past), name = ["Hoje", "Amanhã"][n] || dayName(day.start), now = Date.now();
    const waterStops = !day.best && day.flow?.fast && !f?.hour?.muddy;
    const say = day.best ? el("b", span(day.best.from, day.best.to)) : el("b", waterStops ? "Melhor esperar o rio baixar" : bad.length ? "Sem hora boa com esse tempo" : n ? "Sem hora boa" : "Já passou por hoje");
    return el("div.day", el("div.dayhead", el("span", name), say),
      Object.assign(el("div.hours", ...day.cells.map(c => el(`i.${c.level}${c.past ? ".past" : ""}${now >= c.t && now < c.t + NEAR ? ".now" : ""}`))), {ariaHidden: "true"}),
      el("div.ticks", ...["0h", "6h", "12h", "18h", "24h"].map(x => el("span", x))),
      el("p", day.best && `${why(day, f)[0].toUpperCase()}${why(day, f).slice(1)}`, others.length > 0 && !waterStops && ` ${day.best ? "Também" : "Horas possíveis"}: ${others.map(x => span(x.from, x.to)).join(", ")}.`,
        day.tides.length > 0 && ` Maré: ${day.tides.map(x => `${x.high ? "alta" : "baixa"} ${hhmm(x.t * 1000)}`).join(", ")}.`),
      bad.length > 0 && el("p.bad", `Evite: ${stretches(bad.map(c => ({...c, level: "good"}))).map(x => span(x.from, x.to)).join(", ")}, com chuva forte, rajadas ou trovoada. Com raios, saia da água.`));
  }

  function draw() {
    if (!s.p) return;
    const kinds = ["pp", "rio", ...(s.coast ? ["mar"] : [])], kind = kinds.includes(s.kind) ? s.kind : "rio", list = species.filter(f => fits(f, kind));
    list.sort((a, b) => inSeason(b.months, month()) - inSeason(a.months, month()) || a.name.localeCompare(b.name, "pt"));
    const f = list.find(x => x.id === s.fish), best = habit(f), days = plan({fish: f, kind, p: s.p, now: Date.now(), w: s.w, water: s.water, daylight: s.daylight}), flow = days[0].flow;
    const pick = Object.assign(el("select", new Option("Qualquer peixe", ""), ...list.map(x => new Option(x.name + (inSeason(x.months, month()) ? "" : " (fora da época)"), x.id))), {value: f?.id || "", id: "hourfish", onchange: e => keep("fish", e.target.value)});
    const light = Object.assign(el("input"), {type: "checkbox", checked: s.daylight, onchange: e => keep("daylight", e.target.checked)}), check = el("label.check", light, "Só com luz do dia");
    const label = el("label", "Peixe"); label.htmlFor = "hourfish";
    const here = days[0].cells.find(c => Date.now() >= c.t && Date.now() < c.t + NEAR), mine = yours(), table = moonTable(Date.now(), s.p);
    root.replaceChildren(...[
      el("div.kinds", ...kinds.map(k => { const b = Object.assign(el("button.chip", KINDS[k]), {onclick: () => keep("kind", k)}); b.setAttribute("aria-pressed", k === kind); return b; })),
      label, pick,
      el("p", f ? f.hour?.say || GENERAL[best] : "Em geral, os peixes comem mais ao amanhecer e ao anoitecer. Escolha um peixe para ver as horas dele."),
      best === "noite" && s.daylight && el("p.note", "Este peixe é mais da noite. Desmarque “Só com luz do dia” para ver essas horas."),
      check,
      kind === "rio" && closed() && el("p.defeso", "É tempo de piracema: a pesca nos rios tem limites. ", Object.assign(el("button.pick", "Ver as regras"), {onclick: toRules})),
      here && (here.level === "best" || here.level === "good") && el("p.yours", here.level === "best" ? "Agora é a melhor hora do dia." : "Agora é uma boa hora."),
      ...days.map((d, n) => dayRow(d, n, f)),
      el("p.key", el("span", el("i.best"), "Melhor"), el("span", el("i.good"), "Boa"), el("span", el("i.off"), "Fraca"), el("span", el("i.bad"), "Evite")),
      flow && el("p", `Maior rio perto (cerca de ${num(flow.now, flow.now < 10 ? 1 : 0)} m³/s), ${flow.name}: ${flow.name === "estável" ? "quase a mesma água de" : flow.change >= 2 ? `${num(flow.change + 1)} vezes a água de` : `${flow.change > 0 ? "mais" : "menos"} ${num(Math.abs(flow.change) * 100)}% de água que`} 3 dias atrás. `,
        flow.fast ? `${f?.hour?.muddy ? "Pescadores gostam da água turva para este peixe, mas tome cuidado" : "Em dois de três rios dos Estados Unidos, guias pegaram menos bass com muita água. Tome cuidado"} com a margem e a correnteza.` : ""),
      kind === "rio" && !s.wait && !flow && el("p.note", "Sem dados de nível do rio para este ponto."),
      mine && el("p.yours", `No seu diário, ${mine.label.toLowerCase()} rende mais${mine.firm ? "" : ", mas ainda pode ser sorte"}.`),
      s.wait > 0 ? el("p.note", "Carregando tempo e água…") : !s.w && el("p.note", "Sem previsão do tempo agora: as horas usam só a luz do dia."),
      el("details.how", el("summary", "Como escolhemos as horas"),
        el("p", "Primeiro, as horas em que o peixe costuma estar ativo. Entre elas, as de pouca luz, com menos vento e chuva e, no mar, com a maré em movimento. Menos vento e chuva é para pescar melhor e com segurança, não porque o peixe coma mais. A maré é costume de pescador: não achamos estudo que confirme aqui."),
        el("p", "Não é garantia de peixe. O nível do rio vem de um modelo, um valor por dia, e uma barragem muda tudo em poucas horas."),
        el("p.note", f ? f.hour?.src?.length ? "Fonte do horário: " : "Horário do peixe: orientação geral, sem estudo local." : "Sem peixe escolhido, é orientação geral.", ...(f?.hour?.src || []).flatMap((x, i) => [i ? ", " : "", link(...x)]))),
      el("details.how", el("summary", "Tabela lunar de hoje"),
        el("p", ...[["Períodos maiores: ", true], ["Períodos menores: ", false]].flatMap(([t, major], i) => [i ? el("br") : "", t, table.filter(x => x.major === major).map(x => `${hhmm(x.from)} às ${hhmm(x.to)}`).join(", ") || "nenhum"])),
        el("p.note", "É a tabela solunar que outros aplicativos usam. Não entra na nossa escolha: ", link(...DOUBT), " testou sete delas em 361 pescarias de um pescador nos Estados Unidos e não achou ligação com a pesca. Lá era outro peixe: anote suas pescarias e compare."))
    ].filter(Boolean));
  }

  return {
    /** A new place: the last forecast and water no longer count. */
    place(p, coast) { Object.assign(s, {p, coast, w: null, water: null, wait: 2}); draw(); },
    weather(w) { s.w = w; s.wait--; draw(); },
    water(h) { s.water = h; s.wait--; draw(); },
    /** Opens on one fish, in a water where it lives. */
    fish(id) { const f = byId(id), kinds = ["pp", "rio", "mar"].filter(k => fits(f, k) && (k !== "mar" || s.coast)); if (!kinds.includes(s.kind) && kinds[0]) keep("kind", kinds[0]); keep("fish", id); },
    draw
  };
}
