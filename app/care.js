// How to hold each fish without getting hurt, and what to do after a sting, a bite or a hook. No position and no signal needed.
export const HANDBOOK = ["Panorama da Pesca Amadora, MPA, 2026", "https://www.gov.br/mpa/pt-br/assuntos/pesca-amadora-e-esportiva/PANORAMAPESCAAMADORAEESPORTIVA_site2_compressed.pdf"];
export const VENOM = ["Guia de Animais Peçonhentos do Brasil, Ministério da Saúde, 2024", "https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/a/animais-peconhentos/publicacoes/guia-animais-peconhentos-do-brasil.pdf"];
const UNESP = ["Estudo da Unesp com pescadores, no Acontece Botucatu", "https://acontecebotucatu.com.br/saude/pesquisa-aborda-acidentes-com-peixes-envolvendo-pescadores/"];
const HOT = ["Secretaria da Saúde do Paraná, na Banda B", "https://www.bandab.com.br/curitiba/secretaria-da-saude-alerta-para-acidentes-com-arraias-e-bagres/"];
const POISON = ["Governo do RS", "https://estado.rs.gov.br/20-de-agosto-e-o-dia-estadual-de-prevencao-a-acidentes-toxicos"];

/** Read `fb` with care: it gives the number of spines, not how to hold the fish. */
export const SOURCES = {gov: VENOM, mpa: HANDBOOK, unesp: UNESP, fs: ["Florida Sportsman, sobre robalos", "https://www.floridasportsman.com/editorial/releasing-fish-right/401716"], fb: ["FishBase, sobre os espinhos", "https://www.fishbase.se/"]};

/** What can hurt: the word on the card, and its colour. `calmo` has neither. */
export const DANGER = {ferrao: ["Ferrão", "stop"], dentes: ["Dentes", "check"], corte: ["Corta", "check"], espinhos: ["Espinhos", "check"], calmo: null};
export const dangerTag = (s, el) => { const d = DANGER[s?.care?.kind]; return d && el(d[1] === "stop" ? "span.bad" : "span.warn", d[0]); };

/** How to hold it: open on a fish card, one line to tap in the diary, where the fish is still in the hand. */
export function careBox(s, {el, link, hurt, brief}) {
  const c = s.care, d = DANGER[c.kind], src = SOURCES[c.src];
  return el(`${brief ? "details" : "div"}.care${d ? "." + d[1] : ""}`, brief ? el("summary", el("b", c.say)) : el("b", c.say), el("p", c.hold), src && el("p.note", "Fonte: ", c.src === "fb" ? link(src[0], `${src[1]}summary/${s.sci.replace(" ", "-")}.html`) : link(...src), c.src === "fb" ? ". Como segurar: orientação geral." : ""),
    c.kind !== "calmo" && Object.assign(el("button.alt", c.kind === "ferrao" ? "Fui ferroado" : "Me machuquei"), {type: "button", onclick: hurt}));
}

export function openHurt({el, link, sheet}) {
  const list = (...items) => el("ol", ...items.map(x => el("li", ...[x].flat()))), dial = (text, n) => link(text, `tel:${n}`, ".btn");
  const card = (title, ...kids) => el("section.card", el("h3", title), ...kids);
  sheet("Me machuquei",
    el("div.dial", dial("SAMU: 192", "192"), dial("Intoxicações RS: 0800 721 3000", "08007213000")),
    el("p.note", "O Centro de Informação Toxicológica do RS atende de graça, 24 horas. Fonte: ", link(...POISON), "."),
    card("Ferrão de bagre, mandi ou arraia",
      list("Saia da água e sente. A dor é forte e pode dar tontura.", "Tire anéis, pulseira e sapato apertado antes que inche.", "Lave com água e sabão, se isso não atrasar a ida ao médico.",
        ["Calor alivia: mergulhe em ", el("b", "água quente que dê para aguentar"), ", de 30 a 90 minutos. Teste antes com a outra mão. Nunca fervendo."],
        "Procure atendimento médico, mesmo se a dor passar: pode ter ficado pedaço do ferrão e a ferida infecciona fácil. Leve uma foto do peixe."),
      el("p", el("b", "Não faça: "), "garrote, corte, espremer, chupar, passar álcool, café, terra ou urina, nem curativo fechado. Ferrão fundo ou preso: não arranque."),
      el("p.note", "Fontes: ", link(...VENOM), "; água quente: ", link(...HOT), " e ", link(...UNESP), ".")),
    card("Mordida, corte ou espinho",
      list("Lave muito bem com água e sabão.", "Se sangrar, aperte com um pano limpo.", "Corte fundo, pedaço de espinho dentro, vermelhidão que cresce ou febre: procure atendimento e pergunte da vacina de tétano."), el("p.note", "Lavar e procurar atendimento: ", link(...UNESP), ". O resto é orientação geral.")),
    card("Anzol cravado",
      list("Corte a linha e solte o peixe do anzol primeiro.", "Farpa dentro da pele: não puxe. Deixe parado e procure atendimento.", "No olho ou perto dele: não toque e vá direto à emergência."), el("p.note", "Orientação geral.")),
    card("Para não acontecer",
      list("Não sabe que peixe é? Não feche a mão nele: tire o anzol com alicate.", "Todo peixe com bigodes e pele lisa pode ter três ferrões: um nas costas e um em cada lado do peito.", "Leve alicate de bico comprido e um pano molhado.", "Nunca segure um peixe com o pé.", "Na praia, arraste os pés ao entrar na água: a arraia percebe e foge.", "Não deixe bagre na areia: alguém pisa."), el("p.note", "Fonte da arraia e do bagre na areia: ", link(...VENOM), ". O resto é orientação geral.")));
}
