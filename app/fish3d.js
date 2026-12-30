// A toy: a swimming fish built from a few numbers per species, drawn with plain WebGL. Not for identification.
// Along the body, s goes from 0 (nose) to 1 (base of the tail).

const BASE = {h: .24, w: .12, peak: .38, blunt: .6, ped: .3, tail: "fork", fins: [[.40, .62, .15]], anal: [.70, .84, .09], back: "#56666a", side: "#a9b4b0", belly: "#e9ece4", fin: "#6f7a78",
  // mark: 1 bars, 2 spots, 3 stripe, 4 blotch, 5 mottled, 6 trout, 7 big spots
  mark: 0, ink: "#26302f", scales: 1, barbels: 0, eye: .04, swing: .1};
const LOOK = {
  tilapia: {h: .33, blunt: .55, tail: "fan", fins: [[.25, .92, .15]], back: "#4f5a4c", side: "#8f9a85", belly: "#d9d8c4", mark: 1, ink: "#3c463b"},
  carpa: {h: .26, w: .15, fins: [[.38, .82, .13]], back: "#5d4a22", side: "#b98f3a", belly: "#ecd9a0", fin: "#b0703a", scales: 2, barbels: 1},
  capim: {h: .19, w: .13, back: "#5b5a3c", side: "#a9a67e", belly: "#ecead6", fin: "#77704f", scales: 2},
  cabecuda: {h: .26, w: .16, peak: .3, back: "#3f4642", side: "#8d958f", belly: "#e3e3da", mark: 5, scales: 0},
  prateada: {h: .27, w: .12, back: "#59666b", side: "#c3cbcc", belly: "#f4f4ef", scales: 0},
  pacu: {h: .40, w: .12, tail: "fan", fins: [[.45, .62, .13], [.84, .89, .05]], anal: [.62, .92, .11], back: "#3f4a55", side: "#7f8b92", belly: "#e6cf8a", fin: "#4d4a45"},
  tambaqui: {h: .38, w: .14, tail: "fan", fins: [[.45, .62, .13], [.84, .89, .05]], anal: [.62, .92, .11], back: "#4a4a2a", side: "#75723f", belly: "#22231d", fin: "#2a2a24"},
  catfish: {h: .19, w: .15, peak: .3, back: "#4a5560", side: "#8b979c", belly: "#eef0ea", mark: 2, scales: 0, barbels: 4, fins: [[.30, .39, .17], [.80, .86, .05]], anal: [.58, .86, .09]},
  bass: {h: .27, w: .13, blunt: .75, tail: "fan", fins: [[.34, .55, .10], [.57, .75, .15]], back: "#3d5230", side: "#8fa06a", belly: "#f0f0dc", mark: 3, ink: "#25331f"},
  truta: {h: .21, w: .11, tail: "fan", fins: [[.42, .55, .13], [.82, .86, .05]], back: "#4f6446", side: "#b5bfa8", belly: "#f3efe4", mark: 6, ink: "#263024", scales: 0},
  traira: {h: .18, w: .13, peak: .35, tail: "round", fins: [[.42, .60, .16]], anal: [.78, .87, .08], back: "#3a2f1f", side: "#7b6743", belly: "#d8cba4", mark: 5, ink: "#2c2214", scales: 2},
  jundia: {h: .15, w: .14, peak: .28, fins: [[.32, .44, .12], [.52, .92, .06]], anal: [.66, .80, .07], back: "#4b4632", side: "#857c58", belly: "#dcd5b8", mark: 5, scales: 0, barbels: 6},
  grumata: {h: .29, w: .13, back: "#55604f", side: "#a5ae98", belly: "#e8e9da", scales: 2},
  piava: {h: .24, w: .13, back: "#5a6260", side: "#b6bcb4", belly: "#f1efe2", fin: "#d2632c", mark: 2, scales: 2, blotches: 1},
  pintado: {h: .18, w: .15, peak: .3, back: "#6b5a1e", side: "#b79c3c", belly: "#f1e8c4", mark: 2, ink: "#3b2f0d", scales: 0, barbels: 6, fins: [[.30, .40, .17], [.62, .82, .07]]},
  cara: {h: .35, w: .13, tail: "fan", fins: [[.28, .92, .14]], back: "#6d6433", side: "#b9a95a", belly: "#efe4ae", fin: "#c79a3c", mark: 4, scales: 2},
  joana: {h: .16, w: .11, blunt: .8, tail: "round", fins: [[.28, .94, .10]], back: "#55512c", side: "#a19a5d", belly: "#e7e2bd", mark: 1, ink: "#33301a", scales: 0},
  tambica: {h: .20, w: .09, blunt: .85, back: "#5f665a", side: "#c8ccbf", belly: "#f3f2e8", fin: "#c98b52", scales: 1},
  tambicj: {h: .21, w: .09, blunt: .85, back: "#696f44", side: "#c9cda2", belly: "#f3f2de", fin: "#cdb43e", scales: 1},
  lambari: {h: .28, w: .10, back: "#5f6f63", side: "#cdd6cc", belly: "#f6f6ee", fin: "#e0bd2a", mark: 4, scales: 1},
  biru: {h: .26, w: .12, back: "#59665f", side: "#b9c2b8", belly: "#f0f0e6", fin: "#a59a7a", scales: 2},
  cascudo: {h: .15, w: .18, peak: .26, blunt: .5, fins: [[.30, .55, .24]], anal: [.74, .80, .05], back: "#2f2a22", side: "#5a5040", belly: "#b8ab90", fin: "#3a3327", mark: 2, scales: 2},
  reirio: {h: .14, w: .08, blunt: .75, fins: [[.45, .51, .06], [.60, .72, .09]], back: "#6d8578", side: "#dfe6e2", belly: "#fafaf6", mark: 3, ink: "#aeb9bd", scales: 1},
  tainha: {h: .19, w: .13, fins: [[.40, .48, .12], [.68, .78, .10]], back: "#4c5a60", side: "#b4bfc0", belly: "#f3f4ef", scales: 2},
  corvina: {h: .26, w: .12, blunt: .5, tail: "round", fins: [[.28, .44, .15], [.46, .90, .09]], anal: [.68, .76, .09], back: "#7a5a34", side: "#c39e68", belly: "#efe2c4", scales: 1},
  papaterra: {h: .18, w: .11, blunt: .5, fins: [[.28, .38, .18], [.42, .88, .08]], back: "#8a9094", side: "#ced2d0", belly: "#f7f6f0", scales: 1},
  pampo: {h: .36, w: .10, tail: "moon", fins: [[.42, .92, .17]], anal: [.52, .92, .15], back: "#5d7784", side: "#ccd6da", belly: "#f7f6ea", fin: "#4a5b63", scales: 0},
  anchova: {h: .22, w: .10, blunt: .75, fins: [[.32, .44, .08], [.52, .84, .11]], anal: [.56, .84, .09], back: "#3f6470", side: "#b7c9ca", belly: "#f6f7f3", scales: 0},
  linguado: {h: .38, w: .05, tail: "round", fins: [[.08, .96, .10]], anal: [.22, .96, .10], back: "#5a4a34", side: "#7c6849", belly: "#5f4f38", mark: 5, ink: "#33291b", scales: 0, flat: 1},
  espada: {h: .09, w: .035, peak: .22, blunt: .85, ped: .1, tail: "none", fins: [[.12, .92, .05]], anal: null, back: "#8fa3ac", side: "#e3e9eb", belly: "#fbfbfa", scales: 0, swing: .22, eye: .024},
  pescadinha: {h: .20, w: .10, blunt: .7, tail: "round", fins: [[.32, .46, .12], [.48, .90, .08]], back: "#8b8768", side: "#d9cf9a", belly: "#f8f3dc", fin: "#c5a94f", scales: 1},
  reimar: {h: .14, w: .08, blunt: .75, fins: [[.45, .51, .06], [.60, .72, .09]], back: "#4f7668", side: "#d6e1de", belly: "#fafaf6", mark: 3, ink: "#a5b5bd", scales: 1},
  robalo: {h: .22, w: .10, blunt: .9, fins: [[.36, .50, .16], [.60, .74, .13]], back: "#6b6f45", side: "#cfd0b2", belly: "#f6f4e6", fin: "#c2a83a", mark: 3, ink: "#2c2d1f", scales: 1},
  dourado: {h: .24, w: .13, blunt: .7, back: "#8a5a10", side: "#e5a72a", belly: "#f8df92", fin: "#d2571c", scales: 2},
  surubim: {h: .14, w: .13, peak: .28, blunt: .8, back: "#5e6468", side: "#b3b7b4", belly: "#f4f2ea", mark: 7, scales: 0, barbels: 4, fins: [[.36, .45, .14], [.78, .84, .05]]},
  bagre: {h: .18, w: .15, peak: .3, back: "#4b5b6b", side: "#a9b3ba", belly: "#f2f2ec", scales: 0, barbels: 4, fins: [[.30, .40, .17], [.76, .83, .05]]},
  miraguaia: {h: .30, w: .15, blunt: .5, tail: "fan", fins: [[.28, .46, .15], [.48, .88, .10]], back: "#3b3f42", side: "#6f7475", belly: "#c5c5bc", mark: 1, ink: "#23272a", scales: 2, barbels: 1}
};

