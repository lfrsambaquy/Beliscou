// Baits in 3D, built from tubes, blobs and sheets. Nose to the right, about 1.6 wide. Illustrations: colours and sizes vary a lot.
import {swim} from "./fish3d.js";
import {play, rgb} from "./stage3d.js";

// w: shine, how much it sways, how fast it spins round the wire
const VERT = `attribute vec3 p, n, u, w; uniform mat4 view; uniform mat3 turn; uniform float t, axis, roll; varying vec3 N, C, P; varying float S;
void main() {
  vec3 q = p, m = n; float a = t * w.z, c = cos(a), s = sin(a), k = -p.x * 3.4 - t;
  q.yz = vec2(c * (q.y - axis) - s * q.z + axis, s * (q.y - axis) + c * q.z); m.yz = vec2(c * m.y - s * m.z, s * m.y + c * m.z);
  q.z += w.y * sin(k); m.x += n.z * w.y * 3.4 * cos(k);
  a = roll * sin(t * 1.6); c = cos(a); s = sin(a);
  q.yz = vec2(c * q.y - s * q.z, s * q.y + c * q.z); m.yz = vec2(c * m.y - s * m.z, s * m.y + c * m.z);
  N = turn * m; C = u; S = w.x; P = turn * q; gl_Position = view * vec4(P, 1.);
}`;
const FRAG = `precision mediump float; varying vec3 N, C, P; varying float S;
void main() {
  vec3 n = normalize(N); if (n.z < 0.) n = -n;   // thin sheets show both faces
  vec3 L = normalize(vec3(.3, 1., .7)); float d = max(dot(n, L), 0.), h = pow(max(dot(n, normalize(L + vec3(0, 0, 1))), 0.), 8. + 40. * S), edge = pow(1. - n.z, 3.);
  gl_FragColor = vec4(C * (.58 + .6 * d) + S * h + S * edge * .25, 1.);
}`;

const {sin, cos, min, max, abs, PI, sqrt} = Math, mix = (a, b, f) => a.map((x, i) => x + (b[i] - x) * max(0, min(1, f)));
const lump = (x, y, z) => sin(x * 7 + y * 3) * sin(y * 8 + z * 5 + 1) + .5 * sin(x * 15 + z * 11 + 2) * sin(y * 17 + x * 4);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const less = (a, b) => a.map((x, i) => x - b[i]), unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
const STEEL = rgb("#9aa2a6"), DARK = rgb("#17191a"), RED = rgb("#c8281e"), WHITE = rgb("#f4f1e6"), GOLD = rgb("#d8a83a"), LEAD = rgb("#70767a");

