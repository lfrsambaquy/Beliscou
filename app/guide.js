// Pages that open over the app: the ruler, the first fishing trip and first aid. No position and no signal needed.
import {HANDBOOK, openHurt} from "./care.js";
import {knotPlayer} from "./knot3d.js";
import {draw, KNOTS} from "./knots.js";

const FAQ = ["Dúvidas frequentes, MPA", "https://www.gov.br/mpa/pt-br/assuntos/copy_of_duvidas-frequentes"], LICENCE = "https://www.gov.br/pt-br/servicos/solicitar-licenca-de-pescador-amador-ou-esportivoo";
const CARD = 5.398, USUAL = 62;   // short side of a bank card, in cm (ISO 7810); CSS pixels per cm on most phones

export function openGuide({el, link, saved}) {
  /** A page over the app. The ruler may open over the guide. */
  function sheet(title, ...body) {
    const box = el("dialog.sheet"), shut = Object.assign(el("button.alt", "Fechar"), {type: "button", onclick: () => { box.close?.(); box.remove(); }});
    box.append(el("div.top", el("h2", title), shut), el("div.page", ...body));
    box.onclose = () => box.remove();
    document.body.append(box);
    box.showModal ? box.showModal() : box.setAttribute("open", "");
    return box;
  }

  /** The screen as a ruler, on from where the last stretch ended. `min` is marked. */
  function ruler(min, name) {
    let scale = saved.get("scale"), from = 0, again;
    const face = el("div.ruler"), text = el("p"), box = sheet("Régua", text, face);
    const button = (label, act, cls = "") => Object.assign(el("button" + cls, label), {type: "button", onclick: act});
    const line = (y, w, cls = "") => `<line x1="0" x2="${w}" y1="${y}" y2="${y}" class="${cls}"/>`, bar = el("div.saverow"), next = button("Continuar", null, ".big");
    box.append(bar);
    function calibrate() {
      let s = scale || USUAL;
      const slide = Object.assign(document.createElement("input"), {type: "range", min: 40, max: 90, step: .25, value: s, ariaLabel: "Ajustar a altura"});
      const paint = () => { const h = CARD * s; face.innerHTML = `<svg height="${h + 24}"><rect x="4" y="12" width="92%" height="${h}" rx="10" class="bank"/><text x="24" y="${h / 2 + 18}">Cartão deitado aqui</text></svg>`; };
      slide.oninput = () => { s = +slide.value; paint(); };
      text.textContent = "Deite um cartão de banco sobre o desenho e ajuste até a altura ficar igual. É só uma vez.";
      paint(); face.before(slide); again = () => slide.remove();
      bar.replaceChildren(button("Está igual", () => { scale = s; saved.set("scale", s); from = 0; measure(); }, ".big"));
    }
    function measure() {
      again?.(); box.scrollTop = 0;
      text.replaceChildren(from ? `Ponha o traço ${from} onde o dedo marcou.` : "Do focinho, no zero, até a ponta da cauda, com a boca fechada.", min ? ` ${name}: mínimo de ${min} cm.` : "");
      bar.replaceChildren(from ? button("Do zero", () => { from = 0; measure(); }, ".alt") : button("Ajustar", calibrate, ".alt"), next);
      const room = bar.getBoundingClientRect().top - face.getBoundingClientRect().top - 8, cm = Math.max(3, Math.floor((room - 30) / scale)), y = c => 14 + (c - from) * scale, marks = [];
      for (let mm = 0; mm <= cm * 10; mm++) { const c = from + mm / 10, w = mm % 10 ? mm % 5 ? 22 : 34 : 60; marks.push(line(y(c), w)); if (mm % 10 === 0 && Math.round(c) !== min) marks.push(`<text x="70" y="${y(c) + 7}">${Math.round(c)}</text>`); }
      if (min > from && min <= from + cm) marks.push(line(y(min), 220, "min"), `<text x="112" y="${y(min) - 8}" class="min">mínimo: ${min} cm</text>`);
      face.innerHTML = `<svg height="${cm * scale + 30}" role="img" aria-label="Régua de ${from} a ${from + cm} cm">${marks.join("")}</svg>`;
      next.textContent = `Continuar do ${from + cm}`; next.onclick = () => { from += cm; measure(); };
    }
    face.after(el("p.note", "Peixe maior que a tela: marque com o dedo onde a régua acaba, deslize o celular e toque em Continuar. Melhor ainda, em casa, marque 20, 25, 30 e 35 cm na vara com fita. Se for levar um peixe no limite, confira com uma fita métrica."));
    scale ? measure() : calibrate();
  }

  const list = (...items) => el("ul", ...items.map(x => el("li", ...[x].flat()))), source = s => el("p.note", "Fonte: ", link(...s));
  const part = (title, ...kids) => el("details.card.part", el("summary", el("b", title)), ...kids);
  const RIG = `<svg class="rig" viewBox="0 0 340 250" role="img" aria-label="Vara, linha, boia, chumbinho e anzol, de cima para baixo"><rect y="96" width="340" height="154" class="wet"/><path d="M0 60L150 18" class="rod"/><path d="M150 18C178 30 186 62 186 84V206" class="line"/><circle cx="186" cy="94" r="12" class="red"/><path d="M174 94a12 12 0 0 0 24 0Z" class="white"/><circle cx="186" cy="170" r="5" class="lead"/><path d="M186 206V222a8 8 0 0 0 16 0V216" class="hook"/>
    <g><text x="44" y="78">Vara lisa</text><text x="208" y="60">Linha</text><text x="208" y="90">Boia</text><text x="208" y="175" class="on">Chumbinho</text><text x="212" y="226" class="on">Anzol e isca</text><text x="60" y="136" class="on">Dois palmos ou mais</text></g></svg>`;
  const html = s => { const d = el("div"); d.innerHTML = s; return d; };

  function first() {
    sheet("Primeira pescaria",
      el("p", "O jeito mais simples, barato e sem licença de começar: um pesque e pague ou uma margem permitida, com vara lisa, boia e minhoca."),
      part("1. Precisa de licença?",
        list([el("b", "Não precisa: "), "da margem, só com linha de mão ou caniço simples (a vara lisa, sem molinete), sem vender o peixe."], [el("b", "Precisa: "), "com molinete ou carretilha, ou de barco. Custa R$ 20 por ano para pescar da margem e R$ 60 embarcado, e vale no Brasil todo."],
          "Aposentados, homens com mais de 65 anos e mulheres com mais de 60 não pagam a taxa.", "Pesque e pague com peixe criado em geral não pede licença. Pergunte no local."),
        link("Tirar a licença no gov.br", LICENCE, ".btn.alt"), source(FAQ)),
      part("2. O que levar",
        list("Vara lisa telescópica de 3 a 4 metros", "Linha de nylon de 0,25 a 0,30 mm, do comprimento da vara", "Boia pequena, chumbinhos de apertar e alguns anzóis pequenos", "Minhoca, massa ou milho", "Alicate de bico, para tirar o anzol, e tesoura", "Água, protetor solar, chapéu e um saco para o lixo"),
        el("p.note", "Orientação geral. Muitos pesqueiros alugam o equipamento e vendem a isca: ligue antes.")),
      part("3. Montar a linha", html(RIG), list("Amarre a linha na ponta da vara.", "Passe a linha pela boia, que sobe e desce para acertar a fundura.", "Aperte um chumbinho um palmo acima do anzol. A boia deve ficar em pé, só com a ponta para fora.", "Amarre o anzol com um dos nós abaixo."), el("p.note", "Orientação geral.")),
      part("4. Três nós que resolvem", ...KNOTS.filter(k => k.first).map(k => el("section.tie", el("h3", k.name), el("p", k.use), el("ol", ...k.say.map((say, i) => { const li = el("li"); li.innerHTML = draw(k, i + 1); li.append(el("span", say)); return li; })),
          Object.assign(el("button.alt", "Ver amarrar em 3D"), {type: "button", onclick: () => { const p = knotPlayer(k, {el, link}); sheet(k.name, p.root); p.open(); }}), source(k.src))),
        el("p.note", "Desenhos nossos. Verde é a linha que vai para a vara; laranja, a ponta solta. Sempre molhe antes de apertar e teste com um puxão. Há mais seis na aba Peixes, em Nós.")),
      part("5. Beliscou! E agora?", list("Espere a boia afundar ou correr. Erga a vara com firmeza, sem tranco.", "Mantenha a linha esticada e traga o peixe sem pressa, mas sem cansá-lo à toa.", "Molhe as mãos antes de encostar nele.", "Não conhece o peixe? Não feche a mão nele. Bagres têm três ferrões, e a traíra morde: tire o anzol com alicate. O cartão de cada peixe, na aba Peixes, diz como segurar."), el("p.note", "Orientação geral.")),
      part("6. Soltar para ele viver", list("Se der, tire o anzol com o peixe ainda na água.", "Mãos molhadas: o muco da pele protege contra infecções.", "Segure deitado, com dois apoios. Nunca pelas guelras, nem de pé pela boca.", "Engoliu o anzol? Corte a linha e deixe de 30 a 50 cm. Puxar mata.", "Apoie por baixo, em água calma, até ele nadar sozinho. Sem movimento de vai e vem, que machuca as guelras.", "Anzol sem farpa, ou com a farpa amassada, sai bem mais fácil."), source(HANDBOOK)),
      part("7. Se for levar", list("Até 10 kg mais um peixe em rios, lagoas e estuários; até 15 kg mais um no mar. No defeso é menos: veja a aba Regras.", "Confira o tamanho mínimo no cartão do peixe e meça.", "Leve inteiro, com cabeça. Filé ou posta no caminho é proibido, porque impede a fiscalização.", "Vender é proibido."),
        Object.assign(el("button.alt", "Abrir a régua"), {type: "button", onclick: () => ruler()}), source(HANDBOOK)),
      part("8. Segurança", list("Trovoada: saia da água e largue a vara, que atrai raio.", "Olhe para trás antes de arremessar.", "No barco, colete vestido. Em pedra e barranco, sapato que não escorregue.", "Anzol cravado fundo na pele: não puxe, procure atendimento."), Object.assign(el("button.alt", "Me machuquei: o que fazer"), {type: "button", onclick: hurt}), el("p.note", "Orientação geral.")));
  }
  const hurt = () => openHurt({el, link, sheet});
  return {first, ruler, hurt, sheet};
}