const VERT = `attribute vec3 p, n; attribute vec3 u; uniform mat4 view; uniform mat3 turn; uniform float t, swing; varying vec3 N, U, P;
void main() {
  float s = u.x, grow = .12 + s * s, a = s * 5. - t;
  vec3 q = p; q.z += swing * grow * sin(a);
  vec3 m = n; m.x += n.z * swing * 5. * grow * cos(a) * .5;
  N = turn * m; U = u; P = turn * q; gl_Position = view * vec4(P, 1.);
}`;
// u.z is the part: 0 body, 1 fin, 2 white of the eye, 3 dark
const FRAG = `precision mediump float; varying vec3 N, U, P; uniform vec3 back, side, belly, fin, ink; uniform float mark, scales, blotches;
float hash(vec2 c) { return fract(sin(dot(c, vec2(12.99, 78.23))) * 43758.5); }
float noise(vec2 c) { vec2 i = floor(c), f = fract(c); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float dots(vec2 c, float size) { vec2 i = floor(c); vec2 o = vec2(hash(i), hash(i + 7.)) * .4 + .3; return (1. - smoothstep(size * .7, size, length(fract(c) - o))) * step(.35, hash(i + 3.)); }
void main() {
  vec3 n = normalize(N); if (U.z == 1. && n.z < 0.) n = -n;   // fins are lit on both faces
  float s = U.x, v = U.y, m = 0., shine = .45; vec3 c;
  if (U.z < .5) {
    c = mix(belly, side, smoothstep(-.75, -.1, v)); c = mix(c, back, smoothstep(.15, .85, v));
    if (mark == 1.) m = smoothstep(.1, .8, sin(s * 46.)) * smoothstep(-.7, .1, v) * smoothstep(.2, .3, s) * .55;
    if (mark == 2.) m = blotches > .5 ? (1. - smoothstep(.03, .05, length(vec2(s - .42, v * .12)))) + (1. - smoothstep(.03, .05, length(vec2(s - .62, v * .12)))) + (1. - smoothstep(.02, .04, length(vec2(s - .85, v * .12)))) : dots(vec2(s * 26., v * 5.), .32) * smoothstep(-.6, 0., v);
    if (mark == 3.) m = (1. - smoothstep(.05, .13, abs(v - .08))) * smoothstep(.2, .26, s) * .8;
    if (mark == 4.) m = 1. - smoothstep(.04, .065, length(vec2(s - .47, (v - .2) * .22)));
    if (mark == 5.) m = smoothstep(.48, .75, noise(vec2(s * 16., v * 3.5 + 9.))) * .75;
    if (mark == 6.) { c = mix(c, vec3(.82, .42, .45), (1. - smoothstep(.1, .35, abs(v))) * .7); m = dots(vec2(s * 40., v * 7.), .3) * smoothstep(-.35, .1, v); }
    if (mark == 7.) m = dots(vec2(s * 22., v * 4.), .4) * smoothstep(-.5, 0., v);
    c = mix(c, ink, clamp(m, 0., 1.));
    if (scales > 0. && s > .26) { vec2 g = vec2(s * 44., v * 9.); g.x += mod(floor(g.y), 2.) * .5; float r = length(fract(g) - vec2(.3, .5)); c *= 1. - scales * .13 * smoothstep(.4, .62, r); }
    c *= 1. - .45 * (1. - smoothstep(.004, .012, abs(s - .25 + v * v * .06))) * step(abs(v), .75);
    c *= 1. - .7 * (1. - smoothstep(.03, .09, abs(v + .28 + s))) * step(s, .075);
  } else if (U.z < 1.5) { c = mix(fin * 1.15, fin * .7, .5 + .5 * sin(v * 60.)); shine = .1; }
  else c = U.z < 2.5 ? vec3(.93, .82, .45) : vec3(.04);
  vec3 L = normalize(vec3(.3, 1., .7)); float d = max(dot(n, L), 0.), h = pow(max(dot(n, normalize(L + vec3(0, 0, 1))), 0.), 38.);
  float ripple = noise(P.xz * 6. + 20.) * max(n.y, 0.) * .25;
  gl_FragColor = vec4(c * (.62 + .62 * d + ripple) + shine * h, 1.);
}`;

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

