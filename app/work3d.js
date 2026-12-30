// The water seen from the side: a bait being worked, with the rod, the line and the path it leaves. The moves are in work.js.
import {AXIS, kit, MODEL, ROLL} from "./bait3d.js";
import {play, rgb, stop} from "./stage3d.js";
import {film, WORK} from "./work.js";

const TOP = .3, DEEP = .92, SIZE = .37, BUTT = [1.34, .5], ROD = .74, {cos, sin, PI, min, max, abs} = Math;
// k: what the point belongs to, and the second it appears
const BAIT = 0, FIXED = 1, WORLD = 2, LINE = 3, POLE = 4, DOT = 5, RING = 6, DROP = 7, FLOAT = 8, FISH = 9;
const VERT = `attribute vec3 p, n, u, w, k; uniform mat4 view; uniform mat3 turn; uniform float t, now, cam, axis, roll, go, far, slack; uniform vec4 bait; uniform vec2 nose, tip, fish; varying vec3 N, C, W; varying float S;
void main() {
  vec3 q = p, m = n; C = u; S = w.x; float kind = k.x, age = now - k.y, c, s, a;
  if (kind < .5) {   // the bait: blades turn and skirts wave with the distance it swims
    a = far * 26. * w.z; c = cos(a); s = sin(a); q.yz = vec2(c * (q.y - axis) - s * q.z + axis, s * (q.y - axis) + c * q.z); m.yz = vec2(c * m.y - s * m.z, s * m.y + c * m.z);
    a = -p.x * 3.4 - far * 17. - t * .3; q.z += w.y * (.35 + 1.1 * go) * sin(a); m.x += n.z * w.y * 3.4 * cos(a);
    a = roll * min(1., go * 1.6) * sin(far * 24.); c = cos(a); s = sin(a); q.yz = vec2(c * q.y - s * q.z, s * q.y + c * q.z); m.yz = vec2(c * m.y - s * m.z, s * m.y + c * m.z);
    c = cos(bait.z); s = sin(bait.z); q.xy = vec2(c * q.x - s * q.y, s * q.x + c * q.y) * ${SIZE} + bait.xy; q.z *= ${SIZE}; m.xy = vec2(c * m.x - s * m.y, s * m.x + c * m.y);
  } else if (kind < 1.5) { if (w.x < -1.5) q.y += .012 * sin(q.x * 9. + t * .4) + .006 * sin(q.x * 21. - t * .3 + q.z * 4.); }
  else if (kind < 2.5) { q.x -= cam; q.x += w.y * sin(t * .22 + p.x * 3. + p.y * 2.); }
  else if (kind < 3.5) { q = vec3(mix(nose, tip, p.x), 0.); q.y = max(q.y - slack * 1.1 * p.x * (1. - p.x), min(nose.y - .015, q.y)); q.yz += p.yz; }
  else if (kind < 4.5) { vec2 d = tip - vec2(${BUTT}); q = vec3(vec2(${BUTT}) + d * p.x + vec2(-d.y, d.x) * p.y, p.z); }
  else if (kind < 5.5) { q = vec3(w.xy, 0.) + p * step(0., age) * (1. - smoothstep(5., 8., age)); q.x -= cam; S = 0.; }
  else if (kind < 6.5) { q = vec3(w.xy, 0.) + (p * age * .4 + n * .007 * max(0., 1. - age)) * step(0., age) * step(age, 1.); q.x -= cam; S = .3; }
  else if (kind < 7.5) { q = vec3(w.xy, 0.) + u * age - vec3(0., 2.6 * age * age, 0.) + p * .014 * step(0., age) * step(2.6 * age, u.y); q.x -= cam; C = vec3(.93, .98, 1.); S = .5; }
  else if (kind < 8.5) { q.x += bait.x; q.y += bait.y - (bait.y - ${TOP}) * .6; }
  else { q.z += w.y * sin(-p.x * 5. - t * 1.3 - far * 6.); q.xy += fish; }
  N = turn * m; W = vec3(q.x + cam, t * .3, q.z); gl_Position = view * vec4(turn * q, 1.);
}`;
const FRAG = `precision mediump float; varying vec3 N, C, W; varying float S;
void main() {
  if (S < -1.5) { gl_FragColor = vec4(C + .05 * sin(W.x * 17. + sin(W.z * 9. + W.y) * 2.), 1.); return; }   // the surface
  if (S < -.5) { float x = W.x; gl_FragColor = vec4(C * (1. + .07 * sin(x * 15. + 2. * sin(W.z * 5. + x * 2.)) + .04 * sin(x * 53. + W.z * 41.)), 1.); return; }   // sand and the water behind
  vec3 n = normalize(N); if (n.z < 0.) n = -n;
  vec3 L = normalize(vec3(.3, 1., .7)); float d = max(dot(n, L), 0.), h = pow(max(dot(n, normalize(L + vec3(0, 0, 1))), 0.), 8. + 40. * S);
  gl_FragColor = vec4(C * (.62 + .6 * d) + S * h, 1.);
}`;
const SAND = rgb("#c9b483"), WET = rgb("#8d8560"), WEED = [rgb("#3e7d4b"), rgb("#5c9a4a"), rgb("#2f6650")], LEAF = [rgb("#4f8f3a"), rgb("#6aa648"), rgb("#3f7a35")], ORANGE = rgb("#e8502f"), CREAM = rgb("#f4ecd6"), GREEN = rgb("#0b5f57"), FEED = rgb("#8b5a2f");
const some = n => { const x = sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }, height = y => TOP + y * (y < 0 ? DEEP : .62);
const noseOf = (id, x, y, a) => { const [nx, ny] = WORK[id].nose; return [x + (cos(a) * nx - sin(a) * ny) * SIZE, y + (sin(a) * nx + cos(a) * ny) * SIZE]; };

