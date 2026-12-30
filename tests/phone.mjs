// A whole fishing trip on three phone sizes, against the built site/. Needs Playwright (docs/beliscou-how-to.md).
//   python3 build.py --sample && node tests/phone.mjs [folder for screenshots]
import assert from "node:assert/strict";
import {createReadStream, existsSync, mkdirSync} from "node:fs";
import {createServer} from "node:http";
import {createRequire} from "node:module";
import {extname, join} from "node:path";
import {fileURLToPath} from "node:url";

const {chromium, devices} = createRequire(import.meta.url)("playwright");
const SITE = fileURLToPath(new URL("../site/", import.meta.url)), SHOTS = process.argv[2];
const TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp"};
// `places`: how many must show without scrolling.
const PHONES = [{device: "iPhone 13", places: 2}, {device: "iPhone SE (3rd gen)", places: 2, dark: true}, {device: "iPhone SE", places: 0}];

assert.ok(existsSync(join(SITE, "index.html")), "build first: python3 build.py --sample");
if (SHOTS) mkdirSync(SHOTS, {recursive: true});
const server = createServer((request, response) => {
  const path = new URL(request.url, "http://x").pathname, file = join(SITE, path === "/" ? "index.html" : path);
  if (!file.startsWith(SITE) || !existsSync(file)) return response.writeHead(404).end();
  response.writeHead(200, {"content-type": TYPES[extname(file)] || "text/plain"});
  createReadStream(file).pipe(response);
});
await new Promise(ready => server.listen(0, "127.0.0.1", ready));
const HOME = `http://127.0.0.1:${server.address().port}/`;

