// The size of a fish from a photo, against something of known length lying beside it. The person marks four points; nothing leaves the phone.
import {picture} from "./photos.js";

export const CARD = 8.56;   // long side of a bank card, in cm (ISO 7810)
const LIFT = .96, SPREAD = .1;   // the fish is closer to the lens than a card on the ground; both from a simulation (docs/beliscou-decisions.md)

/** Points in pixels of the photo. The answer is a range, never one exact number. */
export function fishSize([a, b], [c, d], cm) {
  const raw = Math.hypot(c.x - d.x, c.y - d.y) / Math.hypot(a.x - b.x, a.y - b.y) * cm * LIFT;
  return {cm: Math.round(raw), low: Math.floor(raw * (1 - SPREAD)), high: Math.ceil(raw * (1 + SPREAD))};
}

export async function openMeasure({el, sheet, blob, min, name, done}) {
  const img = await picture(blob), w = img.naturalWidth, h = img.naturalHeight, at = (x, y) => ({x: w * x, y: h * y});
  const points = [at(.38, .8), at(.62, .8), at(.12, .45), at(.88, .45)], NAMES = ["Uma ponta do cartão", "Outra ponta do cartão", "Focinho", "Ponta da cauda"];
  let step = 0, known = CARD, held = null;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), stage = el("div.stage", img, svg), lens = Object.assign(document.createElement("canvas"), {width: 240, height: 240, hidden: true});
  stage.append(lens); stage.style.width = `min(100%, ${(52 * w / h).toFixed(1)}vh)`; stage.style.aspectRatio = `${w} / ${h}`;
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`); img.alt = "Foto do peixe"; img.draggable = false;
  const text = el("p.reading"), warn = el("p.warn"), bar = el("div.saverow"), own = Object.assign(document.createElement("input"), {type: "number", min: 1, max: 200, step: .1, inputMode: "decimal", placeholder: "cm", ariaLabel: "Comprimento do objeto, em cm"});
  const pick = document.createElement("select"); pick.ariaLabel = "O que está ao lado do peixe"; pick.append(new Option("Cartão comum: 8,56 cm", "card"), new Option("Outro objeto que eu medi", "own"));
  const button = (label, act, cls = "") => Object.assign(el("button" + cls, label), {type: "button", onclick: act}), ref = el("div.two", pick, own);
  const box = sheet("Medir pela foto", text, stage, warn, ref), scale = () => stage.clientWidth / w || 1, mine = i => i >> 1 === step;

  function paint() {
    const r = 15 / scale(), line = (i, cls) => { const [a, b] = [points[i], points[i + 1]]; return `<line class="${cls}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`; };
    const spot = i => `<circle class="${i < 2 ? "ref" : "fish"}" data-i="${i}" tabindex="0" role="button" aria-label="${NAMES[i]}" cx="${points[i].x}" cy="${points[i].y}" r="${r}"/><circle class="dot" cx="${points[i].x}" cy="${points[i].y}" r="${2 / scale()}"/>`;
    const focus = svg.contains(document.activeElement) ? document.activeElement.dataset.i : null;
    svg.innerHTML = line(step * 2, step ? "fish" : "ref") + spot(step * 2) + spot(step * 2 + 1);
    if (focus) svg.querySelector(`[data-i="${focus}"]`)?.focus({preventScroll: true});
    const s = fishSize(points.slice(0, 2), points.slice(2), known || CARD), small = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y) < w * .03;
    if (!step) text.textContent = "1 de 2. Ponha os dois círculos nas pontas do lado comprido do cartão.";
    else text.replaceChildren("2 de 2. Agora um no focinho e o outro na ponta da cauda. ", el("b", `Cerca de ${s.cm} cm`), ` (de ${s.low} a ${s.high}).`);
    warn.textContent = step && min && s.low < min && s.high >= min ? `Perto do mínimo de ${min} cm${name ? ` para ${name}` : ""}: confira com uma fita métrica.` : small ? "O cartão está muito pequeno na foto. Fotografe mais de perto." : "";
    const go = bar.lastChild; if (step && go) { go.textContent = `Usar ${s.cm} cm`; go.disabled = s.cm < 1 || s.cm > 250; }
  }
  function show() {
    ref.hidden = !!step; own.hidden = pick.value === "card"; ref.classList.toggle("two", !own.hidden);
    bar.replaceChildren(...(step ? [button("Voltar", () => { step = 0; show(); }, ".alt"), button("", () => { const s = fishSize(points.slice(0, 2), points.slice(2), known); box.close(); done(s); }, ".big")] : [button("Próximo", () => { step = 1; show(); }, ".big")]));
    if (!step) bar.lastChild.disabled = !known;
    paint();
  }
  pick.onchange = own.oninput = () => { known = pick.value === "card" ? CARD : Math.min(200, +own.value.replace(",", ".") || 0); show(); };

  const place = e => { const r = stage.getBoundingClientRect(); return {x: (e.clientX - r.left) / scale(), y: (e.clientY - r.top) / scale()}; };
  const move = (i, x, y) => { points[i] = {x: Math.min(w, Math.max(0, x)), y: Math.min(h, Math.max(0, y))}; paint(); };
  /** What is under the finger, larger, in the corner away from it. */
  function look(i) {
    const c = lens.getContext("2d"), p = points[i], side = 80 / scale() / 2;
    lens.hidden = false; lens.classList.toggle("right", p.x < w / 2);
    c.fillStyle = "#000"; c.fillRect(0, 0, 240, 240); c.drawImage(img, p.x - side / 2, p.y - side / 2, side, side, 0, 0, 240, 240);
    c.strokeStyle = "#e8502f"; c.lineWidth = 3; c.beginPath(); c.moveTo(120, 84); c.lineTo(120, 156); c.moveTo(84, 120); c.lineTo(156, 120); c.stroke();
  }
  svg.onpointerdown = e => {
    e.preventDefault();
    const p = place(e), far = i => Math.hypot(points[i].x - p.x, points[i].y - p.y), i = [step * 2, step * 2 + 1].sort((a, b) => far(a) - far(b))[0];
    if (far(i) * scale() > 44) move(i, p.x, p.y);   // a tap away from both circles brings the nearest one
    held = {i, dx: points[i].x - p.x, dy: points[i].y - p.y};
    svg.setPointerCapture(e.pointerId); look(i);
  };
  svg.onpointermove = e => { if (held) { const p = place(e); move(held.i, p.x + held.dx, p.y + held.dy); look(held.i); } };
  svg.onpointerup = svg.onpointercancel = () => { held = null; lens.hidden = true; };
  svg.onkeydown = e => {
    const d = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key], i = +e.target.dataset?.i;
    if (d && mine(i)) { e.preventDefault(); const k = (e.shiftKey ? 10 : 1) / scale(); move(i, points[i].x + d[0] * k, points[i].y + d[1] * k); }
  };
  box.append(bar); show();
}