/** Everything in the scene, in one mesh that never changes: only the numbers given to the shader do. */
function scene(id, reelOf) {
  const k = kit(), marks = [], {scene: extra} = WORK[id], from = -2.2, to = reelOf.at(1e9).x + 1.8;
  const as = (kind, draw, time = 0) => { draw(); while (marks.length < k.v.length / 12) marks.push([kind, time]); };
  as(BAIT, () => MODEL[id](k));
  as(FIXED, () => {
    const flat = (at, ink, shine) => k.patch(24, 6, at, ink, {shine});
    flat((a, b) => [-3.6 + 7.2 * a, -.95 + (TOP + .95) * b, -1.15], (a, b) => [.05 + .27 * b, .24 + .44 * b, .31 + .41 * b], -1);
    flat((a, b) => [-3.6 + 7.2 * a, TOP, -1.15 * b], (a, b) => [.62 + .16 * b, .85 + .06 * b, .86 + .06 * b], -2);
    flat((a, b) => [-3.6 + 7.2 * a, height(-1) - .07, .4 - 1.55 * b], (a, b) => SAND.map((x, i) => x + (WET[i] - x) * b), -1);
    flat((a, b) => [-3.6 + 7.2 * a, height(-1) - .07 - .8 * b, .4], WET, -1);
  });
  as(WORLD, () => {
    for (let i = 0; from + i * .17 < to; i++) {   // weeds behind the bait, never in front of it
      const x = from + i * .17 + some(i) * .12, z = -1.05 + .75 * some(i + 50), tall = .12 + .3 * some(i + 90) * (extra === "plants" ? 1.7 : 1), ink = WEED[i % 3];
      k.patch(5, 2, (a, b) => [x + (b - .5) * .035 * (1.1 - a) + .05 * sin(a * 2 + i), height(-1) - .07 + tall * a, z], ink, {shine: .1, sway: a => a * a * .05});
      if (i % 5 === 2) k.blob([x + .06, height(-1) - .06, z + .2], [.05 + .05 * some(i), .035, .05], WET, {n: 5, m: 7, shine: .1});
    }
    const hole = reelOf.at(reelOf.ends[3]).x;
    if (extra === "plants") for (let i = 0; i < 95; i++) {   // water plants, with an opening where the bait stops
      const x = -1.9 + 4.2 * some(i), z = -.85 + 1.0 * some(i + 200), r = .05 + .045 * some(i + 300);
      if (abs(x - hole - .06) > .3) k.patch(3, 9, (a, b) => [x + r * a * cos(2 * PI * b), TOP + .02 + .012 * a, z + r * a * sin(2 * PI * b)], LEAF[i % 3], {shine: .15});
    }
    if (extra === "feed") for (let i = 0; i < 26; i++) k.blob([-1.5 + 2.6 * some(i), TOP + .008, -.8 + .95 * some(i + 70)], [.026, .022, .026], FEED, {n: 5, m: 7, shine: .1});
  });
  as(LINE, () => k.patch(28, 5, (a, b) => [a, .0055 * cos(2 * PI * b), .0055 * sin(2 * PI * b)], CREAM, {shine: .2}));
  as(POLE, () => k.patch(8, 8, (a, b) => { const r = .05 - .037 * a; return [a, r * cos(2 * PI * b), r * .6 * sin(2 * PI * b)]; }, GREEN, {shine: .5}));
  if (extra === "feed") as(FLOAT, () => {
    k.blob([.5, 0, 0], [.07, .075, .07], (a, b) => cos(2 * PI * b) > 0 ? ORANGE : CREAM, {n: 12, m: 16, shine: .6});
    k.line([.5, .06, 0], [.5, .2, 0], .012, GREEN); k.line([.43, -.01, 0], [.21, 0, 0], .005, CREAM);
  });
  as(FISH, () => {
    const back = rgb("#3d4a2c"), side = rgb("#8a8a52"), belly = rgb("#d9cf9f");
    k.tube(a => [-.72 * a, 0, 0], a => { const f = a < .3 ? .35 + .65 * sin(a / .3 * PI / 2) : .2 + .8 * (.5 + .5 * cos(PI * (a - .3) / .7)); return [.125 * f * min(1, (a * 30) ** .5), .07 * f * min(1, (a * 30) ** .5)]; }, (a, b) => { const y = cos(2 * PI * b); return y > .1 ? back : y > -.4 ? side : belly; }, {n: 26, m: 16, shine: .4, sway: a => .05 * a * a});
    k.patch(4, 6, (a, b) => [-.7 - .15 * a, (b - .5) * (.05 + .22 * a), 0], back, {shine: .1, sway: .06}); k.patch(6, 3, (a, b) => [-.3 - .28 * a, .1 - .03 * a + .07 * b * sin(PI * min(1, a + .25)), 0], back, {shine: .1, sway: .02});
    k.eyes(-.09, .035, .045, .017, rgb("#e8c94a"));
  });
  // The path: a dot every .07, shown once the bait has passed
  marks.forEach(m => { m[2] = 1; });   // from here on, every piece is put in its place
  let next = 0;
  reelOf.rows.forEach((r, i) => { if (r.air || r.far < next) return; next = r.far + .07; as(DOT, () => k.blob([0, 0, 0], [.014, .014, .014], ORANGE, {n: 4, m: 6}), i / 60 + .12); place(r.x, height(r.y)); });
  function place(x, y) { for (let i = k.v.length / 12 - 1; i >= 0 && marks[i][0] >= DOT && !marks[i][2]; i--) { k.v[i * 12 + 9] = x; k.v[i * 12 + 10] = y; marks[i][2] = 1; } }
  for (const s of reelOf.splashes) {
    const y = height(min(0, s.y)); if (s.y < -.05) continue;
    for (const late of [0, .18]) { as(RING, () => k.tube(a => [cos(2 * PI * a), 0, sin(2 * PI * a)], .01, CREAM, {n: 26, m: 4}), s.t + late); place(s.x, y); }
    for (let i = 0; i < 9; i++) { as(DROP, () => k.blob([0, 0, 0], [1, 1, 1], [.35 * cos(i * 2.4), .55 + .4 * some(i), .3 * sin(i * 2.4)], {n: 4, m: 5}), s.t); place(s.x + .15, y); }
  }
  const v = new Float32Array(marks.length * 15);
  marks.forEach(([kind, time], i) => { for (let j = 0; j < 12; j++) v[i * 15 + j] = k.v[i * 12 + j]; v[i * 15 + 12] = kind; v[i * 15 + 13] = time; });
  return {v, idx: new Uint16Array(k.idx)};
}
/** For the tests: every index must fit in 16 bits and every number must be finite. */
export const size = id => { const m = scene(id, film(WORK[id])); return {points: m.v.length / 15, whole: m.v.every(Number.isFinite)}; };

