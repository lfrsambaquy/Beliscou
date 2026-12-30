// How each artificial bait is worked: the path it takes in the water, move by move. No drawing here: work3d.js films it.
// Depth y: 0 is the surface, -1 the bottom, above 0 the air. x grows towards who is fishing. Not to scale; the seconds show the rhythm.

/** One move: seconds, distance, the depth it ends at, and what the hands do. rod: 0 low, 1 raised. */
const move = (hand, rod) => (secs, dx, y, more) => ({hand, rod, secs, dx, y, ...more});
const reel = move("reel", .12), pull = move("rod", .95), rest = (secs, y, more) => move("still", .12)(secs, 0, y, more), sink = (secs, y, more) => rest(secs, y, {fall: 1, ...more});
/** A short flick of the rod: the bait darts, then the line goes slack. */
const flick = (dx, y, more = {}) => [{hand: "rod", rod: .6, secs: .16, dx, y, ...more}, {hand: "rod", rod: .12, secs: .34, dx: dx * .25, y, slack: 1, ...more, pop: 0}];
/** The rod goes up and back down while the bait falls. */
const lift = (dx, up, down, secs = 1.3) => [pull(.8, dx, up), {hand: "rod", rod: .12, secs, dx: dx * .1, y: down, fall: 1, slack: .25}];
const cast = (more) => ({hand: "", rod: .3, secs: .8, dx: -.5, y: 0, cast: 1, pop: 1, ...more});
const chase = {fish: [-.95, -.18]}, near = {fish: [-.62, -.05]}, bite = (more) => ({hand: "still", rod: .12, secs: .35, dx: -.04, fish: [-.17, 0], pop: 1, ...more});
const hookset = {hand: "rod", rod: 1, secs: .5, dx: .3, fish: [-.17, 0]};

