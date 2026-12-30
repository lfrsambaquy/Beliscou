// A knot tying itself in 3D, one step at a time, at the pace of who is holding the line. The curves are in knots.js.
import {draw, focus, KNOTS, pace, strands} from "./knots.js";
import {play, rgb, stop} from "./stage3d.js";

const VERT = `attribute vec3 p, n, u; uniform mat4 view; uniform mat3 turn; varying vec3 N, C; void main() { N = turn * n; C = u; gl_Position = view * vec4(turn * p, 1.); }`;
const FRAG = `precision mediump float; varying vec3 N, C; void main() { vec3 n = normalize(N), L = normalize(vec3(-.3, 1., .8)); float d = max(dot(n, L), 0.), h = pow(max(dot(n, normalize(L + vec3(0, 0, 1))), 0.), 30.); gl_FragColor = vec4(C * (.5 + .65 * d) + h * .22, 1.); }`;
const INK = {main: rgb("#2a9d83"), end: rgb("#ee5a34"), steel: rgb("#98a2a7")}, {hypot, cos, sin, PI, min, max} = Math;
const sides = r => r > 1 ? 40 : 8;
const unit = a => { const l = hypot(...a) || 1; return a.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Tubes round every line, closed at both ends. The number of points never changes, so the triangles are made once. */
function tubes(lines, [cx, cy, w, h], out) {
  const s = min(2.25 / w, 1.5 / h); let o = 0;
  for (const {at, ink, r = .1, hidden} of lines) {
    const pts = at.map(([x, y, z]) => [(max(-14, min(14, x)) - cx) * s, (cy - y) * s, z * s]), R = hidden ? 0 : r * s, SIDES = sides(r), colour = INK[ink];
    let side = null;
    for (let i = -2; i <= pts.length + 1; i++) {   // two more rings at each end: the flat face, from the rim to the middle
      const j = max(0, min(pts.length - 1, i)), t = unit(pts[min(pts.length - 1, j + 1)].map((x, k) => x - pts[max(0, j - 1)][k])), end = i !== j, wide = i === -2 || i === pts.length + 1 ? 0 : R;
      if (!side) side = unit(cross(t, Math.abs(t[1]) < .9 ? [0, 1, 0] : [1, 0, 0]));
      const d = side[0] * t[0] + side[1] * t[1] + side[2] * t[2];   // carry the frame along, so the tube does not twist
      side = unit(side.map((x, k) => x - d * t[k]));
      const up = cross(t, side);
      for (let a = 0; a < SIDES; a++) {
        const c = cos(2 * PI * a / SIDES), e = sin(2 * PI * a / SIDES);
        for (let k = 0; k < 3; k++) { const n = side[k] * c + up[k] * e; out[o + k] = pts[j][k] + n * wide; out[o + 3 + k] = end ? t[k] * (i < 0 ? -1 : 1) : n; out[o + 6 + k] = colour[k]; }
        o += 9;
      }
    }
  }
}

function mesh(lines) {
  const idx = []; let first = 0;
  for (const {at, r} of lines) {
    const SIDES = sides(r);
    for (let i = 0; i <= at.length + 2; i++) for (let a = 0; a < SIDES; a++) { const p = first + i * SIDES + a, q = first + i * SIDES + (a + 1) % SIDES; idx.push(p, q, p + SIDES, q, q + SIDES, p + SIDES); }
    first += (at.length + 4) * SIDES;
  }
  return {v: new Float32Array(first * 9), idx: new Uint16Array(idx)};
}
/** For the tests: every index must fit in 16 bits. */
export const size = k => mesh(strands(k, 1)).v.length / 9;

/** Plays the knot in `box`; `tell(t)` follows the time. Returns {to, set} or null without WebGL. */
function tie(k, box, tell, gone) {
  const looks = Array.from({length: k.say.length + 1}, (_, i) => focus(k, max(1, i))), m = mesh(strands(k, 0));
  let t = 0, goal = 0, drawn = -1, last = 0;
  const toy = {vert: VERT, frag: FRAG, parts: ["p", "n", "u"], mesh: m, still: true, set() {}, move(gl) {
    const now = performance.now(), dt = min(.05, (now - last) / 1000); last = now;
    if (t < goal) { t = min(goal, t + dt / pace(k, min(k.say.length - 1, Math.floor(t)))); tell(t); }
    if (t === drawn) return;
    drawn = t;
    const i = max(1, Math.ceil(t)), f = min(1, (t - i + 1) * 1.6), a = looks[i - 1], b = looks[i];
    tubes(strands(k, t), a.map((x, n) => x + (b[n] - x) * f * f * (3 - 2 * f)), m.v);
    gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.DYNAMIC_DRAW);
  }};
  if (!play(box, toy, gone)) return null;
  return {to(from, end) { t = matchMedia("(prefers-reduced-motion: reduce)").matches ? end : from; goal = end; tell(t); }, set(x) { t = goal = x; tell(t); }};
}

