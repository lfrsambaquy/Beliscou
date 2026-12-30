// One WebGL canvas for every 3D card, because phones allow few: camera, touch and loop. fish3d.js and bait3d.js say what to draw.

export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

let gl, canvas, now, programs, yaw = .5, pitch = .12, spin = 0, dash = 0, clock = 0, last = 0, looping = false;

function setup() {
  canvas = document.createElement("canvas");
  gl = canvas.getContext("webgl", {antialias: true, alpha: true});
  if (!gl) { canvas = null; return false; }
  programs = new Map();
  gl.enable(gl.DEPTH_TEST);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  let down = null;
  canvas.onpointerdown = e => { down = {x: e.clientX, y: e.clientY, moved: 0}; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = e => { if (!down) return; const dx = e.clientX - down.x; yaw += spin = dx * .012; pitch = Math.max(-.7, Math.min(.9, pitch + (e.clientY - down.y) * .006)); down.moved += Math.abs(dx); down.x = e.clientX; down.y = e.clientY; };
  canvas.onpointerup = canvas.onpointercancel = e => { if (down && down.moved < 6 && e.type === "pointerup") dash = 1; down = null; };
  canvas.addEventListener("webglcontextlost", () => { stop(); canvas = null; });
  return true;
}

function program({vert, frag}) {
  if (programs.has(vert)) return programs.get(vert);
  const prog = gl.createProgram(), found = {};
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return null; }
  const ready = {prog, at: name => found[name] ||= gl.getUniformLocation(prog, name)};
  programs.set(vert, ready);
  return ready;
}

function frame(time) {
  if (!canvas?.isConnected) { looping = false; return; }
  if (!canvas.offsetParent) return setTimeout(() => requestAnimationFrame(frame), 300);   // card closed or another tab: only look now and then
  const dt = Math.min(.05, (time - last) / 1000 || 0), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, {at, toy} = now;
  last = time;
  if (now.toy.still) dash = 0;
  dash *= Math.exp(-dt * 1.6); spin *= Math.exp(-dt * 3);
  clock += dt * (calm ? (dash > .05 ? 6 : 0) : 5 + dash * 16);
  yaw += calm || toy.still ? 0 : spin * dt * 12 + dt * .22;
  const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  if (toy.view) { yaw = Math.max(-toy.view.wide, Math.min(toy.view.wide, yaw)); pitch = Math.max(-.02, Math.min(.4, pitch)); }
  const cy = Math.cos(yaw), sy = Math.sin(yaw), tip = pitch + (toy.flat ? .55 : 0), cx = Math.cos(tip), sx = Math.sin(tip);
  // Rows of R = Rx(pitch) * Ry(yaw); a flatfish first lies on its side.
  let R = [[cy, 0, sy], [sx * sy, cx, -sx * cy], [-cx * sy, sx, cx * cy]];
  if (toy.flat) R = R.map(([a, b, c]) => [a, -c, b]);
  gl.uniformMatrix3fv(at("turn"), false, [0, 1, 2].flatMap(c => R.map(r => r[c])));
  const near = toy.view ? 1.05 : 1.2, far = 3.1 - dash * .5, f = 3.6 * (toy.zoom || 1) * Math.min(1, w / h / 1.4), bob = calm || toy.still ? 0 : Math.sin(clock * .25) * .03;
  gl.uniformMatrix4fv(at("view"), false, [f * h / w, 0, 0, 0, 0, f, 0, 0, 0, 0, -near, -1, 0, bob * f, far * near - (toy.view ? .5 : 1), far]);
  gl.uniform1f(at("t"), clock);
  toy.move(gl, at, dash);
  gl.drawElements(gl.TRIANGLES, toy.mesh.idx.length, gl.UNSIGNED_SHORT, 0);
  requestAnimationFrame(frame);
}

export function stop() { const gone = now?.gone; now = null; canvas?.remove(); gone?.(); }

/** Plays a toy in `box`; `gone` is called when it leaves, because another took its place or stop() was called. Returns false without WebGL.
    `still` toys do not turn or bob by themselves; their move() may fill the buffer again.
    `view` starts the camera at an angle and keeps it within `wide` of the front, for a scene that has a back.
    A toy: vert and frag shaders, mesh {v, idx}, zoom, the names of its attributes (3 numbers each), set() once and move() each frame. */
export function play(box, toy, gone) {
  stop();
  if (!canvas && !setup()) return false;
  const p = program(toy);
  if (!p) return false;
  gl.useProgram(p.prog);
  gl.bufferData(gl.ARRAY_BUFFER, toy.mesh.v, gl.STATIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, toy.mesh.idx, gl.STATIC_DRAW);
  for (let i = 0; i < 5; i++) gl.disableVertexAttribArray(i);
  toy.parts.forEach((name, i) => { const l = gl.getAttribLocation(p.prog, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, toy.parts.length * 12, i * 12); });
  toy.set(gl, p.at);
  now = {toy, at: p.at, gone};
  yaw = toy.view?.yaw ?? (toy.still ? -.3 : .5); pitch = toy.view?.pitch ?? (toy.still ? .2 : .12); spin = 0; dash = .6;
  box.append(canvas);
  if (!looping) { looping = true; last = performance.now(); requestAnimationFrame(frame); }
  return true;
}
