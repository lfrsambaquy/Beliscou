// Step drawings of knots. Each line is a curve in 3D; what is nearer is drawn later, so every crossing is right.

const lerp = (a, b, f) => a.map((x, i) => x + (b[i] - x) * f), {sin, cos, PI} = Math;

/** A smooth curve through the points (Catmull-Rom). */
function curve(points, per = 14) {
  const out = [], p = [points[0], ...points, points.at(-1)];
  for (let i = 1; i < p.length - 2; i++) for (let k = 0; k < per; k++) {
    const t = k / per, [a, b, c, d] = p.slice(i - 1, i + 3);
    out.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  return [...out, points.at(-1)];
}
/** Turns round a line, from x0 to x1. Starts on top, going behind first. */
const coil = (x0, x1, turns, r, y = 0) => Array.from({length: turns * 8 + 1}, (_, i) => { const f = i / (turns * 8), a = f * turns * 2 * PI; return [x0 + (x1 - x0) * f, y - r * cos(a), -r * sin(a)]; });
/** Two lines side by side, `gap` from the middle. The far end is a rounded loop unless `open`. */
function double(points, {gap = .13, open} = {}) {
  const mid = curve(points), way = i => { const a = mid[Math.max(0, i - 1)], b = mid[Math.min(mid.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const side = s => mid.map((p, i) => { const [x, y] = way(i); return [p[0] - s * gap * y, p[1] + s * gap * x, p[2]]; });
  const e = mid.at(-1), [x, y] = way(mid.length - 1), bend = (from, to) => Array.from({length: 5}, (_, i) => { const a = from + (to - from) * i / 4; return [e[0] - gap * y * cos(a) + gap * x * sin(a), e[1] + gap * x * cos(a) + gap * y * sin(a), e[2]]; });
  return [{ink: "main", at: [...side(1), ...(open ? [] : bend(0, PI / 2))]}, {ink: "end", at: [...side(-1), ...(open ? [] : bend(PI, PI / 2))]}];
}

const ring = {ink: "steel", at: Array.from({length: 33}, (_, i) => [.34 * cos(i * PI / 16), .34 * sin(i * PI / 16), 0])};
const hook = [ring, {ink: "steel", at: curve([[.34, 0, 0], [1.6, 0, 0], [2.6, .05, 0], [3.1, .6, 0], [2.6, 1.15, 0], [1.9, 1.0, 0]])}];
const down = [ring, {ink: "steel", at: curve([[0, .34, 0], [0, 1.5, 0], [.05, 2.1, 0], [.55, 2.5, 0], [1.05, 2.1, 0], [.95, 1.6, 0]])}];
const S = (ink, points) => ({ink, at: curve(points)});
const through = [[-.4, 0, 0], [0, 0, .2], [.12, .12, -.25]], main = [[-6, 0, 0], [-2, 0, 0], ...through];

const clinchTurns = coil(-1.2, -4.4, 5, .3), uniTurns = coil(-1.3, -3.7, 5, .52, .25);
const opened = double([[-6, 0, 0], [-3, 0, 0], [-1, 0, .1], [0, 0, 0], [.6, -.6, -.2], [-.2, -1.4, 0], [-2.2, -1.4, 0], [-3.5, -.7, .4], [-3.4, .5, .45], [-2.6, .9, 0], [-1.9, .3, -.45], [-1.8, -.7, -.3], [-1.75, -1.5, .5], [-1.6, -2.05, .5]], {open: true});
export const KNOTS = [
  {name: "Clinch melhorado", use: "Para prender anzol, girador ou isca com linha de nylon. É o primeiro a aprender.",
    src: ["Take Me Fishing", "https://www.takemefishing.org/blog/april-2018/improved-clinch-knot-fishing-knot-tying-steps/"], steps: [
      ["Passe a ponta pelo olho do anzol, com sobra de um palmo.", [...hook, S("main", main), S("end", [[.12, .12, -.25], [-.3, .7, -.1], [-2, .9, 0], [-4.5, 1, 0]])]],
      ["Dê 5 voltas com a ponta em torno da linha. Deixe um vão junto ao olho.", [...hook, S("main", main), {ink: "end", at: [...curve([[.12, .12, -.25], [-.2, .5, -.2], [-.8, .1, -.1], clinchTurns[0]]), ...clinchTurns, ...curve([clinchTurns.at(-1), [-4.9, .2, .25], [-5.2, 1, .1]])]}]],
      ["Volte com a ponta pelo vão, e depois por dentro da laçada grande que se formou.", [...hook, S("main", main), {ink: "end", at: [...curve([[.12, .12, -.25], [-.2, .62, -.2], [-.8, .35, -.1], clinchTurns[0]]), ...clinchTurns, ...curve([clinchTurns.at(-1), [-4.9, .6, .3], [-3.6, 1.35, .35], [-1.4, 1.1, .4], [-.55, .25, .1], [-.6, -.6, -.35], [-1.3, -1.1, -.3], [-2.4, -.2, -.7], [-2.7, 1.0, -.2], [-2.8, 1.35, .1], [-3, 2.1, .4]])]}]],
      ["Molhe com saliva, puxe a linha devagar até fechar e corte a sobra.", [...hook, S("main", main), {ink: "end", at: [...curve([[.12, .12, -.25], [-.1, .35, -.1], [-.38, -.28, 0]]), ...coil(-.42, -1.45, 5, .27), ...curve([[-1.45, -.27, 0], [-1.6, .3, .25], [-1.85, .8, .2]])]}]]]},
  {name: "Palomar", use: "Forte e difícil de errar. Bom também para linha trançada.",
    src: ["Take Me Fishing", "https://www.takemefishing.org/how-to-fish/how-tie-fishing-knots/how-to-tie-a-palomar-knot/"], steps: [
      ["Dobre um palmo de linha e passe a dobra pelo olho do anzol.", [...down, ...double([[-6, 0, .2], [-3, 0, .2], [-1, 0, .25], [0, 0, 0], [1, -.1, -.25], [2.2, -.2, -.2]])]],
      ["Com a linha dobrada, dê um nó simples, sem apertar.", [...down, ...double([[-6, 0, 0], [-3, 0, 0], [-1, 0, .1], [0, 0, 0], [.6, -.6, -.2], [-.2, -1.5, 0], [-2.2, -1.5, 0], [-3.5, -.7, .4], [-3.4, .5, .45], [-2.6, .9, 0], [-1.9, .3, -.45], [-1.8, -.7, -.3], [-1.9, -1.5, .5], [-2.1, -2.5, .4]])]],
      ["Passe o anzol inteiro por dentro da dobra que sobrou.", [...down, ...opened, {ink: "end", at: curve([opened[1].at.at(-1), [-.9, -2.35, .5], [.7, -1.9, .5], [1.5, -.6, .5], [1.1, .8, .5], [0, 1.35, .5], [-.85, 1.1, 0], [0, .85, -.5], [.75, .45, -.5], [1, -.6, -.45], [.4, -1.5, -.4], [-.8, -1.95, .3], opened[0].at.at(-1)])}]],
      ["Molhe, puxe as duas linhas juntas até fechar no olho e corte a sobra.", [...down, S("main", [[-6, 0, 0], [-2, 0, 0], [-1, -.05, .2], [-.5, .1, .3], [0, 0, .2], [.12, .1, -.25]]), S("end", [[.12, .1, -.25], [.3, -.35, 0], [-.2, -.5, .3], [-.75, .3, .35], [-1, .35, -.1], [-.8, -.35, -.3], [-.45, -.45, .1], [-.5, .38, .4], [-.85, .45, .1], [-1.2, -.1, -.2], [-1.6, -.7, 0]])]]]},
  {name: "Único (uni)", use: "Serve para anzol e girador, e também para emendar duas linhas.",
    src: ["NetKnots", "https://www.netknots.com/fishing_knots/uni-knot"], steps: [
      ["Passe a ponta pelo olho e volte com ela ao lado da linha.", [...hook, S("main", main), S("end", [[.12, .12, -.25], [-.4, .5, -.1], [-2, .5, 0], [-5, .5, 0]])]],
      ["Dobre a ponta para trás, formando uma laçada por cima das duas linhas.", [...hook, S("main", main), S("end", [[.12, .12, -.25], [-.4, .5, -.1], [-2, .5, 0], [-4.4, .5, 0], [-5.1, 1, .1], [-4.4, 1.6, .2], [-2.4, 1.5, .2], [-.9, .9, .4], [-.7, -.6, .4]])]],
      ["Dê 5 ou 6 voltas por dentro da laçada, abraçando as duas linhas.", [...hook, S("main", main), {ink: "end", at: [...curve([[.12, .12, -.25], [-.4, .5, -.1], [-2, .5, 0], [-4.4, .5, 0], [-5.1, 1, .1], [-4.4, 1.6, .2], [-2.4, 1.5, .2], [-1.1, .9, .45], uniTurns[0]]), ...uniTurns, ...curve([uniTurns.at(-1), [-4.1, .2, .6], [-4.6, -.9, .3]])]}]],
      ["Molhe, aperte puxando a ponta, depois deslize o nó até o olho e corte a sobra.", [...hook, S("main", main), {ink: "end", at: [...curve([[.12, .12, -.25], [-.15, .4, -.1], [-.4, -.22, .1]]), ...coil(-.45, -1.5, 6, .3, .06), ...curve([[-1.5, -.24, 0], [-1.7, .3, .3], [-2, .8, .2]])]}]]]}
];

/** An SVG of the lines, seen from the front. */
export function draw(strands, label) {
  const bits = [], all = strands.flatMap(s => s.at), x0 = Math.min(...all.map(p => p[0])) - .3, x1 = Math.max(...all.map(p => p[0])) + .3, y0 = Math.min(...all.map(p => p[1])) - .35, y1 = Math.max(...all.map(p => p[1])) + .35;
  for (const {ink, at} of strands) {
    const fine = at.flatMap((p, i) => i && Math.hypot(...p.map((x, k) => x - at[i - 1][k])) > .3 ? [lerp(at[i - 1], p, .5), p] : [p]);
    for (let i = 0; i < fine.length - 1; i += 2) {
      const cut = fine.slice(i, i + 3), d = list => list.map((p, k) => (k ? "L" : "M") + p[0].toFixed(2) + " " + p[1].toFixed(2)).join("");
      bits.push([cut.reduce((s, p) => s + p[2], 0) / cut.length, `<path class="case" d="${d(cut)}"/><path class="${ink}" d="${d(fine.slice(Math.max(0, i - 1), i + 4))}"/>`]);
    }
  }
  bits.sort((a, b) => a[0] - b[0]);
  return `<svg class="knot" viewBox="${[x0, y0, x1 - x0, y1 - y0].map(x => x.toFixed(2)).join(" ")}" role="img" aria-label="${label}">${bits.map(b => b[1]).join("")}</svg>`;
}
