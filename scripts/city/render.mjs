// Renders the skills city: node scripts/city/render.mjs [--draft] [--out folder]
import { build } from "esbuild";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";

const has = (f) => process.argv.includes(f), value = (f, d) => (has(f) ? process.argv[process.argv.indexOf(f) + 1] : d);
const out = value("--out", "city-render.local"), draft = has("--draft");
mkdirSync(out, { recursive: true });
const { outputFiles } = await build({ entryPoints: ["scripts/city/render.ts"], bundle: true, write: false, format: "iife", target: "es2022" });
const icons = "public/assets/skills/", svgs = Object.fromEntries(readdirSync(icons).filter((f) => f.endsWith(".svg")).map((f) => [f.slice(0, -4), readFileSync(icons + f, "utf8")]));
const font = readFileSync("src/fonts/dm-sans-400-1000-latin.woff2").toString("base64");
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"] });
const page = await browser.newPage();
page.on("console", (m) => console.log(m.text())); page.on("pageerror", (e) => console.log("page error", e.message));
await page.exposeFunction("save", (name, png) => writeFileSync(`${out}/${name}`, Buffer.from(png, "base64")));
await page.setContent(`<style>@font-face{font-family:"DM Sans";font-weight:400 1000;src:url(data:font/woff2;base64,${font})}</style>`);
const view = value("--view", "0,0,1").split(",").map(Number);
await page.evaluate(([s, job]) => { window.svgs = s; window.job = job; }, [svgs, { width: Number(value("--width", draft ? 2048 : 4096)), samples: Number(value("--samples", draft ? 70 : 230)), sun: draft ? 14 : 40, view }]);
const t = Date.now();
await page.addScriptTag({ content: outputFiles[0].text });
console.log(await page.evaluate(() => window.finished), ((Date.now() - t) / 1000).toFixed(1), "s");
await browser.close();