const WIRED = ["Wired2Fish, como trabalhar cada isca", "https://www.wired2fish.com/fishing-tips/how-to-fish-retrieve-bass-fishing-lures"];
/** `say` and `moves` go step by step. `src`: what the steps are based on; `unread` when only a search summary of it could be read. `scene`: plants floating, a float and feed. `nose`: where the line is tied on the model. */
export const WORK = {
  spinner: {src: ["Take Me Fishing, arremessar e recolher", "https://www.takemefishing.org/how-to-fish/fishing-with-lures/cast-and-retrieve/"], unread: true,
    nose: [.66, 0], say: [
    "Arremesse e comece a recolher logo depois que ele cair, para a lâmina girar.",
    "Recolha sem parar, em velocidade constante. A lâmina girando é o que chama o peixe.",
    "Mude a altura pela velocidade: mais devagar, ele desce; mais rápido, sobe.",
    "O peixe costuma vir atrás. Não pare de recolher: quando pesar, levante a vara."], moves: [
    [cast(), sink(.9, -.35), reel(1.6, .9, -.35)],
    [reel(4.5, 2.6, -.35)],
    [reel(2.6, .9, -.75), reel(2.2, 2.0, -.2)],
    [reel(2.2, 1.2, -.4, chase), reel(1.4, .8, -.4, near), bite(), hookset]]},
  colher: {src: ["Take Me Fishing, como pescar com colher", "https://www.takemefishing.org/how-to-fish/fishing-with-lures/how-to-fish-a-spoon/"], unread: true,
    nose: [.5, 0], say: [
    "Arremesse e deixe afundar por alguns segundos, balançando.",
    "Recolha em velocidade média, só o bastante para ela balançar e brilhar.",
    "Pare um instante: ela cai de lado, como um peixinho ferido. Recolha de novo.",
    "Preste atenção na parada e logo que voltar a recolher. Quando pesar, levante a vara."], moves: [
    [cast(), sink(2.4, -.6, {flutter: 1})],
    [reel(4, 2.4, -.45)],
    [rest(1.2, -.75, {fall: 1, flutter: 1}), reel(1.6, 1, -.45), rest(1.2, -.75, {fall: 1, flutter: 1}), reel(1.6, 1, -.45)],
    [reel(1.4, .8, -.45, chase), rest(1, -.7, {fall: 1, flutter: 1, ...near}), reel(.5, .3, -.62, near), bite(), hookset]]},
  spinnerbait: {src: ["Outdoor Life, como pescar com spinnerbait", "https://www.outdoorlife.com/fishing/how-to-fish-a-spinnerbait/"],
    nose: [.54, .02], say: [
    "Arremesse para além do alvo e recolha rápido, com a isca logo abaixo da superfície.",
    "Ou deixe afundar e recolha bem devagar, passando rente a troncos e ao fundo, onde o peixe espreita.",
    "No meio do caminho, pare um segundo: a saia se solta e as lâminas mudam de giro. Recolha de novo na hora.",
    "O ataque costuma vir nessa mudança de ritmo. Se a linha pesar ou andar de lado, levante a vara."], moves: [
    [cast(), reel(3.6, 2.7, -.28)],
    [sink(1.5, -.88), reel(4, 1.3, -.88)],
    [reel(1.4, .9, -.4), rest(.9, -.62, {fall: 1}), reel(1.4, .9, -.4), rest(.9, -.62, {fall: 1})],
    [reel(1.6, 1, -.4, chase), rest(.8, -.55, {fall: 1, ...near}), bite(), hookset]]},
  crankbait: {src: WIRED,
    nose: [.43, 0], say: [
    "Arremesse. A maioria dos modelos flutua até você começar a recolher.",
    "Recolha em velocidade constante: a barbela faz mergulhar e tremer.",
    "Pare por um segundo: ela sobe devagar. Recolha e ela mergulha de novo.",
    "Muitos ataques vêm nessa mudança. Quando pesar, levante a vara."], moves: [
    [cast(), rest(1.2, 0)],
    [reel(1.6, 1, -.5), reel(3, 1.8, -.6)],
    [rest(1, -.42), reel(1.4, .8, -.6), rest(1, -.42), reel(1.4, .8, -.6)],
    [reel(1.4, .8, -.6, chase), rest(1, -.44, near), bite(), hookset]]},
  minnow: {src: WIRED,
    nose: [.63, 0], say: [
    "Arremesse e dê algumas voltas no molinete para ela descer.",
    "Dê três toques rápidos com a ponta da vara, voltando logo a ponta. É a linha frouxa que deixa a isca disparar para os lados.",
    "Pare e recolha só a sobra da linha. Um ritmo para começar: três toques, 5 segundos parada, um toque, 3 segundos.",
    "Muitas vezes o ataque vem na parada. Quando sentir o peso, levante a vara."], moves: [
    [cast(), rest(.6, 0), reel(1.6, .9, -.4)],
    [...flick(.35, -.44), ...flick(.35, -.42), ...flick(.35, -.44)],
    [reel(.4, .05, -.43), rest(2.2, -.4), ...flick(.35, -.44), rest(1.3, -.41)],
    [...flick(.3, -.45, chase), ...flick(.3, -.44, chase), rest(1.5, -.4, near), bite(), hookset]]},
  popper: {src: WIRED,
    nose: [.4, -.02], say: [
    "Arremesse e deixe parado até as ondas em volta sumirem.",
    "Com a vara baixa, dê um toque curto para baixo: a boca estoura a água. Volte a ponta e deixe a linha frouxa.",
    "Varie: dois ou três toques curtos seguidos e outra parada. Recolha só a sobra da linha.",
    "O ataque costuma vir com ele parado. Espere sentir o peso antes de levantar a vara."], moves: [
    [cast(), rest(2.2, 0)],
    [...flick(.28, 0, {rod: -.35, pop: 1}), rest(1.3, 0), ...flick(.28, 0, {rod: -.35, pop: 1}), rest(1.3, 0)],
    [...flick(.17, 0, {rod: -.2, pop: 1}), ...flick(.17, 0, {rod: -.2, pop: 1}), ...flick(.17, 0, {rod: -.2, pop: 1}), reel(.7, .03, 0, {slack: .1}), rest(1.6, 0)],
    [...flick(.28, 0, {rod: -.35, pop: 1, fish: [-.8, -.45]}), rest(1.6, 0, {fish: [-.5, -.3]}), bite(), hookset]]},
  sapo: {src: ["Outdoor Life, como pescar com sapo", "https://www.outdoorlife.com/fishing/how-to-catch-bass-on-frog-baits/"],
    nose: [.53, .01], scene: "plants", say: [
    "Arremesse por cima das plantas. Os anzóis virados para cima não enroscam.",
    "Traga aos pulinhos, com toques curtos da ponta da vara e a linha um pouco frouxa.",
    "Pare nas aberturas entre as plantas. É ali que o peixe tem espaço para atacar.",
    "Viu a explosão? Não puxe na hora. Conte um segundo inteiro e só então fisgue firme, para cima. Se ele errou, deixe o sapo ali."], moves: [
    [cast(), rest(1.4, 0)],
    [...flick(.2, 0, {rod: .5}), rest(.35, 0), ...flick(.2, 0, {rod: .5}), rest(.35, 0), ...flick(.2, 0, {rod: .5}), rest(.35, 0), ...flick(.2, 0, {rod: .5}), rest(.35, 0)],
    [...flick(.2, 0, {rod: .5}), rest(2.8, 0)],
    [rest(1, 0, {fish: [-.45, -.4]}), bite(), rest(1.6, -.3, {fish: [-.17, 0]}), hookset]]},
  silicone: {src: WIRED,
    nose: [.53, .06], say: [
    "Arremesse e deixe afundar até o fundo. A linha afrouxa quando ela chega.",
    "Levante a vara para a isca subir uns 30 cm e abaixe, deixando ela cair até o fundo com a linha meio frouxa.",
    "Recolha só a sobra da linha e deixe parada um pouco antes de repetir.",
    "Olhe a linha enquanto a isca cai: um tremor ou um pulo é o peixe. Levante a vara."], moves: [
    [cast(), sink(2.4, -.93, {slack: .3}), rest(.7, -.93)],
    [...lift(.4, -.55, -.93), rest(.7, -.93), ...lift(.4, -.55, -.93), rest(.7, -.93)],
    [reel(1, .04, -.93, {slack: 0}), rest(1.6, -.93)],
    [pull(.8, .4, -.55, chase), {...rest(1.3, -.88, near), fall: 1, slack: .25}, bite({y: -.88}), hookset]]},
  shad: {src: WIRED,
    nose: [.42, .14], say: [
    "Arremesse e deixe afundar até perto do fundo.",
    "Recolha devagar e sem parar, só o bastante para a cauda bater.",
    "Ou suba e desça: levante a vara, deixe cair, recolha a sobra da linha.",
    "Quando sentir a batida ou a linha pesar, levante a vara."], moves: [
    [cast(), sink(2, -.9, {slack: .3}), rest(.5, -.9)],
    [reel(4.6, 1.8, -.82)],
    [...lift(.45, -.5, -.9), rest(.4, -.9), ...lift(.45, -.5, -.9), rest(.4, -.9)],
    [reel(1.6, .7, -.8, chase), reel(1.2, .5, -.8, near), bite(), hookset]]},
  jig: {src: ["Wired2Fish, jigs de metal", "https://www.wired2fish.com/winter-fishing/vertical-jigging-spoons-for-winter-bass"],
    nose: [.56, 0], say: [
    "Arremesse longe e deixe afundar, acompanhando a linha com a vara.",
    "Puxe a vara para cima e abaixe acompanhando a linha, sem esticar: o jig sobe e cai balançando.",
    "Peixe caçando perto da superfície? Recolha rápido e sem parar.",
    "Muitos ataques vêm na queda. Se a linha parar antes da hora ou andar estranho, fisgue."], moves: [
    [cast(), sink(1.5, -.92, {flutter: 1})],
    [...lift(.55, -.4, -.7, .9), reel(.5, .3, -.68), ...lift(.55, -.35, -.65, .9), reel(.5, .3, -.62)],
    [reel(3.4, 3.4, -.25)],
    [pull(.8, .5, -.35, chase), {...rest(.7, -.55, near), fall: 1, flutter: 1}, bite(), hookset]]},
  mosca: {src: ["Outdoor Life, pesca com mosca", "https://www.outdoorlife.com/fishing/fly-fishing/"],
    nose: [.4, 0], say: [
    "Pouse a mosca de leve, rio acima de onde o peixe está.",
    "Mosca seca: deixe a correnteza levar, sem puxar. A linha não pode arrastar a mosca.",
    "Quando o peixe pegar, levante a vara rápido. Linha frouxa demais não fisga.",
    "Mosca que afunda: ponta da vara baixa, traga a linha com a mão em puxões curtos. Fisgue puxando a linha, não com a vara."], moves: [
    [cast({pop: 0, secs: 1.6}), rest(1, 0)],
    [rest(4.5, 0, {dx: 1.3, slack: .7})],
    [rest(1.4, 0, {dx: .4, slack: .6, fish: [-.4, -.4]}), bite({fish: [-.17, 0]}), hookset],
    [sink(1, -.45), pull(.4, .3, -.4, {rod: .12}), rest(.7, -.47), pull(.4, .3, -.4, {rod: .12}), rest(.7, -.47), pull(.4, .3, -.4, {rod: .12}), rest(.7, -.47)]]},
  micanga: {nose: [.55, 0], scene: "feed", say: [
    "Arremesse passando do lugar da ração, para não assustar, e traga até o meio dela.",
    "Deixe parada na superfície, com a linha um pouco frouxa, para boiar como a ração em volta.",
    "Olhe a boia. Peixe rondando não é hora de puxar.",
    "Fisgue quando a boia correr ou afundar."], moves: [
    [cast({pop: 1}), rest(1, 0)],
    [reel(1, .25, 0), rest(3.2, 0, {slack: .5})],
    [rest(1.6, 0, {slack: .5, fish: [-.6, -.4]}), rest(.9, 0, {slack: .5, fish: [-.4, -.1]})],
    [bite(), hookset]]}
};

