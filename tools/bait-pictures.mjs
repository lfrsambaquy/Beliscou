// Draws app/bait/<id>.webp from the models in bait3d.js. Run it after changing a model. Needs Playwright.
import {createReadStream, mkdirSync, writeFileSync} from "node:fs";
import {createServer} from "node:http";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";

const {chromium} = createRequire(import.meta.url)("playwright"), APP = fileURLToPath(new URL("../app", import.meta.url));
const server = createServer((request, response) => {
  if (request.url === "/") return response.writeHead(200, {"content-type": "text/html"}).end("<!doctype html>");
  response.writeHead(200, {"content-type": "text/javascript"});
  createReadStream(APP + new URL(request.url, "http://x").pathname).on("error", () => response.end()).pipe(response);
});
await new Promise(ready => server.listen(0, "127.0.0.1", ready));
const browser = await chromium.launch({args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
const page = await browser.newPage({viewport: {width: 600, height: 500}, deviceScaleFactor: 2, reducedMotion: "reduce"});
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const pictures = await page.evaluate(async () => {
  const {ids, show} = await import("/bait3d.js"), out = {}, box = document.body.appendChild(document.createElement("div"));
  for (const id of ids) {
    if (!show(id, box)) throw Error("no WebGL");
    const live = box.querySelector("canvas"), still = Object.assign(document.createElement("canvas"), {width: 400, height: 288});
    live.style = "display: block; width: 400px; height: 288px";
    await new Promise(done => setTimeout(done, 300));
    await new Promise(done => requestAnimationFrame(() => { still.getContext("2d").drawImage(live, 0, 0, 400, 288); done(); }));   // same frame, before WebGL clears it
    out[id] = still.toDataURL("image/webp", .82).split(",")[1];
  }
  return out;
});
await browser.close(); server.close();
mkdirSync(`${APP}/bait`, {recursive: true});
for (const [id, data] of Object.entries(pictures)) writeFileSync(`${APP}/bait/${id}.webp`, Buffer.from(data, "base64"));
console.log(Object.keys(pictures).length, "pictures");
