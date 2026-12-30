// Knots as curves in space: the line grows along its loose path, step by step, and then the loose shape closes into the tight one.
// The same curves make the drawings (draw) and the 3D (knot3d.js). x: the hook is at 0, the rod to the left. y goes down, z towards you.

const {sin, cos, PI, hypot, max, min, floor} = Math;
const lerp = (a, b, f) => a.map((x, i) => x + (b[i] - x) * f), smooth = f => f * f * (3 - 2 * f);
/** A smooth curve through the points (Catmull-Rom). */
function curve(points, per = 12) {
  const out = [], p = [points[0], ...points, points.at(-1)];
  for (let i = 1; i < p.length - 2; i++) for (let k = 0; k < per; k++) {
    const t = k / per, [a, b, c, d] = p.slice(i - 1, i + 3);
    out.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  return [...out, points.at(-1)];
}
const c = (...points) => curve(points);
/** Turns round a line from x0 to x1. Starts above it (side 1) or below it (-1), going behind first (way 1) or in front (-1). */
const coil = (x0, x1, turns, r, y = 0, side = 1, way = 1) => Array.from({length: turns * 14 + 1}, (_, i) => { const f = i / (turns * 14), a = f * turns * 2 * PI; return [x0 + (x1 - x0) * f, y - side * r * cos(a), -way * r * sin(a)]; });
const lengths = path => { let s = 0; return path.map((p, i) => s += i ? hypot(...p.map((x, k) => x - path[i - 1][k])) : 0); };
/** `n` points at equal distances. */
function even(path, n) {
  const s = lengths(path), all = s.at(-1); let i = 0;
  return Array.from({length: n}, (_, k) => { const d = all * k / (n - 1); while (i < path.length - 2 && s[i + 1] < d) i++; return lerp(path[i], path[i + 1], min(1, (d - s[i]) / (s[i + 1] - s[i] || 1))); });
}
const upTo = (path, f) => path.map((_, i) => { const x = i * f, k = min(path.length - 2, floor(x)); return lerp(path[k], path[k + 1], x - k); });

const steel = at => ({ink: "steel", r: .1, at}), ring = steel(Array.from({length: 33}, (_, i) => [.34 * cos(i * PI / 16), .34 * sin(i * PI / 16), 0]));
const hook = [ring, steel(c([.34, 0, 0], [1.6, 0, 0], [2.6, .05, 0], [3.1, .6, 0], [2.6, 1.15, 0], [1.9, 1, 0]))];
const down = [ring, steel(c([0, .34, 0], [0, 1.5, 0], [.05, 2.1, 0], [.55, 2.5, 0], [1.05, 2.1, 0], [.95, 1.6, 0]))];
const long = [ring, steel(c([.34, 0, 0], [2, 0, 0], [4, 0, 0], [4.9, -.15, 0], [5.3, -.8, 0], [4.8, -1.4, 0], [4.1, -1.2, 0]))];
const spool = [{ink: "steel", r: 1.5, at: [[2.2, .25, -.8], [2.2, .25, .55]]}, {ink: "steel", r: 1.95, at: [[2.2, .25, -1], [2.2, .25, -.8]]}];
const eye = [.12, .12, -.25], rod = {ink: "main", loose: [c([-10, 0, 0], [-2, 0, 0], [-.9, 0, .15], [-.35, 0, .32], [0, 0, .15], eye)], from: 1, grow: []};
const around = a => [2.2 + 1.62 * cos(a * PI / 180), .25 + 1.62 * sin(a * PI / 180), 0], slide = (path, dx) => path.map(([x, y, z]) => [x + dx, y, z]);

// Double uni: each line goes round both, one below and one above
const uniA = [c([4.1 - .7, 0, 0], [4.1, .5, .1], [3.4, 1.2, .2], [1.6, 1.2, .25], [.7, .6, .55], [.9, -.68, 0]), coil(.9, 2.9, 5, .5, -.18), c([2.9, -.68, 0], [3.2, -.6, .4], [3.6, -1.3, .5])];
const uniB = [c([-3.4, -.36, 0], [-4.1, -.86, .1], [-3.4, -1.56, .2], [-1.6, -1.56, .25], [-.7, -.96, .55], [-.9, .32, 0]), coil(-.9, -2.9, 5, .5, -.18, -1), c([-2.9, .32, 0], [-3.2, .24, .4], [-3.6, .95, .5])];
const shutA = [c([2.35, 0, 0], [2.6, .2, .05], [2.3, .36, .1], [1.5, .36, .15], [1.2, .1, .45], [1.3, -.41, 0]), coil(1.3, 2.3, 5, .3, -.11), c([2.3, -.41, 0], [2.45, -.3, .3], [2.8, -.8, .3])];
const shutB = [c([-2.35, -.22, 0], [-2.6, -.42, .05], [-2.3, -.58, .1], [-1.5, -.58, .15], [-1.2, -.32, .45], [-1.3, .19, 0]), coil(-1.3, -2.3, 5, .3, -.11, -1), c([-2.3, .19, 0], [-2.45, .08, .3], [-2.8, .58, .3])];

const TMF = "https://www.takemefishing.org/how-to-fish/how-tie-fishing-knots/";
/** still: hook or spool. Each line has its `loose` parts, `grow` (how many parts show after each step) and `poses` (the same parts while it closes).
    `twin` is a doubled line, given by its middle; `loop` is its end. `ends`: the pose reached by each step after the growing ones. */
export const KNOTS = [
  {id: "clinch", group: "Anzol, girador ou isca", name: "Clinch melhorado", use: "Para linha de nylon. É o primeiro a aprender.", video: "nó clinch melhorado pesca", first: true,
    src: ["Take Me Fishing", "https://www.takemefishing.org/blog/april-2018/improved-clinch-knot-fishing-knot-tying-steps/"],
    say: ["Passe a ponta pelo olho do anzol, com sobra de um palmo.", "Dê 5 voltas com a ponta em torno da linha. Deixe um vão junto ao olho.", "Volte com a ponta pelo vão, e depois por dentro da laçada grande que se formou.", "Molhe com saliva, puxe a linha devagar até fechar e corte a sobra."],
    still: hook, lines: [rod, {ink: "end", grow: [1, 2, 3], loose: [c(eye, [-.2, .62, -.2], [-.8, .35, -.1], [-1.2, -.3, 0]), coil(-1.2, -4.4, 5, .3), c([-4.4, -.3, 0], [-4.9, .6, .3], [-3.6, 1.35, .35], [-1.4, 1.1, .4], [-.55, .25, .1], [-.6, -.6, -.35], [-1.3, -1.1, -.3], [-2.4, -.2, -.7], [-2.7, 1, -.2], [-2.8, 1.35, .1], [-3, 2.1, .4])],
      poses: [[c(eye, [-.1, .35, -.1], [-.4, -.28, 0]), coil(-.4, -1.45, 5, .27), c([-1.45, -.27, 0], [-1.62, .1, .33], [-1.3, .42, .3], [-.6, .45, .25], [-.28, .2, .35], [-.3, -.35, .35], [-.75, -.85, .25])]]}]},
  {id: "palomar", group: "Anzol, girador ou isca", name: "Palomar", use: "Forte e difícil de errar. Bom também para linha trançada.", video: "nó palomar pesca", first: true, src: ["Take Me Fishing", TMF + "how-to-tie-a-palomar-knot/"],
    say: ["Dobre um palmo de linha e passe a dobra pelo olho do anzol.", "Com a linha dobrada, dê um nó simples, sem apertar.", "Passe o anzol inteiro por dentro da dobra que sobrou.", "Molhe, puxe as duas linhas juntas até fechar no olho e corte a sobra."],
    still: down, ends: [3, 4], lines: [{twin: [[-10, 0, 0], [-4, 0, 0], [-.6, 0, .34], [.05, -.03, .05], [.6, -.6, -.2], [-.2, -1.4, 0], [-2.2, -1.4, 0], [-3.5, -.7, .4], [-3.4, .5, .45], [-2.6, .9, 0], [-1.9, .3, -.45], [-1.8, -.7, -.3], [-1.75, -1.5, .5], [-1.6, -2.05, .5]], cut: -4.6, from: 1.2, grow: [4, 13], poses: [
      {loop: [[-.8, -1.95, .5], [.6, -1.6, .6], [1.5, -.6, .7], [1.6, 1.4, .7], [.9, 3, .7], [-.6, 3.1, .7], [.3, 3.6, .8], [1.7, 3.1, .8], [2.1, 1, .8], [1.6, -1.4, .8], [-.9, -2.35, .6]]},
      {loop: [[-.8, -1.95, .4], [.6, -1.6, -.2], [1.5, -.6, -.5], [1.6, 1.4, -.6], [.9, 3, -.6], [-.6, 3.1, 0], [.3, 3.6, .7], [1.7, 3.1, .8], [2.1, 1, .8], [1.6, -1.4, .8], [-.9, -2.35, .6]]},
      {loop: [[-.8, -1.95, .3], [.4, -1.5, -.4], [1, -.6, -.45], [.75, .45, -.5], [0, .85, -.5], [-.85, 1.1, 0], [0, 1.35, .5], [1.1, .8, .5], [1.5, -.6, .5], [.7, -1.9, .5], [-.9, -2.35, .5]]},
      {mid: [[-10, 0, 0], [-3, 0, 0], [-1.2, 0, .12], [-.35, 0, .36], [.1, .05, -.1], [.35, -.35, 0], [-.2, -.55, .2], [-.9, -.45, .3], [-1.25, .1, .4], [-.95, .45, .1], [-.7, .1, -.35], [-.65, -.35, -.2], [-.5, -.5, .35]], gap: .09, cut: -1.9,
        loop: [[-.15, -.72, .15], [.3, -.62, -.35], [.5, -.1, -.4], [.4, .4, -.35], [0, .5, -.35], [-.42, .5, 0], [0, .62, .35], [.45, .5, .4], [.62, -.1, .5], [.35, -.78, .55], [-.35, -.85, .5]]}]}]},
  {id: "uni", group: "Anzol, girador ou isca", name: "Único (uni)", use: "Serve para quase tudo, e é a base de outros dois desta lista.", video: "nó único uni pesca", first: true, src: ["NetKnots", "https://www.netknots.com/fishing_knots/uni-knot"],
    say: ["Passe a ponta pelo olho e volte com ela ao lado da linha.", "Dobre a ponta para trás, formando uma laçada por cima das duas linhas.", "Dê 5 ou 6 voltas por dentro da laçada, abraçando as duas linhas.", "Molhe, aperte puxando a ponta, depois deslize o nó até o olho e corte a sobra."],
    still: hook, lines: [rod, {ink: "end", grow: [1, 2, 4], loose: [c(eye, [-.4, .5, -.1], [-2, .5, 0], [-4.4, .5, 0]), c([-4.4, .5, 0], [-5.1, 1, .1], [-4.4, 1.6, .2], [-2.4, 1.5, .2], [-1.1, .9, .45], [-1.3, -.27, 0]), coil(-1.3, -3.7, 5, .52, .25), c([-3.7, -.27, 0], [-4, -.2, .4], [-4.6, -.9, .4])],
      poses: [[c(eye, [-.2, .25, -.1], [-.6, .16, 0], [-1.6, .16, 0]), c([-1.6, .16, 0], [-1.8, .35, .1], [-1.5, .5, .15], [-.7, .48, .2], [-.4, .2, .4], [-.5, -.22, 0]), coil(-.5, -1.5, 5, .3, .08), c([-1.5, -.22, 0], [-1.7, -.2, .3], [-2.1, -.75, .3])]]}]},
  {id: "snell", group: "Anzol, girador ou isca", name: "Empate (snell)", use: "Amarra na haste, e a linha puxa o anzol em linha reta. Bom com isca natural e peixe forte.", video: "como empatar anzol nó snell", src: ["The Knots Manual", "https://www.theknotsmanual.com/knots/fishing-knots/snell-knot/"],
    say: ["Passe a ponta pelo olho e encoste a linha na haste.", "Dobre a ponta para trás, formando uma laçada sobre a haste.", "Dê 5 ou 6 voltas por dentro da laçada, abraçando a haste e a linha.", "Molhe, puxe a ponta e depois a linha, com as voltas lado a lado. Corte a sobra."],
    still: long, lines: [{...rod, loose: [c([-10, -.3, .3], [-2, -.3, .3], [-.4, -.25, .3], [0, 0, .2], eye)]}, {ink: "end", grow: [1, 2, 4], loose: [c(eye, [.6, .24, -.05], [2, .24, 0], [3.1, .24, 0]), c([3.1, .24, 0], [3.8, .6, .1], [3.3, 1.4, .2], [1.6, 1.5, .25], [.75, .8, .55], [.95, -.38, 0]), coil(.95, 2.9, 6, .5, .12), c([2.9, -.38, 0], [3.1, -.3, .4], [3.6, -.95, .5])],
      poses: [[c(eye, [.5, .22, -.05], [1.2, .22, 0], [2, .22, 0]), c([2, .22, 0], [2.2, .4, .1], [1.9, .55, .15], [1, .55, .2], [.62, .25, .42], [.7, -.22, 0]), coil(.7, 1.9, 6, .32, .1), c([1.9, -.22, 0], [2.05, -.2, .3], [2.5, -.7, .35])]]}]},
  {id: "laco", group: "Laçadas", name: "Laço sem aperto", use: "Deixa a isca artificial solta numa laçada, com ação mais viva. Não corre.", video: "nó loop isca artificial non slip rapala", src: ["Take Me Fishing", TMF + "how-to-tie-the-non-slip-loop-knot/"],
    say: ["Dê um nó simples, frouxo, a um palmo da ponta. Passe a ponta pelo olho da isca.", "Volte com a ponta por dentro do nó frouxo, pelo mesmo lado por onde ela saiu.", "Dê 5 voltas em torno da linha e volte por dentro do nó frouxo.", "Molhe, acerte o tamanho da laçada e puxe a linha e a ponta até fechar."],
    still: hook, lines: [{ink: "main", from: 1, grow: [4, 4, 4], loose: [c([-12, 0, 0], [-6, 0, 0], [-4, 0, 0], [-2.3, 0, 0]), c([-2.3, 0, 0], [-1.7, -.5, 0], [-2.3, -1.25, .1], [-3.4, -1.15, .35], [-3.8, -.3, .45], [-3.6, .3, 0]), coil(-3.6, -3, 1, .3, 0, -1), c([-3, .3, 0], [-2.3, .55, .1], [-1, .25, .15], [-.3, .05, .2], [0, 0, .2], eye)],
      poses: [[c([-12, 0, 0], [-6, 0, 0], [-4, 0, 0], [-2.6, 0, 0]), c([-2.6, 0, 0], [-2.15, -.2, 0], [-2.45, -.5, .1], [-2.9, -.42, .3], [-3.02, -.05, .32], [-2.9, .26, 0]), coil(-2.9, -2.6, 1, .26, 0, -1), c([-2.6, .26, 0], [-2.2, .1, .1], [-1.3, -.55, .1], [-.4, -.45, .15], [0, 0, .2], eye)]]},
    {ink: "end", grow: [0, 1, 3], loose: [c(eye, [-.3, .9, 0], [-1.4, 1.15, .4], [-2.1, .4, .6], [-2.4, -.3, .5], [-2.7, -.6, 0], [-3.2, -.62, -.4], [-4, -.55, -.45], [-4.4, -.3, 0]), coil(-4.4, -6.2, 5, .3, 0, 1, -1), c([-6.2, -.3, 0], [-6.4, -.75, -.2], [-5.6, -1, -.5], [-4.2, -.95, -.55], [-3.3, -.88, -.4], [-2.75, -.88, 0], [-2.2, -.85, .45], [-1.6, -1, .5], [-.9, -1.4, .5])],
      poses: [[c(eye, [-.2, .45, -.1], [-1.2, .6, 0], [-2, .35, .25], [-2.3, 0, .4], [-2.55, -.3, .1], [-2.8, -.3, -.3], [-3.05, -.28, -.25], [-3.15, -.25, 0]), coil(-3.15, -4.2, 5, .25, 0, 1, -1), c([-4.2, -.25, 0], [-4.35, -.45, -.1], [-3.9, -.5, -.3], [-3.3, -.5, -.35], [-2.9, -.52, -.25], [-2.6, -.55, 0], [-2.4, -.62, .25], [-2.2, -.8, .3], [-2, -1.1, .3])]]}]},
  {id: "cirurgiao", group: "Laçadas", name: "Laçada dupla", use: "Faz uma laçada fixa na ponta da linha, para prender o chicote ou o girador.", video: "laçada dupla nó de cirurgião pesca", src: ["Orvis", "https://howtoflyfish.orvis.com/fly-fishing-knots/double-surgeon-s-loop-video"],
    say: ["Dobre um palmo da ponta da linha.", "Com a linha dobrada, dê um nó simples, sem apertar.", "Passe a dobra mais uma vez por dentro do nó.", "Molhe, puxe a laçada contra as duas linhas até fechar e corte a sobra."],
    still: [], lines: [{twin: [[-10, 0, 0], [-4.4, 0, 0], [-1.5, 0, 0], [.4, 0, 0], [1.2, -.6, 0], [.4, -1.6, .1], [-1.5, -1.55, .3], [-2.35, -.5, .75], ...coil(-2.1, -.3, 2, .55, 0, -1).filter((_, i) => i % 2 === 0), [.6, .95, .3], [2, .95, .3], [3.2, .95, .3]], cut: -3.9, from: 1.3, grow: [3, 15, 25], poses: [
      {mid: [[-10, 0, 0], [-4.4, 0, 0], [-2.5, 0, 0], [-1.2, 0, 0], [-.7, -.3, 0], [-1.1, -.75, .1], [-1.9, -.75, .3], [-2.4, -.2, .6], ...coil(-2.25, -1.15, 2, .42, 0, -1).filter((_, i) => i % 2 === 0), [-.7, .35, .15], [-.3, .15, .1], [0, .1, .1]], gap: .11, cut: -3.3, loop: [[1, .6, .1], [2.2, .7, .1], [2.9, .1, .1], [2.2, -.5, .1], [1, -.35, .1]]}]}]},
  {id: "uniduplo", group: "Emendar linhas", name: "Uni duplo", use: "Emenda duas linhas, também a trançada com o líder de nylon ou fluorcarbono.", video: "nó uni duplo emendar linha pesca", src: ["Salt Water Sportsman", "https://www.saltwatersportsman.com/important-fishing-knots/"],
    say: ["Ponha as duas linhas lado a lado, com as pontas em sentidos opostos.", "Com a primeira ponta, faça um nó único em torno das duas linhas: laçada e 5 voltas.", "Faça o mesmo com a outra ponta, do outro lado.", "Molhe e puxe cada ponta até fechar os dois nós.", "Puxe as duas linhas: os nós correm e se encontram. Corte as sobras."],
    still: [], lines: [{ink: "main", from: 0, grow: [1, 4, 4], loose: [c([-10, 0, 0], [0, 0, 0], [3.4, 0, 0]), ...uniA], poses: [[c([-10, 0, 0], [0, 0, 0], [2.35, 0, 0]), ...shutA], [c([-10, 0, 0], [0, 0, 0], [1.25, 0, 0]), ...shutA.map(p => slide(p, -1.1))]]},
      {ink: "end", from: 0, grow: [1, 1, 4], loose: [c([10, -.36, 0], [0, -.36, 0], [-3.4, -.36, 0]), ...uniB], poses: [[c([10, -.22, 0], [0, -.22, 0], [-2.35, -.22, 0]), ...shutB], [c([10, -.22, 0], [0, -.22, 0], [-1.25, -.22, 0]), ...shutB.map(p => slide(p, 1.1))]]}]},
  {id: "albright", group: "Emendar linhas", name: "Albright", use: "Emenda linhas de grossura bem diferente, como a trançada fina num líder grosso.", video: "nó albright pesca", src: ["Take Me Fishing", TMF + "how-to-tie-an-albright-knot/"],
    say: ["Dobre a ponta da linha grossa.", "Passe a linha fina por dentro da dobra e siga ao lado dela por um palmo.", "Enrole a fina de volta, 8 a 10 voltas sobre as três linhas, e saia pela dobra, do mesmo lado por onde entrou.", "Molhe, puxe devagar a linha fina e a grossa, com as voltas lado a lado, e corte as sobras."],
    still: [], lines: [{ink: "end", r: .13, from: 0, grow: [1, 1, 1], loose: [c([10, .27, 0], [2, .27, 0], [-2.4, .27, 0], [-3.1, .2, 0], [-3.35, 0, 0], [-3.1, -.2, 0], [-2.4, -.27, 0], [0, -.27, 0], [2.2, -.27, 0])],
      poses: [[c([10, .15, 0], [2, .15, 0], [-2.4, .15, 0], [-2.9, .16, 0], [-3.1, 0, 0], [-2.9, -.16, 0], [-2.4, -.15, 0], [-1, -.15, 0], [.2, -.2, 0])]]},
    {ink: "main", from: 0, grow: [0, 1, 3], loose: [c([-10, 0, -.45], [-5, 0, -.45], [-3.7, .05, -.4], [-2.95, .1, 0], [-2.3, .05, .3], [-1, 0, .32], [.5, 0, .32], [.95, -.35, .3], [.7, -.62, 0]), coil(.7, -2.5, 8, .62), c([-2.5, -.62, 0], [-2.75, -.55, .35], [-2.85, -.16, .3], [-2.95, -.1, -.1], [-3.5, -.5, -.45], [-4.4, -1, -.45])],
      poses: [[c([-10, 0, -.4], [-5, 0, -.4], [-3.5, .05, -.35], [-2.9, .08, 0], [-2.5, .04, .22], [-1.8, 0, .24], [-1, 0, .24], [-.75, -.2, .24], [-.85, -.42, 0]), coil(-.85, -2.5, 8, .42), c([-2.5, -.42, 0], [-2.7, -.38, .3], [-2.8, -.14, .25], [-2.88, -.08, -.1], [-3.15, -.4, -.4], [-3.5, -.85, -.4])]]}]},
  {id: "carretel", group: "Carretel", name: "Nó do carretel", use: "Prende a linha no carretel da carretilha ou do molinete, antes de encher.", video: "nó do carretel arbor pesca molinete", src: ["Take Me Fishing", "https://www.takemefishing.org/how-to-fish/fishing-knots-and-rigs/arbor-fishing-knot/"],
    say: ["Passe a ponta em volta do carretel.", "Com a ponta, dê um nó simples em torno da linha.", "Dê outro nó simples só na ponta: ele trava o primeiro.", "Molhe e puxe a linha: o nó corre até o carretel. Corte a sobra."],
    still: spool, lines: [{ink: "main", from: 1, grow: [1, 1, 1], loose: [c([-10, 0, 0], [-2, 0, 0], [-.4, -.08, 0], [.35, -.4, 0], around(215))], poses: [[c([-10, 0, 0], [-2, 0, 0], [-.4, 0, 0], [.35, -.35, 0], around(215))]]},
      {ink: "end", grow: [1, 4, 6], loose: [c(...[215, 250, 290, 330, 10, 50, 90, 125, 145].map(around), [.2, .72, 0], [-.5, .5, 0], [-2.4, .5, 0]), c([-2.4, .5, 0], [-3.1, 1, .1], [-2.5, 1.6, .2], [-1.4, 1.4, .25], [-.9, .8, .55], [-1.1, -.27, 0]), coil(-1.1, -1.7, 1, .52, .25), c([-1.7, -.27, 0], [-2.2, -.6, .3], [-3.2, -.95, .3], [-5.2, -.95, .3]), c([-5.2, -.95, .3], [-5.75, -1.4, .3], [-5.2, -1.95, .4], [-4.4, -1.75, .7], [-4.1, -1, .75], [-4.3, -.65, .3]), slide(coil(-4.3, -4.8, 1, .3, -.95, -1), 0).map(([x, y, z]) => [x, y, z + .3]).concat(c([-4.8, -.65, .3], [-5.3, -.35, .35], [-6, -.2, .35]))],
        poses: [[c(...[215, 250, 290, 330, 10, 50, 90, 125, 145].map(around), [.6, .75, 0], [.35, .4, 0], [-.35, .22, 0]), c([-.35, .22, 0], [-.6, .4, .1], [-.4, .6, .15], [-.05, .5, .2], [.1, .2, .35], [0, -.22, 0]), coil(0, -.2, 1, .3, .1), c([-.2, -.2, 0], [-.35, -.35, .2], [-.5, -.42, .25], [-.75, -.42, .25]), c([-.75, -.42, .25], [-.9, -.55, .25], [-.75, -.72, .3], [-.5, -.7, .45], [-.4, -.42, .5], [-.45, -.18, .25]), coil(-.45, -.65, 1, .22, -.42, -1).map(([x, y, z]) => [x, y, z + .25]).concat(c([-.65, -.2, .25], [-.85, -.35, .4], [-1.25, -.7, .4]))]]}]}
];

const CAP = 40, ready = new Map();
/** Prepares a knot once: the same number of points in every pose. */
function prepare(k) {
  if (ready.has(k.id)) return ready.get(k.id);
  const grows = k.lines[0].grow.length || k.lines.at(-1).grow.length, lines = k.lines.map(l => {
    if (l.twin) {
      const pose = (p, before) => ({mid: p.mid ? even(curve(p.mid), 420) : before.mid, gap: p.gap || before.gap, cut: p.cut ?? before.cut, loop: p.loop});
      const poses = [{mid: even(curve(l.twin), 420), gap: .13, cut: l.cut}];
      for (const p of l.poses) poses.push(pose(p, poses.at(-1)));
      const s = lengths(curve(l.twin)), at = n => s[Math.round(n * 12)] / s.at(-1);
      return {...l, poses, ends: [at(l.from), ...l.grow.map(at)], long: s.at(-1)};
    }
    const n = l.loose.map(p => max(24, min(160, p.length))), poses = [l.loose, ...(l.poses || [])].map(ps => ps.map((p, i) => even(p, n[i]))), s = lengths(l.loose.map(p => [lengths(p).at(-1)]).reduce((a, [x]) => [...a, [a.at(-1)[0] + x]], [[0]]));
    return {...l, poses, sums: s, long: s.at(-1)};
  });
  const ends = k.ends || Array.from({length: k.say.length - grows}, (_, i) => i + 1), done = {grows, ends, lines};
  ready.set(k.id, done);
  return done;
}

function twin(l, grown, pose, next, f) {
  const build = (p, share) => {
    const mid = share < 1 ? upTo(p.mid, share) : p.mid, way = i => { const a = mid[max(0, i - 2)], b = mid[min(mid.length - 1, i + 2)], d = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
    const side = s => mid.map((q, i) => { const [x, y] = way(i); return [q[0] - s * p.gap * y, q[1] + s * p.gap * x, q[2]]; }), A = side(1), all = side(-1), B = even(all.slice(max(0, min(all.length - 4, mid.findIndex(q => q[0] > p.cut)))), 420);
    const e = mid.at(-1), [x, y] = way(mid.length - 1), round = Array.from({length: CAP}, (_, i) => { const a = PI * i / (CAP - 1); return [e[0] - p.gap * y * cos(a) + p.gap * x * sin(a), e[1] + p.gap * x * cos(a) + p.gap * y * sin(a), e[2]]; });
    return [A, B, p.loop ? even(curve([A.at(-1), ...p.loop, B.at(-1)]), CAP * 3) : even(round, CAP * 3)];
  };
  const a = build(pose, grown), b = next && f ? build(next, 1) : null;
  return a.map((at, i) => ({ink: i ? "end" : "main", at: b ? at.map((p, j) => lerp(p, b[i][j], f)) : at}));
}

/** The lines at time t: 0 before the first step, 1 after it, and so on. Always the same number of points. */
export function strands(k, t) {
  const {grows, ends, lines} = prepare(k), g = min(t, grows), step = min(grows - 1, floor(g)), part = smooth(g - step), q = max(0, t - grows), i = min(ends.length - 1, floor(q)), from = i ? ends[i - 1] : 0, x = from + (ends[i] - from) * (ends[i] - from > 1 ? q - i : smooth(q - i)), pose = min(ends.at(-1), floor(x)), f = x - pose;
  return [...k.still, ...lines.flatMap(l => {
    if (l.twin) return twin(l, l.ends[step] + (l.ends[step + 1] - l.ends[step]) * part, l.poses[pose], l.poses[pose + 1], smooth(f));
    const at = n => l.sums[n ?? 0], a = at(step ? l.grow[step - 1] : l.from) ?? l.long, b = at(l.grow[step]) ?? l.long, shown = l.grow.length ? a + (b - a) * part : l.long;
    return l.poses[0].map((loose, n) => {
      const share = min(1, max(0, (shown - l.sums[n]) / (l.sums[n + 1] - l.sums[n]))), here = l.poses[min(pose, l.poses.length - 1)][n], next = l.poses[min(pose + 1, l.poses.length - 1)][n];
      return {ink: l.ink, r: l.r, hidden: share <= 0, at: share < 1 ? upTo(loose, share) : f ? here.map((p, j) => lerp(p, next[j], f)) : here};
    });
  })];
}

/** What to look at after a step: [middle x, middle y, width, height]. The end of the line matters; the long way to the rod does not. */
export function focus(k, step) {
  const all = strands(k, step), tight = step >= prepare(k).grows + 1 && step === k.say.length, near = p => p[0] > -7 && p[0] < 6.5, pts = [];
  if (all.every(s => s.hidden || s.ink !== "end")) for (const s of all) if (s.ink === "main") pts.push(...s.at.filter(p => p[0] > -4.6));
  const twoLines = k.lines.length > 1 && !k.still.length;
  for (const s of all) if (!s.hidden && (s.ink === "end" || s.ink === "steel" && !tight)) pts.push(...s.at.filter(near).flatMap(p => s.r > 1 ? [[p[0] - s.r, p[1] - s.r], [p[0] + s.r, p[1] + s.r]] : [p]));
  let x0 = min(...pts.map(p => p[0])), x1 = max(...pts.map(p => p[0])), y0 = min(...pts.map(p => p[1])), y1 = max(...pts.map(p => p[1]));
  if (twoLines) { const w = tight ? k.id === "albright" ? [-4, .6] : [-2.2, 2.2] : [-5, 4.8]; [x0, x1] = w; y0 = min(y0, -1.4); y1 = max(y1, 1); }
  const pad = tight ? .9 : .5; x0 -= pad + (tight ? .3 : .9); x1 += pad; y0 -= pad; y1 += pad;
  return [(x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0];
}

/** Seconds a step takes, by how much line moves. */
export const pace = (k, step) => { const {grows, lines} = prepare(k); if (step >= grows) return k.ends && step === grows ? 4.5 : 2.6;
  const moved = max(...lines.map(l => l.twin ? (l.ends[step + 1] - l.ends[step]) * l.long : l.grow.length ? (l.sums[l.grow[step]] - l.sums[step ? l.grow[step - 1] : l.from || 0]) : 0)); return max(1.8, min(6.5, moved * .3)); };

/** The knot after a step, as an SVG seen from the front. What is nearer is drawn later, so every crossing is right. */
export function draw(k, step) {
  const bits = [], [cx, cy, w, h] = focus(k, step);
  for (const s of strands(k, step)) {
    if (s.hidden) continue;
    if (s.r > 1) { bits.push([s.at[0][2] - 9, `<circle class="drum" cx="${s.at[0][0]}" cy="${s.at[0][1]}" r="${s.r}"/>`]); continue; }
    const at = s.at.filter(p => p[0] > cx - w && p[0] < cx + w);
    for (let i = 0; i < at.length - 1; i += 2) {
      const cut = at.slice(i, i + 3), d = list => list.map((p, n) => (n ? "L" : "M") + p[0].toFixed(2) + " " + p[1].toFixed(2)).join("");
      bits.push([cut.reduce((sum, p) => sum + p[2], 0) / cut.length, `<path class="case" d="${d(cut)}"/><path class="${s.ink}" d="${d(at.slice(max(0, i - 1), i + 4))}"/>`]);
    }
  }
  bits.sort((a, b) => a[0] - b[0]);
  return `<svg class="knot" viewBox="${[cx - w / 2, cy - h / 2, w, h].map(x => x.toFixed(2)).join(" ")}" role="img" aria-label="${k.say[step - 1]}">${bits.map(b => b[1]).join("")}</svg>`;
}