async function trip(browser, {device, places, dark}) {
  const context = await browser.newContext({...devices[device], defaultBrowserType: undefined, deviceScaleFactor: 1, colorScheme: dark ? "dark" : "light", serviceWorkers: "block"});
  await context.route(url => !url.href.startsWith(HOME), route => route.abort());   // no outside service: the app must cope
  const page = await context.newPage(), errors = [], $ = selector => page.locator(selector);
  page.setDefaultTimeout(5000);
  page.on("pageerror", e => errors.push(e.message));

  const shot = name => SHOTS && page.screenshot({path: join(SHOTS, `${device.replace(/\W+/g, "-")}-${name}.png`)});
  const tabsTop = () => page.evaluate(() => document.querySelector("nav").getBoundingClientRect().top);
  /** Nothing sticks out sideways. Text inside a closed card does not count. */
  const fits = async where => {
    const out = await page.evaluate(() => [...document.querySelectorAll("#brand *, header *, main *, nav *, dialog *")]
      .filter(e => e.getClientRects().length && !e.parentElement.closest("svg") && !e.closest(".leaflet-container, .sr, datalist, option, details:not([open]) > :not(summary)"))
      .filter(e => e.getBoundingClientRect().right > screen.width + .5).map(e => e.outerHTML.slice(0, 80)));
    assert.deepEqual(out, [], `${where} sticks out`);
  };
  /** Taps only what can be reached without scrolling. */
  const reach = async target => {
    const box = await target.boundingBox();
    assert.ok(box.y + box.height <= await tabsTop() + .5, `out of reach: ${await target.innerText()}`);
    await target.tap();
  };
  const trips = () => page.evaluate(() => JSON.parse(localStorage["pesca:trips"]).v);

  // Places
  await page.goto(HOME);
  await $("#town option").nth(10).waitFor({state: "attached"});
  assert.ok(await $("#brand .logo").isVisible(), "the logo shows");

  // The first trip, before any place is chosen
  await $("#begin").tap();
  for (const s of await $("dialog summary").all()) await s.tap();
  assert.deepEqual([await $("dialog .knot").count(), await $("dialog .part").count()], [12, 8]);
  await fits("Guide"); await shot("guide");
  await $("button:text-is('Ver amarrar em 3D')").first().tap();
  await $("dialog canvas").waitFor();
  await $("dialog button:text-is('Fechar')").last().tap();
  await $("canvas").waitFor({state: "detached"});
  await $("dialog button:text-is('Fechar')").tap();
  await $("dialog").waitFor({state: "detached"});
  await $("#town").selectOption("Caxias do Sul");
  await $("#list summary").first().waitFor();
  await page.waitForTimeout(500);
  await fits("Places"); await shot("places");
  const top = await tabsTop(), seen = await $("#list summary").evaluateAll((all, y) => all.filter(e => e.getBoundingClientRect().bottom <= y).length, top);
  assert.ok(seen >= places, `${seen} places without scrolling, expected ${places}`);

  // Three taps for the first fish: photo, bait, save. The bait is remembered for the next one.
  await $("#list .pond summary").first().tap();
  await $("#list [open] button:text-is('Pescar aqui')").tap();
  await reach($(".tap").first());
  assert.ok(await $(".saverow .big").isDisabled(), "a bait is needed first");
  await fits("Catch"); await shot("catch");
  await reach($(".chip:text-is('Milho')"));
  await reach($(".saverow .big"));
  await reach($(".tap").first());
  await reach($(".step").last());
  await reach($(".saverow .big"));
  let [now] = await trips();
  assert.deepEqual(now.catches.map(c => [c.n, c.bait, c.kind, c.kept]), [[1, "Milho", "natural", false], [2, "Milho", "natural", false]]);

  // Correct the last one, then a fish and a bait that are on no list
  await $("button:text-is('Corrigir')").first().tap();
  await $(".panel input[type=number]").fill("31");

  // The ruler, from the catch: set once with a card, then it measures on in whole centimetres
  await $(".panel button:text-is('Medir na régua')").tap();
  await fits("Card"); await shot("card");
  const [slide, face, foot] = await Promise.all(["dialog input", ".ruler svg", "dialog .saverow"].map(s => $(s).boundingBox()));
  assert.ok(foot.y - 56 >= face.y + face.height - slide.y, "the slider and the whole card fit on the screen together");
  await $("dialog input").fill("60");
  await $("button:text-is('Está igual')").tap();
  assert.equal(await page.evaluate(() => JSON.parse(localStorage["pesca:scale"]).v), 60);
  const cm = await $(".ruler line").evaluateAll(all => all[10].getBoundingClientRect().top - all[0].getBoundingClientRect().top);
  assert.ok(Math.abs(cm - 60) < .1, `1 cm is ${cm} px`);
  await $("dialog .saverow .big").tap();
  assert.ok(+await $(".ruler text").first().textContent() > 0);
  await fits("Ruler"); await shot("ruler");
  await $("dialog button:text-is('Fechar')").tap();
  await $(".saverow .big").tap();
  await $(".grid select").selectOption("outro");
  await $(".chip:text-is('Outra')").tap();
  await $(".panel input[type=text]").fill("Isca do vô");
  await $(".panel label:has-text('artificial')").tap();
  await $(".saverow .big").tap();
  [now] = await trips();
  assert.equal(now.catches[1].cm, 31);
  assert.deepEqual([now.catches[2].fish, now.catches[2].bait, now.catches[2].kind, now.natural, now.artificial], ["outro", "Isca do vô", "artificial", true, true]);

  // Opening the app again goes straight to the trip; then it ends
  await page.evaluate(() => { const saved = JSON.parse(localStorage["pesca:trips"]); saved.v[0].start -= 36e5; localStorage["pesca:trips"] = JSON.stringify(saved); });
  await page.reload();
  await $("nav .live").waitFor();
  assert.equal(await $("nav [aria-current]").innerText(), "Diário");
  await fits("Trip"); await shot("trip");
  await $("button:text-is('Terminar pescaria')").tap();
  await $("nav .live").waitFor({state: "detached"});

  // A past trip
  await $("button:text-is('Anotar uma passada')").tap();
  await $(".tap").first().tap();
  await $(".chip").first().tap();
  await $(".saverow .big").tap();
  await $("button:text-is('Guardar pescaria')").tap();
  const all = await trips();
  assert.ok(all.length === 2 && all.every(t => t.end && !t.draft));

  for (const name of ["fish", "weather", "rules", "where"]) {
    await $(`[data-tab=${name}]`).tap();
    await fits(name); await shot(name);
  }

  // A river: its fish on the card, and each one opens its baits
  await $("[data-filter=rio]").tap();
  const river = $("#list details").first();
  await river.locator("summary").tap();
  await fits("River"); await shot("river");
  assert.ok(await river.locator(".row").count() >= 3 && !(await river.innerText()).split("\n").includes("0"), "the card of a river");
  const pick = river.locator(".pick").first(), name = await pick.innerText();
  await pick.tap();
  await $(`details.fish[open] summary b:text-is("${name.replace(" (soltar)", "")}")`).first().waitFor();

  // Baits: from a fish to its bait in 3D, and back
  await $("details.fish[open] .pick").first().tap();
  const bait = $("#baits details[open]");
  await bait.locator("canvas").waitFor();
  await page.waitForTimeout(400);
  await fits("Bait"); await shot("bait");
  const drawn = await bait.locator("canvas").evaluate(c => new Promise(done => requestAnimationFrame(() => { const t = document.createElement("canvas"); t.width = t.height = 60; const x = t.getContext("2d"); x.drawImage(c, 0, 0, 60, 60); done(x.getImageData(0, 0, 60, 60).data.filter((v, i) => i % 4 === 3 && v > 200).length); })));
  assert.ok(drawn > 40, `the bait is drawn: ${drawn}`);
  await bait.locator("summary").tap();
  await $("canvas").waitFor({state: "detached"});   // a closed card stops the 3D
  await $("[data-view=baits]").scrollIntoViewIfNeeded();
  assert.ok(await $("#baits details").count() >= 10);
  await fits("Baits"); await shot("baits");
  await $("#baits summary").first().tap();
  await $("#baits [open] .pick").first().tap();
  await $("#fish details[open]").first().waitFor();
  assert.ok(await $("#baits").isHidden() && await $("#baits canvas").count() <= 1);

  // A knot ties itself, waits for the next step, and can be dragged along
  await $("[data-view=knots]").tap();
  await $("#knots summary").nth(1).tap();
  const knot = $("#knots details[open]");
  await knot.locator("canvas").waitFor();
  await page.waitForFunction(() => +document.querySelector("#knots [open] input").value === 1, null, {timeout: 12000});
  await knot.locator("button:text-is('Próximo passo')").tap();
  assert.match(await knot.locator(".say").innerText(), /^2 de 4/);
  await page.waitForFunction(() => +document.querySelector("#knots [open] input").value > 1.1);
  await knot.locator("input").fill("3.5");
  assert.match(await knot.locator(".say").innerText(), /^4 de 4/);
  await fits("Knots"); await shot("knots");
  await knot.locator("summary").tap();
  await $("canvas").waitFor({state: "detached"});

  // The legal size on a fish card, and which fish is this?
  await $("#fish details:has(summary b:text-is('Traíra'))").evaluate(d => { d.open = true; });
  assert.match(await $("#fish details:has(summary b:text-is('Traíra'))").innerText(), /30 cm/);
  await $("[data-view=which]").tap();
  await $("[data-look=couro]").tap(); await $("[data-look=pintas]").tap();
  assert.equal(await $("[data-look=couro]").getAttribute("aria-pressed"), "true");
  await fits("Which fish"); await shot("which");
  await $(".guess:has-text('Pintado-amarelo')").tap();
  await $("#fish details[open] summary b:text-is('Pintado-amarelo')").waitFor();

  assert.deepEqual(errors, []);
  await context.close();
  return `${device}: ok, ${seen} places without scrolling`;
}

const browser = await chromium.launch();
const results = await Promise.allSettled(PHONES.map(phone => trip(browser, phone)));
await browser.close(); server.close();
results.forEach((r, i) => console.log(r.value || `${PHONES[i].device}: ${r.reason.stack}`));
process.exitCode = results.every(r => r.status === "fulfilled") ? 0 : 1;
