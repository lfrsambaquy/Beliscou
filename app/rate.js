// Stars for a place: tap to rate, and the words and averages shown on cards. The sums are ratings() in learn.js.
export const WORDS = ["", "Não volto", "Fraco", "Razoável", "Bom", "Ótimo"];
const row = v => "★".repeat(Math.round(v)) + "☆".repeat(5 - Math.round(v));

/** Five stars to tap. Tapping the one already chosen takes the rating away. */
export function picker(el, value, pick) {
  const box = el("div.rate"), word = el("span"), stars = [1, 2, 3, 4, 5].map(n => Object.assign(el("button", "☆"), {type: "button", ariaLabel: `${n} de 5: ${WORDS[n]}`, onclick: () => { value = value === n ? 0 : n; paint(); pick(value); }}));
  const paint = () => { stars.forEach((b, i) => { b.textContent = i < value ? "★" : "☆"; b.setAttribute("aria-pressed", i + 1 === value); }); word.textContent = WORDS[value] || "Toque nas estrelas"; };
  box.setAttribute("role", "group"); box.ariaLabel = "Nota do lugar"; box.append(...stars, word); paint();
  return box;
}

/** "★ 4,5 (2)": your average and how many times you rated. Nothing without a rating. */
export const badge = (el, num, r) => r?.n > 0 && Object.assign(el("span.stars", `★ ${num(r.mean, 1)} (${r.n})`), {title: `Sua nota: ${num(r.mean, 1)} de 5, em ${r.n} ${r.n === 1 ? "pescaria" : "pescarias"}`});

/** What you thought of a place on each visit, newest first. */
export const reviews = (el, day, r, most = 5) => r?.visits.length > 0 && el("div.reviews", el("b", "O que você achou"), ...r.visits.slice(0, most).map(t =>
  el("p", el("small", day(t.start)), t.stars ? Object.assign(el("span.stars", row(t.stars)), {ariaLabel: `${t.stars} de 5`, role: "img"}) : "", t.notes ? el("span.said", t.notes) : "")));