/** What the models are made of. Every shape takes {shine, sway, spin}; sway may be a function of the position along it. */
export function kit() {
  const v = [], idx = [], num = (x, a) => typeof x === "function" ? x(a) : x || 0;
  /** at(a, b) is the point and ink(a, b) the colour, for a and b from 0 to 1. */
  const patch = (na, nb, at, ink, {shine = .25, sway = 0, spin = 0} = {}) => {
    const first = v.length / 12, E = .004;
    for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) {
      const a = i / na, b = j / nb, c = max(.01, min(.99, a)), d = max(E, min(1 - E, b));
      const n = unit(cross(less(at(c + E, b), at(c - E, b)), less(at(c, d + E), at(c, d - E))));
      v.push(...at(a, b), ...n, ...(typeof ink === "function" ? ink(a, b) : ink), shine, num(sway, a), spin);
      if (i < na && j < nb) { const k = first + i * (nb + 1) + j; idx.push(k, k + 1, k + nb + 1, k + 1, k + nb + 2, k + nb + 1); }
    }
  };
  const blob = ([x, y, z], [rx, ry, rz], ink, {rough = 1.3, ...o} = {}) => patch(o.n || 14, o.m || 16, (a, b) => {
    const px = cos(PI * a), r = sin(PI * a), py = r * cos(2 * PI * b), pz = r * sin(2 * PI * b), g = 1 + (o.bump || 0) * lump(px * rough + (o.seed || 0), py * rough, pz * rough);
    return [x + px * rx * g, y + py * ry * g, z + pz * rz * g];
  }, ink, o);
  /** Along path(a), with radius r(a): a number, or [height, thickness]. b = 0 is the top. */
  const tube = (path, r, ink, o = {}) => {
    const ref = o.ref || [0, 0, 1];
    patch(o.n || 24, o.m || 10, (a, b) => {
      const e = .002, t = unit(less(path(min(1, a + e)), path(max(0, a - e)))), up = unit(cross(t, ref)), out = cross(up, t).map(x => -x), c = path(a), R = num(r, a), [h, w] = Array.isArray(R) ? R : [R, R];
      return c.map((x, i) => x + up[i] * h * cos(2 * PI * b) + out[i] * w * sin(2 * PI * b));
    }, ink, o);
  };
  const line = (p, q, r, ink, o = {}) => tube(a => mix(p, q, a), r, ink, {n: 4, m: 6, ...o});
  const ring = (x, y, R = .035) => tube(a => [x + R * cos(2 * PI * a), y + R * sin(2 * PI * a), 0], R * .28, STEEL, {n: 16, m: 6, shine: .9});
  /** A hook with its eye at x, y. `rot` turns it round the shank: 0 points down, PI up. */
  const hook = (x, y, size, rot = 0, o = {}) => {
    const R = size * .24, c = cos(rot), s = sin(rot);
    tube(a => {
      const f = (a - .5) / .35 * PI, [px, d] = a < .5 ? [x - size * a * 2, 0] : a < .85 ? [x - size - R * sin(f), R * cos(f) - R] : [x - size + (a - .85) / .15 * R * 1.5, -2 * R];
      return [px, y + d * c, -d * s];
    }, a => size * .032 * min(1, (1.003 - a) * 14), o.ink || STEEL, {n: 44, m: 7, shine: .9, ref: [0, s, c], ...o});
    if (!o.bare) ring(x + size * .05, y, size * .06);
  };
  const treble = (x, y, size, o) => { ring(x + size * .08, y, size * .09); for (const r of [0, 2.1, 4.2]) hook(x, y, size, r, {bare: true, ...o}); };
  const eyes = (x, y, z, r, white = WHITE) => { for (const s of [1, -1]) { blob([x, y, s * z], [r, r, r * .5], white, {n: 8, m: 10, shine: .8}); blob([x + r * .1, y, s * (z + r * .3)], [r * .55, r * .55, r * .4], DARK, {n: 8, m: 8, shine: .9}); } };
  /** Many thin strands from one point: skirts, feathers, hackle. to(i, f) is the tip of strand i. */
  const strands = (n, from, to, ink, r = .008, sway = .05) => { for (let i = 0; i < n; i++) { const tip = to(i, i / n), mid = mix(from, tip, .5).map((x, k) => x + (k === 1 ? .02 : 0)); tube(a => mix(mix(from, mid, a * 2), tip, a * 2 - 1), a => r * (1.2 - a * .7), Array.isArray(ink[0]) ? ink[i % ink.length] : ink, {n: 6, m: 5, sway: a => a * sway}); } };
  /** A hard plug: body from x0 back by `len`, h and w at its widest. */
  const plug = ({x0 = .55, len = 1.05, h = .13, w = .09, y = 0, front = .5, ink, shine = .7, sway}) => tube(a => [x0 - len * a, y, 0],
    a => { const f = a < .35 ? front + (1 - front) * sin(a / .35 * PI / 2) : .16 + .84 * (.5 + .5 * cos(PI * (a - .35) / .65)), end = min(1, sqrt(max(0, (1 - a) * 16)), sqrt(max(0, a * 26))); return [h * f * end, w * f * end]; }, ink, {n: 48, m: 24, shine, sway});
  const lip = (x, y, size) => patch(6, 8, (a, b) => { const z = (b - .5) * 2, r = a * (1 - z * z * .25); return [x + size * r, y - size * .75 * r, z * size * (.28 + .22 * a)]; }, rgb("#c9dcdc"), {shine: .9});
  return {v, idx, patch, blob, tube, line, ring, hook, treble, eyes, strands, plug, lip};
}

/** Colours of a plug by height: b = 0 is the back, .5 the belly. */
const coat = (back, side, belly, more) => (a, b) => { const y = cos(2 * PI * b), c = y > .1 ? mix(side, back, (y - .1) / .45) : mix(side, belly, (-.15 - y) / .4); return more ? more(c, a, y) : c; };

/** The curve of a shrimp: straight, then the tail curls under. */
function curl(x, y, length, from, turn) {
  const pts = [[x, y, 0]], N = 120;
  for (let i = 1; i <= N; i++) { const a = i / N, f = PI + (a > from ? (a - from) / (1 - from) * turn : 0), [px, py] = pts[i - 1]; pts.push([px + cos(f) * length / N, py + sin(f) * length / N, 0]); }
  return a => { const k = min(N - 1e-6, max(0, a * N)), i = Math.floor(k); return mix(pts[i], pts[i + 1], k - i); };
}

