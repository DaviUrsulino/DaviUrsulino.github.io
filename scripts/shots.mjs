// Prints dos capítulos do voo, para revisão visual da cidade.
// Uso: node scripts/shots.mjs <fase 0..1> <pasta de saída> <id do capítulo> [...]
// Precisa do build servido em http://localhost:4173 (python3 -m http.server 4173 -d out).
import { chromium } from "@playwright/test";
const [phase, outDir, ...ids] = process.argv.slice(2);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
await p.goto("http://localhost:4173/pt/?debug", { waitUntil: "load" });
await p.waitForFunction(() => window.__flight, null, { timeout: 60000 });
await p.evaluate((ph) => Object.assign(window.__flight, { phase: Number(ph), paused: true, rain: "off" }), phase);
await p.waitForTimeout(25000);
for (const id of ids) {
  await p.evaluate((i) => scrollTo(0, (document.getElementById(i)?.offsetTop ?? 0) + 100), id);
  await p.waitForTimeout(7000);
  await p.screenshot({ path: `${outDir}/${id}.png`, timeout: 180000 });
}
await b.close();