function build(o) {
  const v = [], idx = [], add = (p, n, u) => v.push(...p, ...n, ...u) / 9 - 1, X = s => .85 - 1.45 * s;
  const size = (s, peak, blunt, ped) => s < peak ? Math.pow(1 - (1 - s / peak) ** 2, blunt) : ped + (1 - ped) * (.5 + .5 * Math.cos(Math.PI * (s - peak) / (1 - peak)));
  const H = s => o.h * size(s, o.peak, o.blunt, o.ped), W = s => o.w * size(s, o.peak * .8, o.blunt, .12), quad = (a, b, c, d) => idx.push(a, b, c, b, d, c);
  const RINGS = 48, SEG = 24;
  for (let i = 0; i <= RINGS; i++) {
    const s = i / RINGS, h = H(s), w = W(s), slope = (H(Math.min(1, s + .01)) - H(Math.max(0, s - .01))) / .029;
    for (let j = 0; j <= SEG; j++) {
      const a = j / SEG * 2 * Math.PI, y = Math.cos(a), z = Math.sin(a), n = [slope * .8, y / Math.max(h, .01) * .1, z / Math.max(w, .01) * .1], l = Math.hypot(...n);
      const k = add([X(s), y * h, z * w], n.map(x => x / l), [s, y, 0]);
      if (i < RINGS && j < SEG) quad(k, k + 1, k + SEG + 1, k + SEG + 2);
    }
  }
  /** A flat fin: base and edge points at n steps. */
  const sheet = (n, base, edge, normal = [0, 0, 1]) => { for (let i = 0; i <= n; i++) { const f = i / n, [b, sb] = base(f), [e, se] = edge(f), k = add(b, normal, [sb, f, 1]); add(e, normal, [se, f, 1]); if (i < n) quad(k, k + 1, k + 2, k + 3); } };
  const ridge = ([from, to, tall], up) => sheet(14, f => { const s = from + (to - from) * f; return [[X(s), up * H(s) * .9, 0], s]; },
    f => { const s = from + (to - from) * f; return [[X(s) - tall * .5, up * (H(s) * .9 + tall * Math.min(1, f * 6) * (1 - .55 * f)), 0], s + tall * .3]; });
  o.fins.forEach(f => ridge(f, 1)); if (o.anal) ridge(o.anal, -1);
  const shape = {fork: f => .13 + .22 * Math.abs(f), moon: f => .07 + .3 * f * f, fan: f => .2 + .03 * Math.abs(f), round: f => .24 - .12 * f * f}[o.tail];
  if (shape) { const tall = Math.max(.16, o.h * .85); sheet(20, f => [[X(1) + .02, (f * 2 - 1) * H(1), 0], 1], f => { const y = f * 2 - 1; return [[X(1) - shape(y), y * tall * (o.tail === "round" ? .8 : 1), 0], 1.12]; }); }
  for (const z of [1, -1]) {
    const s0 = .29, reach = Math.min(.2, .1 + o.h * .3);
    sheet(8, f => [[X(s0 + .02 * f), -H(s0) * (.25 + .3 * f), z * W(s0) * .9], s0], f => [[X(s0) - reach * (1 - .35 * f), -H(s0) * (.35 + .5 * f), z * (W(s0) + reach * .55)], s0 + .08], [0, .7, z * .7]);
    if (!o.flat && o.tail !== "none") sheet(6, f => [[X(.45 + .03 * f), -H(.45) * .93, z * W(.45) * .3], .45], f => [[X(.45) - .11, -H(.45) - .08 * (1 - f * .5), z * W(.45) * .7], .5], [0, .5, z * .8]);
    const es = o.flat ? .13 + (z > 0 ? 0 : .04) : .145, up = o.flat ? (z > 0 ? .45 : -.05) : .34, side = o.flat ? 1 : z, c = [X(es), up * H(es), side * W(es) * Math.sqrt(1 - up * up) * .93];
    for (const [r, part, out] of [[o.eye, 2, 0], [o.eye * .62, 3, side * o.eye * .55]]) for (let i = 0, N = 8; i <= N; i++) for (let j = 0; j <= N; j++) {
      const a = i / N * Math.PI, b = j / N * 2 * Math.PI, n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)], k = add([c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r + out], n, [es, 0, part]);
      if (i < N && j < N) quad(k, k + 1, k + N + 1, k + N + 2);
    }
    for (let b = 0; b < o.barbels / 2; b++) { const L = o.barbels > 1 ? .34 - b * .11 : .07; sheet(8, f => [[X(.03) - L * f * .8, -H(.05) * .4 - .10 * f * (b + 1), z * (W(.05) * .8 + L * .5 * f)], .03 + f * .1], f => [[X(.03) - L * f * .8, -H(.05) * .4 - .10 * f * (b + 1) - .012 * (1 - f), z * (W(.05) * .8 + L * .5 * f)], .03 + f * .1], [0, .7, z * .7]); }
  }
  return {v: new Float32Array(v), idx: new Uint16Array(idx)};
}

