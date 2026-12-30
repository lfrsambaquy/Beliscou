// "Que peixe é este?" in three questions: body, tail, marks. Works offline. It suggests; the photo decides.

const ICON = {
  body: "M6 18C14 7 36 5 50 16L58 9V27L50 20C36 31 14 29 6 18Z",
  comum: "M4 18C12 7 34 6 48 16L58 8V28L48 20C34 30 12 29 4 18Z", alto: "M6 18C12 2 36 0 48 15L58 9V27L48 21C36 36 12 34 6 18Z",
  rolico: "M2 18C8 12 34 11 50 16L60 11V25L50 20C34 25 8 24 2 18Z", couro: "M6 18C10 11 30 10 48 16L58 9V27L48 20C30 26 10 25 6 18ZM8 20C2 24 2 28 4 32M10 22C8 27 9 30 12 33M8 15C4 12 2 8 3 4",
  fita: "M2 15C16 10 40 14 62 21C40 19 16 21 2 18Z", chato: "M6 18C12 3 38 3 48 16L56 11V25L48 20C38 33 12 33 6 18ZM14 12h.1M17 17h.1",
  placas: "M4 22C6 12 18 9 28 12L50 17L60 10V26L50 21L4 24ZM20 11V23M28 12V23M36 14V22M43 16V21M26 11L32 3L38 14",
  v: "M4 12C16 13 24 15 30 16L56 3L46 18L56 33L30 20C24 21 16 23 4 24", reta: "M4 12C16 13 24 15 30 16L52 5V31L30 20C24 21 16 23 4 24", redonda: "M4 12C16 13 24 15 30 16C40 4 56 8 56 18S40 32 30 20C24 21 16 23 4 24", ponta: "M4 12C20 14 40 16 60 18C40 20 20 22 4 24"
};
const MARK = {
  pintas: "M18 14h.1M24 19h.1M30 13h.1M34 20h.1M40 16h.1M26 24h.1", barras: "M16 11V25M23 9V27M30 9V27M37 11V25", faixa: "M10 18H46", mancha: "M31 15a3 3 0 1 0 .1 0", manchado: "M14 14l5 3M22 22l6-3M27 11l5 3M36 21l5-3M37 13l4 2"
};
/** [key in species.json, question, hint, [[value, label, icon, marks]]] */
export const QUESTIONS = [
  ["body", "Como é o corpo?", "", [["comum", "Comum, de escama"], ["alto", "Alto e achatado"], ["rolico", "Comprido e roliço"], ["couro", "De couro, com bigodes"], ["placas", "Com placas duras"], ["chato", "Chato, olhos de um lado"], ["fita", "Como uma fita"]]],
  ["tail", "Como acaba a cauda?", "", [["v", "Em V"], ["reta", "Quase reta"], ["redonda", "Redonda"], ["ponta", "Em ponta"]]],
  ["marks", "O que chama a atenção?", "Pode marcar mais de um.", [["prata", "Prateado, liso"], ["escuro", "Escuro"], ["dourado", "Dourado ou amarelo"], ["pintas", "Pintas"], ["mancha", "Uma mancha escura"], ["barras", "Listras em pé"], ["faixa", "Faixa ao comprido"], ["manchado", "Todo manchado"]]]
];

/** Species in order of how well they match. `off` counts what does not match: the body counts double. */
export function rank(species, {body, tail, marks = []}) {
  return species.map(s => ({s, off: (body && !s.looks.body.includes(body) ? 2 : 0) + (tail && !s.looks.tail.includes(tail) ? 1 : 0) + marks.filter(m => !s.looks.marks.includes(m)).length,
    first: marks.filter(m => s.looks.marks[0] === m).length + (body && s.looks.body[0] === body ? 1 : 0)})).sort((a, b) => a.off - b.off || b.first - a.first);
}

const icon = (key, value) => {
  const fill = {prata: "none", escuro: "var(--soft)", dourado: "#e0a92e"}[value];
  return `<svg viewBox="0 0 64 36" aria-hidden="true"><path d="${ICON[value] || ICON.body}"${fill ? ` style="fill:${fill}"` : ""}/>${MARK[value] ? `<path class="mark" d="${MARK[value]}"/>` : ""}</svg>`;
};

/** Draws the questions and the answer into `root`. `tags(s)` warns about protected fish; `open(id)` shows the card. */
export function askFish(root, {el, list, open, tags}) {
  const said = root.said ||= {marks: []};
  const has = (key, v) => key === "marks" ? said.marks.includes(v) : said[key] === v;
  const tap = (key, v) => { if (key === "marks") said.marks = has(key, v) ? said.marks.filter(m => m !== v) : [...said.marks, v]; else said[key] = has(key, v) ? undefined : v; askFish(root, {el, list, open, tags}); };
  const any = said.body || said.tail || said.marks.length, found = any ? rank(list, said) : [], best = found[0]?.off;
  const card = ({s}) => {
    const b = Object.assign(el("button.guess", Object.assign(el("img"), {src: `fish/${s.id}.jpg`, alt: "", loading: "lazy"}), el("span", el("b", s.name), ...tags(s), el("small", s.tell))), {type: "button", onclick: () => open(s.id)});
    return b;
  };
  const exact = found.filter(x => x.off === 0), near = found.filter(x => x.off > 0 && x.off <= Math.max(1, best)).slice(0, exact.length ? 3 : 6);
  root.replaceChildren(
    el("p.note", "Responda só o que você vê. Funciona sem sinal."),
    ...QUESTIONS.map(([key, title, hint, options]) => {
      const group = el("div.looks", ...options.map(([v, label]) => { const b = Object.assign(el("button.look"), {type: "button", innerHTML: icon(key, v), onclick: () => tap(key, v)}); b.dataset.look = v; b.append(el("span", label)); b.setAttribute("aria-pressed", has(key, v)); return b; }));
      group.setAttribute("role", "group"); group.setAttribute("aria-label", title);
      return el("section.card", el("h3", title), hint && el("p.note", hint), group);
    }),
    any ? el("section.card", el("h3", exact.length ? `${exact.length === 1 ? "Combina" : "Combinam"} com tudo` : "Nenhum combina com tudo. Os mais parecidos:"), exact.length > 6 && el("p.note", "São muitos. Marque mais um detalhe, ou escolha acima o tipo de água."), ...(exact.length ? exact : near).map(card),
      exact.length > 0 && near.length > 0 && el("h3", "Quase"), ...(exact.length ? near.map(card) : []),
      Object.assign(el("button.alt", "Limpar respostas"), {type: "button", onclick: () => { root.said = null; askFish(root, {el, list, open, tags}); }})) : "",
    el("p.note", `Só entre os ${list.length} peixes da nossa lista${any ? "" : ", conforme o filtro acima"}. Há outros no estado. Compare com a foto e, na dúvida, solte.`));
}