const RATE = 60, ease = f => f * f * (3 - 2 * f), mix = (a, b, f) => a + (b - a) * f;
/** Every frame of the film, worked out once, so it can be dragged back and forth. `ends[i]` is the second where step i stops. */
export function film(work) {
  const rows = [], ends = [0], splashes = [];
  let now = {x: 0, y: .75, rod: .3, slack: 0, fx: -2.4, fy: -.3}, far = 0;
  for (const step of work.moves) {
    for (const m of step) {
      const from = now, [fx, fy] = m.fish || [from.fx < -2 ? from.fx : -2.4, from.fy];
      now = {x: from.x + m.dx, y: m.y ?? from.y, rod: m.rod, slack: m.slack || 0, fx, fy};
      const n = Math.max(1, Math.round(m.secs * RATE));
      if (m.pop && !m.cast) splashes.push({t: rows.length / RATE, x: from.x + .12, y: from.y});
      for (let i = 0; i < n; i++) {
        const f = i / n, e = ease(f), go = m.hand === "reel" ? f : m.secs < .2 ? Math.sin(f * Math.PI / 2) : e;
        const wave = m.flutter ? Math.sin(f * m.secs * 7) * Math.sin(f * Math.PI) : 0;
        rows.push({x: mix(from.x, now.x, go) + wave * .05, y: m.cast ? from.y * (1 - f * f) : mix(from.y, now.y, m.fall ? f : e), rod: mix(from.rod, now.rod, Math.min(1, ease(Math.min(1, f * 1.6)))), slack: mix(from.slack, now.slack, Math.min(1, e * 1.5)),
          fx: mix(from.fx, now.fx, e), fy: mix(from.fy, now.fy, e), hand: m.hand, wave, air: !!m.cast, cam: m.cast ? now.x : null, fall: m.fall || 0});
      }
      if (m.cast && m.pop) splashes.push({t: rows.length / RATE, x: now.x, y: 0});
    }
    ends.push(rows.length / RATE);
  }
  // Speed over a fifth of a second: it leans the bait, turns the blades and shakes the body
  rows.forEach((r, i) => {
    const a = rows[Math.max(0, i - 6)], b = rows[Math.min(rows.length - 1, i + 6)], dt = Math.max(1, Math.min(rows.length - 1, i + 6) - Math.max(0, i - 6)) / RATE;
    const vx = (b.x - a.x) / dt, vy = r.air || a.air ? 0 : (b.y - a.y) / dt;
    r.go = Math.min(1, Math.hypot(vx, vy * .6) / .6);
    r.lean = Math.max(-.55, Math.min(.55, Math.atan2(vy, Math.abs(vx) + .5) * .8)) + r.wave * .35;
    far += i ? Math.hypot(r.x - rows[i - 1].x, r.y - rows[i - 1].y) : 0; r.far = far;
  });
  const last = rows.length - 1;
  // The camera follows late, so a flick shows as a dart of the bait
  const seen = rows.map(r => r.cam ?? r.x);
  rows.forEach((r, i) => { let sum = 0; for (let j = i - 36; j <= i + 36; j++) sum += seen[Math.max(0, Math.min(last, j))]; r.cam = sum / 73 + .3; });
  return {rows, ends, splashes, long: last / RATE, at(t) {
    const f = Math.max(0, Math.min(last, t * RATE)), i = Math.floor(f), a = rows[i], b = rows[Math.min(last, i + 1)], out = {hand: a.hand, air: a.air};
    for (const k of ["x", "y", "rod", "slack", "fx", "fy", "go", "lean", "far", "cam"]) out[k] = mix(a[k], b[k], f - i);
    return out;
  }};
}