export const canSwim = id => id in LOOK;
let gl, prog, canvas, loc, count = 0, look, yaw = .5, pitch = .12, spin = 0, dash = 0, clock = 0, last = 0, looping = false;

function setup() {
  canvas = document.createElement("canvas");
  gl = canvas.getContext("webgl", {antialias: true, alpha: true});
  if (!gl) { canvas = null; return false; }
  prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); canvas = null; return false; }
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog); gl.useProgram(prog); gl.enable(gl.DEPTH_TEST);
  loc = new Proxy({}, {get: (o, k) => o[k] ||= gl.getUniformLocation(prog, k)});
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  ["p", "n", "u"].forEach((a, i) => { const l = gl.getAttribLocation(prog, a); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 36, i * 12); });
  let down = null;
  canvas.onpointerdown = e => { down = {x: e.clientX, y: e.clientY, moved: 0}; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = e => { if (!down) return; const dx = e.clientX - down.x; yaw += spin = dx * .012; pitch = Math.max(-.7, Math.min(.9, pitch + (e.clientY - down.y) * .006)); down.moved += Math.abs(dx); down.x = e.clientX; down.y = e.clientY; };
  canvas.onpointerup = canvas.onpointercancel = e => { if (down && down.moved < 6 && e.type === "pointerup") dash = 1; down = null; };
  canvas.addEventListener("webglcontextlost", () => { canvas.remove(); canvas = null; });
  return true;
}

