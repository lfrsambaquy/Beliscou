// Draws app/icon.png and app/icon-maskable.png from the SVG files here. Needs Playwright (docs/beliscou-how-to.md).
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";

const {chromium} = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch(), page = await browser.newPage({viewport: {width: 512, height: 512}});
for (const name of ["icon", "icon-maskable"]) {
  await page.setContent(`<style>body { margin: 0 } svg { display: block }</style>${readFileSync(new URL(`${name}.svg`, import.meta.url))}`);
  await page.screenshot({path: fileURLToPath(new URL(`../app/${name}.png`, import.meta.url))});
}
await browser.close();