const HANDS = [["reel", "Recolher"], ["rod", "Vara"], ["still", "Esperar"]], HOLD = 1.1;
/** The bait worked step by step, like a knot. `still()` is the picture for phones without WebGL. */
export function workPlayer(id, {el, link, still}) {
  const work = WORK[id], steps = film(work), n = work.say.length, box = el("div.photo.scene", still()), text = el("p.say"), hands = HANDS.map(([key, label]) => [key, el("span", label)]);
  const button = (label, act, cls) => Object.assign(el("button" + cls, label), {type: "button", onclick: act}), bar = Object.assign(document.createElement("input"), {type: "range", min: 0, max: steps.long.toFixed(2), step: .01, value: 0, ariaLabel: "Avançar ou voltar o movimento"});
  let step = 1, t = 0, last = 0, held = false, playing = false, rest = 0;
  const show = i => { step = i; text.replaceChildren(el("b", `${i} de ${n}. `), work.say[i - 1]); next.textContent = i === n ? "De novo" : "Próximo passo"; back.disabled = i === 1; };
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const go = i => { show(i); held = false; rest = 0; t = calm() ? steps.ends[i] - .05 : steps.ends[i - 1]; tell(); };
  const tell = () => { bar.value = t; const now = playing ? steps.at(t).hand : ""; for (const [key, chip] of hands) chip.className = key === now ? "on" : ""; };
  const back = button("Voltar", () => go(max(1, step - 1)), ".alt"), next = button("Próximo passo", () => go(step === n ? 1 : step + 1), ".big");
  bar.oninput = () => { t = +bar.value; held = true; const i = max(1, steps.ends.findIndex(e => e >= t - 1e-6)); if (i !== step) show(min(n, i)); tell(); };
  text.setAttribute("aria-live", "polite");
  const root = el("div.player", box, el("div.hands", ...hands.map(h => h[1])), text, el("div.two", back, next), bar,
    el("p.note", "A linha de pontos é o caminho da isca. Desenho fora de escala: o tempo mostra só o ritmo. O passo se repete até você tocar em Próximo."),
    el("p.note", ...(work.src ? [work.unread ? "Baseado em resumo de " : "Baseado em ", link(...work.src), ". O que não está lá é orientação geral."] : ["Orientação geral, sem fonte local."])));
  show(1);
  return {root, open() {
    const toy = {vert: VERT, frag: FRAG, parts: ["p", "n", "u", "w", "k"], mesh: scene(id, steps), still: true, view: {yaw: -.12, pitch: work.scene ? .2 : .1, wide: .5},
      set(gl, at) { gl.uniform1f(at("axis"), AXIS[id] || 0); gl.uniform1f(at("roll"), ROLL[id] || 0); },
      move(gl, at) {
        const time = performance.now(), dt = min(.05, (time - last) / 1000), end = steps.ends[step] - .02; last = time;
        if (!held && !calm()) { if (t < end) t = min(end, t + dt); else if ((rest += dt) > HOLD) { rest = 0; t = steps.ends[step - 1]; } tell(); }
        const s = steps.at(t), x = s.x - s.cam, y = height(s.y) + (work.lift || 0), up = .08 + .38 * s.rod, tip = [BUTT[0] - ROD * cos(up), BUTT[1] + ROD * sin(up)];
        gl.uniform1f(at("now"), t); gl.uniform1f(at("cam"), s.cam); gl.uniform1f(at("go"), s.go); gl.uniform1f(at("far"), s.far); gl.uniform1f(at("slack"), s.slack);
        gl.uniform4f(at("bait"), x, y, s.lean, 0); gl.uniform2f(at("tip"), ...tip); gl.uniform2f(at("fish"), x + s.fx + .05, y + s.fy * DEEP);
        gl.uniform2f(at("nose"), ...(work.scene === "feed" ? [x + .5, y - (y - TOP) * .6 + .08] : noseOf(id, x, y, s.lean)));
      }};
    box.replaceChildren(); playing = true;
    if (!play(box, toy, () => { playing = false; box.replaceChildren(still()); tell(); })) { playing = false; box.replaceChildren(still()); return; }
    go(step);
  }, close() { if (playing) stop(); }};
}