function frame(now) {
  if (!canvas?.isConnected) { looping = false; return; }
  if (!canvas.offsetParent) return setTimeout(() => requestAnimationFrame(frame), 300);   // card closed or another tab: only look now and then
  const dt = Math.min(.05, (now - last) / 1000 || 0), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  last = now;
  dash *= Math.exp(-dt * 1.6); spin *= Math.exp(-dt * 3);
  clock += dt * (calm ? (dash > .05 ? 6 : 0) : 5 + dash * 16);
  yaw += calm ? 0 : spin * dt * 12 + dt * .22;
  const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), tip = pitch + (look.flat ? .55 : 0), cx = Math.cos(tip), sx = Math.sin(tip);
  // Rows of R = Rx(pitch) * Ry(yaw); a flatfish first lies on its side.
  let R = [[cy, 0, sy], [sx * sy, cx, -sx * cy], [-cx * sy, sx, cx * cy]];
  if (look.flat) R = R.map(([a, b, c]) => [a, -c, b]);
  gl.uniformMatrix3fv(loc.turn, false, [0, 1, 2].flatMap(c => R.map(r => r[c])));
  const far = 3.1 - dash * .5, f = 3.6 * Math.min(1, w / h / 1.4), bob = calm ? 0 : Math.sin(clock * .25) * .03;
  gl.uniformMatrix4fv(loc.view, false, [f * h / w, 0, 0, 0, 0, f, 0, 0, 0, 0, -1.2, -1, 0, bob * f, far * 1.2 - 1, far]);
  gl.uniform1f(loc.t, clock); gl.uniform1f(loc.swing, look.swing * (look.flat ? .6 : 1) * (1 + dash));
  gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
  requestAnimationFrame(frame);
}

/** Puts the swimming fish in `box`. One canvas serves every card, because phones allow few. Returns false without WebGL. */
export function swim(id, box) {
  if (!canvas && !setup()) return false;
  look = {...BASE, ...LOOK[id]};
  const m = build(look);
  gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW);
  count = m.idx.length;
  for (const k of ["back", "side", "belly", "fin", "ink"]) gl.uniform3fv(loc[k], rgb(look[k]));
  gl.uniform1f(loc.mark, look.mark); gl.uniform1f(loc.scales, look.scales); gl.uniform1f(loc.blotches, look.blotches || 0);
  yaw = .5; pitch = .12; spin = 0; dash = .6;
  box.append(canvas);
  if (!looping) { looping = true; last = performance.now(); requestAnimationFrame(frame); }
  return true;
}
export const stop = () => canvas?.remove();
export const ids = Object.keys(LOOK);