export const MODEL = {
  minhoca(k) {
    const pale = rgb("#d99a86"), body = rgb("#a55a4a"), dark = rgb("#6f3a34"), path = a => [.72 - 1.42 * a, .15 * sin(a * 8.5 + .4), .1 * sin(a * 6)];
    k.tube(path, a => .058 * sqrt(max(0, min(1, a * 10, (1 - a) * 7))) * (1 + .045 * sin(a * 260) + (abs(a - .27) < .05 ? .16 : 0)),
      a => abs(a - .27) < .05 ? pale : mix(mix(body, dark, .5 - a * 2.5), dark, .22 + .22 * sin(a * 260)), {n: 190, m: 14, shine: .55, sway: a => .02 + .1 * a * a});
    k.hook(.42, .12, .5);
  },
  massa(k) {
    const crust = rgb("#c99b4e"), crumb = rgb("#ecd08c"), ink = (a, b) => mix(crust, crumb, .5 + .5 * sin(a * 31) * sin(b * 37));
    k.blob([-.05, -.02, 0], [.33, .31, .31], ink, {n: 40, m: 44, bump: .045, shine: .05});
    k.hook(.6, .02, .62);
    [[-.55, .1, .1], [-.5, -.25, -.1], [-.62, -.08, .16], [.15, -.42, .1], [-.3, .4, -.12], [-.72, .22, -.05]].forEach((c, i) => k.blob(c, [.035, .03, .032], i % 2 ? crust : crumb, {n: 8, m: 8, bump: .12, seed: i, sway: .05, shine: .05}));
  },
  milho(k) {
    const skin = rgb("#f2b51c"), tip = rgb("#f7e8b5");
    [[.24, .25], [-.02, -.18], [-.28, .2]].forEach(([x, lean], i) => k.patch(20, 22, (a, b) => {
      const s = a * 2 - 1, r = (1 - abs(s) ** 5) ** .5 * (.62 + .38 * min(1, a * 1.7)), top = a > .8 ? (a - .8) * .25 * cos(2 * PI * b) ** 2 : 0, y = s * .2 - top, px = r * .15 * cos(2 * PI * b), pz = r * .1 * sin(2 * PI * b);
      return [x + px * cos(lean) - y * sin(lean), y * cos(lean) + px * sin(lean), pz + (i - 1) * .02];
    }, a => mix(tip, skin, (a - .12) * 4), {shine: .55}));
    k.hook(.6, .02, .85);
  },
  racao(k) {
    const brown = rgb("#8b5a2f"), pale = rgb("#b58450");
    [[.02, 0, 0, .3, 1.5], [-.5, .22, .1, .9, 1], [.45, .28, -.15, 2.1, 1], [-.45, -.25, -.12, .1, 1], [.35, -.32, .12, 1.6, 1], [-.05, .4, .05, 2.7, 1]].forEach(([x, y, z, lean, size], i) => {
      const L = .11 * size, u = [cos(lean), sin(lean), 0];
      k.tube(a => [x + u[0] * L * (a * 2 - 1), y + u[1] * L * (a * 2 - 1), z], a => .1 * size * (1 - abs(a * 2 - 1) ** 9) ** .5, (a, b) => mix(brown, pale, .45 + .45 * sin(a * 23 + i) * sin(b * 29)), {n: 18, m: 18, shine: .05, sway: i ? .05 : 0});
    });
    k.hook(.4, .02, .5);
  },
  salsicha(k) {
    const skin = rgb("#c9543c"), cut = rgb("#e8a78f");
    k.tube(a => [.36 - .74 * a, -.05 + .12 * sin(PI * a), 0], a => .155 * (1 - abs(a * 2 - 1) ** 26) ** .5, (a, b) => a < .035 || a > .965 ? cut : mix(skin, cut, .12 + .1 * sin(b * 14)), {n: 44, m: 26, shine: .6});
    k.hook(.62, .04, .85);
  },
  figado(k) {
    const deep = rgb("#4a1210"), light = rgb("#8a2b22");
    k.blob([-.05, -.02, 0], [.42, .23, .15], (a, b) => mix(deep, light, .4 + .4 * sin(a * 11 + 2) * sin(b * 9)), {n: 40, m: 36, bump: .2, rough: .36, seed: 2, shine: .9, sway: .02});
    k.blob([-.32, -.13, .04], [.2, .13, .1], (a, b) => mix(deep, light, .3 + .3 * sin(a * 9 + b * 5)), {n: 24, m: 24, bump: .2, rough: .36, seed: 5, shine: .9, sway: .03});
    k.hook(.6, .04, .7);
  },
  camarao(k) {
    const shell = rgb("#d9a88c"), band = rgb("#b06a50"), pale = rgb("#f0d5c2"), path = curl(.5, .16, 1.3, .38, 2.3);
    k.tube(path, a => { const seg = a > .38 ? 1 - .1 * ((a - .38) * 9.7 % 1) : 1, r = a < .3 ? .06 + .09 * sin(a / .3 * PI / 2) : .15 * (1 - .68 * (a - .3) / .7); return [r * seg * min(1, sqrt(a * 40)), r * seg * .72 * min(1, sqrt(a * 40))]; },
      (a, b) => { const c = mix(shell, pale, .5 - .5 * cos(2 * PI * b)); return a > .38 && (a - .38) * 9.7 % 1 < .22 ? mix(c, band, .6) : c; }, {n: 110, m: 20, shine: .7});
    k.line([.5, .19, 0], [.74, .25, 0], a => .02 * (1.1 - a), band);
    k.eyes(.5, .2, .085, .032, DARK);
    for (const z of [1, -1]) {
      k.tube(a => [.54 + .22 * sin(a * PI) - 1.1 * a * a, .2 + .3 * sin(a * PI * .8), z * (.04 + .35 * a)], .006, band, {n: 24, m: 5, sway: a => a * .05});
      for (let i = 0; i < 5; i++) { const x = .4 - i * .075; k.tube(a => [x + .1 * a - .06 * sin(a * PI), .06 - .27 * a, z * (.05 + .09 * sin(a * PI))], a => .011 * (1.2 - a), pale, {n: 8, m: 5, sway: a => a * .05}); }
      for (let i = 0; i < 4; i++) { const p = path(.45 + i * .11), q = path(.47 + i * .11), d = unit(less(q, p)); k.tube(a => [p[0] + d[1] * -.02 - d[0] * .04 * a + d[1] * -.17 * a * -1, p[1] + d[0] * .17 * a, z * .05], a => .02 * (1.2 - a), pale, {n: 6, m: 5, sway: a => a * .06}); }
      const e = path(1), d = unit(less(e, path(.97)));
      for (const f of [0, .5]) k.patch(8, 6, (a, b) => { const w = (b - .5) * .1 * sin(min(1, a * 1.3 + .15) * PI * .8 + .3), out = z * (.02 + f * .2 * a); return [e[0] + d[0] * .22 * a - d[1] * w, e[1] + d[1] * .22 * a + d[0] * w, out]; }, a => mix(shell, band, a), {shine: .6});
    }
    k.hook(.3, .3, .42, 0);
  },
  corrupto(k) {
    const pale = rgb("#f3dcc6"), pink = rgb("#e9b59a"), gut = rgb("#d98a4a"), path = a => [.42 - 1.05 * a, .08 * sin(a * 4), 0];
    k.tube(path, a => { const head = a < .24, r = head ? .055 + .035 * sin(a / .24 * PI) : .075 * (1 - .15 * ((a - .24) * 8 % 1)) + .03 * sin((a - .24) / .76 * PI); return r * min(1, sqrt(a * 30), sqrt((1.001 - a) * 24)); },
      (a, b) => { const c = mix(pale, pink, (a - .24) * 8 % 1 < .2 ? .9 : .15); return a > .24 && cos(2 * PI * b) > .55 ? mix(c, gut, .55) : c; }, {n: 100, m: 18, shine: .6, sway: a => .05 * a});
    // One claw is much larger than the other
    k.tube(a => [.36 + .22 * a, -.02 - .06 * sin(a * 3), .08], .024, pale, {n: 10, m: 8, sway: .01});
    k.blob([.62, -.03, .08], [.12, .07, .035], pale, {n: 18, m: 16, shine: .6}); k.tube(a => [.7 + .16 * a, -.0 + .02 * sin(a * PI), .08], a => .02 * (1.15 - a), pink, {n: 8, m: 8}); k.tube(a => [.7 + .15 * a, -.07 - .02 * sin(a * PI) + .04 * a, .08], a => .018 * (1.15 - a), pink, {n: 8, m: 8});
    k.tube(a => [.36 + .24 * a, -.03, -.07 - .02 * sin(a * PI)], a => .017 * (1.2 - a), pale, {n: 10, m: 8});
    k.eyes(.42, .035, .02, .012, DARK);
    for (const z of [1, -1]) {
      for (let i = 0; i < 4; i++) { const x = .3 - i * .06; k.tube(a => [x + .05 * a, -.03 - .16 * a, z * (.04 + .08 * sin(a * PI))], a => .011 * (1.2 - a), pale, {n: 8, m: 5, sway: a => a * .05}); }
      k.tube(a => [.42 + .3 * a, .05 + .1 * sin(a * PI), z * (.02 + .12 * a)], .005, pink, {n: 12, m: 5, sway: a => a * .04});
      k.blob([-.68, -.06, z * .05], [.075, .012, .045], pink, {n: 10, m: 12, sway: .05});
    }
  },
  tatuira(k) {
    const back = rgb("#8f8c78"), light = rgb("#d6cfb8"), line = rgb("#5d5a4c");
    k.blob([0, .03, 0], [.4, .22, .23], (a, b) => { const c = mix(light, back, .5 + .7 * cos(2 * PI * b)); return a > .5 && (a - .5) * 13 % 1 < .16 || abs(a - .3) < .008 ? mix(c, line, .6) : mix(c, light, .25 + .25 * sin(a * 40) * sin(b * 50)); }, {n: 80, m: 34, shine: .75});
    k.eyes(.38, .1, .05, .018, DARK);
    for (const z of [1, -1]) {
      k.tube(a => [.36 + .24 * a, .05 + .08 * sin(a * PI), z * (.04 + .14 * a)], .009, light, {n: 12, m: 6, sway: a => a * .06});
      for (let i = 0; i < 4; i++) { const x = .26 - i * .1; k.tube(a => [x + .12 * sin(a * PI) - .1 * a, -.08 - .19 * a, z * (.14 + .07 * sin(a * PI))], a => .03 * (1.2 - a), light, {n: 10, m: 8, sway: a => a * .06}); }
    }
    k.patch(10, 8, (a, b) => [-.36 + .42 * a, -.05 - .16 * sin(a * PI / 1.6), (b - .5) * .16 * (1 - a * .7)], light, {shine: .6});
  },
  file(k) {
    const skin = rgb("#b9c6c9"), top = rgb("#5e7480"), meat = rgb("#eebcaa");
    k.tube(a => [.5 - 1.2 * a, .04 * sin(a * 7), .05 * sin(a * 5)], a => [.16 * (1 - .75 * a) * min(1, sqrt(a * 20), sqrt((1.001 - a) * 12)), .028 * min(1, sqrt((1.001 - a) * 12))],
      (a, b) => sin(2 * PI * b) > 0 ? mix(skin, top, cos(2 * PI * b) * 1.4) : mix(meat, WHITE, sin(a * 60) > .75 ? .5 : 0), {n: 90, m: 28, shine: .7, sway: a => .02 + .13 * a * a});
    k.hook(.55, .06, .45);
  },
  capim(k) {
    const dark = rgb("#3f7a2c"), pale = rgb("#9cc65a");
    [[.02, .3, .1], [-.12, .12, -.16], [.1, -.06, .2], [-.05, -.24, -.08], [.05, .05, 0]].forEach(([z, lift, out], i) => k.patch(40, 8, (a, b) => {
      const w = .075 * sin(min(1, a * 1.02 + .06) * PI) ** .6, s = b * 2 - 1;
      return [.42 - 1.15 * a, lift * a + .12 * sin(a * PI) - .3 * a * a * (i % 2) + abs(s) * w * .4, z * .3 + out * a + s * w];
    }, (a, b) => abs(b - .5) < .07 ? pale : mix(dark, pale, .25 + .2 * sin(b * 40)), {shine: .35, sway: a => a * .1}));
    k.hook(.6, .04, .5);
  },
  caramujo(k) {
    const shell = rgb("#8a5f33"), stripe = rgb("#4d321b"), pale = rgb("#d9b98a"), foot = rgb("#8d8069"), turns = 3.1;
    k.tube(a => { const f = a * turns * 2 * PI - .9, r = .012 + .235 * a ** 1.7; return [-.06 + r * cos(f), .1 + r * sin(f), .15 * (1 - a)]; }, a => .015 + .125 * a ** 1.5,
      (a, b) => mix(mix(shell, pale, .5 + .5 * sin(b * 2 * PI + 1)), stripe, abs(sin(b * 9)) > .93 ? .8 : a * 60 % 1 < .15 ? .35 : 0), {n: 190, m: 20, shine: .8});
    k.blob([-.02, -.24, 0], [.44, .07, .13], (a, b) => mix(foot, pale, .25 + .25 * sin(a * 40) * sin(b * 30)), {n: 30, m: 22, shine: .7});
    k.blob([.36, -.17, 0], [.13, .09, .08], foot, {n: 18, m: 18, shine: .7});
    for (const z of [1, -1]) k.tube(a => [.42 + .16 * a, -.12 + .15 * a, z * (.04 + .06 * a)], a => .016 * (1.2 - .5 * a), foot, {n: 10, m: 8, sway: a => a * .04});
  },

  spinner(k) {
    k.line([.62, 0, 0], [-.3, 0, 0], .009, STEEL, {shine: .9}); k.ring(.66, 0, .045);
    k.patch(24, 16, (a, b) => { const s = b * 2 - 1, w = .115 * sin(PI * min(1, a * .92 + .06)) ** .6, dip = .05 * (1 - s * s) * sin(PI * a); return [.44 - .5 * a, .03 + .2 * a + dip, s * w]; }, (a, b) => mix(GOLD, WHITE, .25 + .2 * cos(b * 6)), {shine: 1, spin: 1.7});
    k.tube(a => [.44 + .03 * cos(a * 5), .03 * sin(a * 5), 0], .008, STEEL, {n: 10, m: 6, spin: 1.7});
    k.blob([.3, 0, 0], [.045, .045, .045], RED, {shine: .9});
    k.tube(a => [.24 - .4 * a, 0, 0], a => .058 * (1 - .45 * a) * min(1, sqrt(a * 30), sqrt((1.001 - a) * 30)), a => a * 7 % 1 < .3 ? DARK : GOLD, {n: 60, m: 18, shine: .9});
    k.treble(-.28, 0, .26);
    k.strands(16, [-.3, 0, 0], (i, f) => [-.7 - .06 * (i % 3), .09 * cos(f * 2 * PI), .09 * sin(f * 2 * PI)], [RED, rgb("#e05a3a")], .011);
  },
  colher(k) {
    const at = lift => (a, b) => { const s = b * 2 - 1, w = .19 * sin(PI * (.06 + .9 * a)) ** .75 * (.72 + .4 * a), dip = .09 * (1 - s * s) * sin(PI * a); return [.46 - .92 * a, s * w, .1 * sin(a * PI * 2) - dip + lift]; };
    k.patch(40, 20, at(.006), (a, b) => mix(STEEL, WHITE, .4 + .2 * sin(a * 9)), {shine: 1});
    k.patch(40, 20, at(-.006), (a, b) => (a + b * .35) * 2.2 % 1 < .5 ? RED : WHITE, {shine: .8});
    k.ring(.5, 0, .05); k.ring(-.49, 0, .045); k.treble(-.55, 0, .24);
  },
  spinnerbait(k) {
    const up = .27, lime = rgb("#c9dd2f"), white = rgb("#f1f2e4");
    k.tube(a => a < .5 ? mix([-.32, up, 0], [.52, .02, 0], a * 2) : mix([.52, .02, 0], [.16, -.17, 0], a * 2 - 1), .009, STEEL, {n: 40, m: 6, shine: .9});
    k.ring(.54, .02, .035);
    const blade = (x, size, ink, turn) => k.patch(20, 14, (a, b) => { const s = b * 2 - 1, w = size * .36 * sin(PI * min(1, a * .92 + .06)) ** .6; return [x - size * .95 * a, up + turn * (size * .32 * a + .035 * (1 - s * s) * sin(PI * a)), s * w]; }, ink, {shine: 1, spin: 1.9});
    blade(-.32, .4, mix(STEEL, WHITE, .5), 1); blade(-.02, .24, GOLD, -1); k.blob([-.3, up, 0], [.02, .02, .02], STEEL, {n: 8, m: 8, shine: .9});
    k.hook(.16, -.17, .6, PI, {bare: true});
    k.blob([.13, -.17, 0], [.12, .075, .065], (a, b) => mix(lime, white, .5 - .9 * cos(2 * PI * b)), {n: 20, m: 20, shine: .8}); k.eyes(.17, -.155, .058, .026);
    k.strands(34, [.02, -.17, 0], (i, f) => [-.52 - .08 * (i % 4), -.2 + .16 * cos(f * 6 * PI) * (.6 + .1 * (i % 5)), .16 * sin(f * 6 * PI) * (.6 + .1 * (i % 5))], [lime, white, rgb("#a9c51f")], .011, .08);
  },
  crankbait(k) {
    const bars = (c, a, y) => a > .28 && a < .9 && a * 8 % 1 < .28 && y > -.45 ? mix(c, DARK, .65) : a < .05 ? mix(c, RED, .4) : c;
    k.plug({x0: .4, len: .78, h: .21, w: .14, front: .45, ink: coat(rgb("#2f5d34"), rgb("#d9c33a"), rgb("#e8682a"), bars)});
    k.lip(.3, -.1, .3); k.eyes(.27, .06, .105, .04); k.ring(.43, 0, .03);
    k.treble(.02, -.24, .19); k.treble(-.42, 0, .19);
  },
  minnow(k) {
    k.plug({x0: .6, len: 1.12, h: .115, w: .08, front: .42, ink: coat(rgb("#24506e"), rgb("#cfd8da"), rgb("#f7f5ec"), (c, a, y) => abs(y - .12) < .07 && a > .2 ? mix(c, rgb("#5fa3c4"), .7) : sin(a * 150) * sin(y * 24) > .55 ? mix(c, STEEL, .5) : c), shine: .95});
    k.lip(.53, -.04, .19); k.eyes(.46, .025, .056, .032, rgb("#f0d24a")); k.ring(.63, 0, .028);
    k.treble(.18, -.14, .18); k.treble(-.18, -.12, .18); k.treble(-.56, 0, .18);
  },
  popper(k) {
    k.plug({x0: .45, len: .92, h: .17, w: .15, front: .98, ink: (a, b) => a < .3 ? RED : mix(WHITE, STEEL, max(0, cos(2 * PI * b)) * .25)});
    k.patch(10, 26, (a, b) => { const r = a * .168; return [.452 - .09 * (1 - a * a), r * cos(2 * PI * b), r * .9 * sin(2 * PI * b)]; }, rgb("#8f1a13"), {shine: .7});
    k.eyes(.27, .07, .13, .04, rgb("#f0d24a")); k.ring(.4, -.02, .03);
    k.treble(.0, -.19, .19); k.treble(-.5, 0, .19);
    k.strands(16, [-.5, 0, 0], (i, f) => [-.78 - .05 * (i % 3), .07 * cos(f * 2 * PI), .07 * sin(f * 2 * PI)], [WHITE, RED], .01);
  },
  sapo(k) {
    const green = rgb("#5c8a2c"), dark = rgb("#2c4718"), cream = rgb("#eee3a8");
    k.tube(a => [.5 - .72 * a, .02, 0], a => { const f = min(1, sqrt(a * 5)) * min(1, sqrt((1.001 - a) * 6)); return [.15 * f, .2 * f]; },
      (a, b) => { const y = cos(2 * PI * b), spot = sin(a * 24) * sin(b * 31 + 1) > .5; return y > -.15 ? (spot ? dark : green) : cream; }, {n: 56, m: 40, shine: .55});
    for (const z of [1, -1]) { k.blob([.3, .15, z * .1], [.055, .055, .05], green, {n: 14, m: 14}); k.blob([.325, .165, z * .125], [.034, .036, .034], rgb("#f0d24a"), {n: 10, m: 12, shine: .9}); k.blob([.345, .168, z * .143], [.02, .024, .02], DARK, {n: 8, m: 8, shine: .9}); }
    for (const z of [1, -1]) k.strands(15, [-.2, 0, z * .1], (i, f) => [-.66 - .06 * (i % 3), -.06 + .1 * sin(f * 9), z * (.17 + .13 * f)], [green, cream, dark], .013, .1);
    for (const r of [PI - .5, PI + .5]) k.hook(.12, .02, .46, r, {bare: true, ink: rgb("#565c60")});
    k.ring(.53, .01, .03);
  },
  silicone(k) {
    const body = rgb("#5b2a78"), glitter = rgb("#c56be0"), ink = (a, b) => sin(a * 190) * sin(b * 47) > .72 ? glitter : body;
    k.tube(a => [.62 - .88 * a, .07 * sin(a * 6), 0], a => .06 * min(1, sqrt(a * 14)) * (1 + (a < .75 ? .1 * sin(a * 150) : 0)) * (1 - .35 * max(0, a - .6)), ink, {n: 150, m: 16, shine: .7, sway: a => .05 * a});
    k.tube(a => { const f = -.6 + a * 4.4, r = .2 * (1 - .45 * a); return [-.26 - .16 * sin(min(PI / 2, a * 3)) - r * sin(f + .6) * .9, -.02 + r * (cos(f + .6) - 1) * .95, 0]; }, a => [.055 * (1 - .55 * a), .009], ink, {n: 60, m: 12, shine: .7, sway: a => .05 + .16 * a});
    k.hook(.5, .06, .42);
  },
  shad(k) {
    k.hook(.34, .05, .52, PI, {bare: true});
    k.blob([.44, 0, 0], [.13, .115, .095], (a, b) => mix(LEAD, RED, .85), {n: 20, m: 22, shine: .8}); k.eyes(.47, .025, .08, .034); k.ring(.42, .14, .03);
    k.plug({x0: .38, len: .92, h: .125, w: .085, front: .8, ink: coat(rgb("#3f6f73"), rgb("#dfe5dc"), WHITE, (c, a, y) => sin(a * 130) * sin(y * 21) > .8 ? mix(c, GOLD, .6) : c), shine: .75, sway: a => .11 * a * a});
    k.blob([-.57, -.045, 0], [.035, .11, .075], rgb("#dfe5dc"), {n: 14, m: 20, shine: .7, sway: .15});
  },
  jig(k) {
    k.tube(a => [.52 - 1.04 * a, 0, 0], a => { const f = sin(PI * min(1, .1 + a * .84)) ** .7 * (.8 + .35 * a); return [.125 * f * min(1, sqrt(a * 60), sqrt((1.001 - a) * 40)), .055 * f * min(1, sqrt(a * 60), sqrt((1.001 - a) * 40))]; },
      coat(rgb("#1f5fa8"), rgb("#c9d3d8"), rgb("#f0d7df"), (c, a, y) => (a * 11 + y * 1.2) % 1 < .3 ? mix(c, WHITE, .55) : c), {n: 90, m: 14, shine: 1});
    k.eyes(.36, .015, .045, .034, rgb("#f0d24a")); k.ring(.56, 0, .045); k.ring(-.55, 0, .04);
    k.tube(a => [.56 - .16 * a, -.03 - .16 * sin(a * PI * .6), .05 * a], .014, RED, {n: 16, m: 8, sway: a => a * .03}); k.hook(.38, -.18, .28, .3, {sway: .03});
  },
  mosca(k) {
    const olive = rgb("#6d6a2c"), brown = rgb("#7b4a22"), wing = rgb("#d9d3bb");
    k.hook(.4, 0, .75, 0, {ink: rgb("#5a4a38")});
    k.tube(a => [.26 - .6 * a, .0, 0], a => .055 * (1 - .55 * a) * min(1, sqrt(a * 30), sqrt((1.001 - a) * 20)), a => a * 9 % 1 < .22 ? GOLD : olive, {n: 80, m: 16, shine: .2});
    k.strands(12, [-.32, 0, 0], (i, f) => [-.7, .1 + .05 * sin(i * 2), .1 * (f * 2 - 1)], brown, .006);
    k.strands(46, [.24, 0, 0], (i, f) => [.18 - .1 * (i % 3) / 2, .25 * cos(f * 6 * PI), .25 * sin(f * 6 * PI)], [brown, rgb("#a8713a")], .005, .02);
    for (const z of [1, -1]) k.patch(18, 8, (a, b) => { const s = b * 2 - 1, w = .075 * sin(PI * min(1, .08 + a * .85)); return [.24 - .52 * a, .05 + .24 * a + s * w, z * (.03 + .14 * a)]; }, (a, b) => mix(wing, brown, b * 5 % 1 < .15 ? .35 : 0), {shine: .5});
    k.blob([.31, 0, 0], [.05, .04, .04], DARK, {shine: .9});
  },
  micanga(k) {
    const foam = rgb("#a86f3d"), pale = rgb("#e6c48d");
    [[.16, .15, foam], [-.12, .13, pale], [-.36, .11, rgb("#d9622f")]].forEach(([x, r, ink], i) => k.blob([x, .0, 0], [r, r, r], (a, b) => mix(ink, WHITE, .1 + .1 * sin(a * 37 + i) * sin(b * 43)), {n: 28, m: 28, shine: i === 2 ? .9 : .12}));
    k.hook(.55, 0, 1.0);
  }
};

function build(id) {
  const k = kit();
  MODEL[id](k);
  return {v: new Float32Array(k.v), idx: new Uint16Array(k.idx)};
}

export const ROLL = {colher: .9, crankbait: .28, minnow: .3, jig: .5, popper: .12, sapo: .05}, AXIS = {spinnerbait: .27};
export const ids = ["lambari", ...Object.keys(MODEL)];   // the small live fish is the one from fish3d.js
/** For the tests: every index must fit in 16 bits and every number must be finite. */
export const size = id => { const m = build(id); return {points: m.v.length / 12, whole: m.v.every(Number.isFinite), reach: m.v.reduce((r, x, i) => i % 12 < 3 ? max(r, abs(x)) : r, 0)}; };

/** Puts the bait in `box`. Returns false without WebGL. */
export const show = (id, box, gone) => id === "lambari" ? swim(id, box, gone) : play(box, {zoom: 1.22, vert: VERT, frag: FRAG, parts: ["p", "n", "u", "w"], mesh: build(id),
  set(gl, at) { gl.uniform1f(at("axis"), AXIS[id] || 0); gl.uniform1f(at("roll"), ROLL[id] || 0); }, move() {}}, gone);