const search = (site, words) => site + encodeURIComponent(words);
/** The knot with its steps and buttons. `open()` starts it. */
export function knotPlayer(k, {el, link}) {
  const n = k.say.length, still = i => { const d = el("div.stillknot"); d.innerHTML = draw(k, i); return d; }, box = el("div.photo.water.tying", still(n - 1)), text = el("p.say"), root = el("div.player");
  const button = (label, act, cls) => Object.assign(el("button" + cls, label), {type: "button", onclick: act}), bar = Object.assign(document.createElement("input"), {type: "range", min: 0, max: n, step: .01, value: 0, ariaLabel: "Avançar ou voltar o nó"});
  let step = 1, film = null;
  const show = i => { step = i; text.replaceChildren(el("b", `${i} de ${n}. `), k.say[i - 1]); next.textContent = i === n ? "De novo" : "Próximo passo"; back.disabled = i === 1; };
  const go = i => { show(i); film ? film.to(i - 1, i) : box.replaceChildren(still(i)); bar.value = film ? i - 1 : i; };
  const back = button("Voltar", () => go(max(1, step - 1)), ".alt"), next = button("Próximo passo", () => go(step === n ? 1 : step + 1), ".big");
  bar.oninput = () => { const x = +bar.value, i = max(1, Math.ceil(x)); if (i !== step) { show(i); if (!film) box.replaceChildren(still(i)); } film?.set(x); };
  text.setAttribute("aria-live", "polite");
  root.append(box, text, el("div.two", back, next), bar, el("p.note", k.lines.length > 1 && !k.still.length ? "Verde e laranja são as duas linhas." : "Verde é a linha que vai para a vara; laranja, a ponta.", " Arraste o desenho para girar. Teste o nó com um puxão antes de pescar."),
    el("div.row", el("span", "Ver gente fazendo"), el("div.picks", link("Instagram", search("https://www.instagram.com/explore/search/keyword/?q=", k.video), ".btn.alt"), link("YouTube", search("https://www.youtube.com/results?search_query=", k.video), ".btn.alt")), el("p.note", "Abre uma busca: os vídeos são de outras pessoas e não foram conferidos por nós. O Instagram pode pedir para entrar.")),
    el("p.note", "Desenho nosso. Passos conferidos com ", link(...k.src), "."));
  show(1);
  return {root, open() {
    box.replaceChildren();
    film = tie(k, box, t => { bar.value = t; }, () => { film = null; box.replaceChildren(still(step)); });
    go(step);
  }, close() { if (film) stop(); }};
}

/** All knots, by what they are for. A card starts when it opens. */
export function showKnots(root, tools) {
  const {el} = tools, out = [el("p.note", "Toque num nó e siga passo a passo, com a linha na mão. Funciona sem sinal.")];
  for (const group of new Set(KNOTS.map(k => k.group))) out.push(el("h3", group), ...KNOTS.filter(k => k.group === group).map(k => {
    const player = knotPlayer(k, tools), icon = el("div.stillknot"), card = el("details.fish.bait.tieing", el("summary", icon, el("div", el("b", k.name), el("span.sub", k.use))), player.root);
    icon.innerHTML = draw(k, k.say.length - 1); card.dataset.id = k.id;
    card.ontoggle = () => card.open ? player.open() : player.close();
    return card;
  }));
  root.replaceChildren(...out);
}
