import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer, request } from "node:http";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "@playwright/test";
import { createServer as createVite } from "vite";

// Keep the production browser bundle and HTTP transfer intact. Only the
// discovery data source is synthetic. No Firebase credentials are needed.
const build = (await readFile(".next/BUILD_ID", "utf8")).trim();
const vite = await createVite({ configFile: false, server: { middlewareMode: true, hmr: false } });
const { createDiscoveryModule } = await vite.ssrLoadModule("/src/features/reports/discovery-module.ts");
const categories = ["streetlights", "roads-drainage"].map(id => ({ id, active: true, label: { en: id, fil: id } }));
const records = Array.from({ length: 500 }, (_, i) => ({
  approved: true, reference: "AS-" + String(i).padStart(4, "0"), category: categories[i % 2].id,
  status: "Assigned", submittedAt: "2026-10-01T00:00:00Z",
  publicSummary: "Synthetic concern " + i, publicArea: "Court",
  ...(i % 4 ? { publicLocation: { latitude: 14.28 + i / 100000, longitude: 121.127 } } : {}),
  timeline: [], media: [],
}));
let volume = 0;
const discovery = createDiscoveryModule({ read: async () => records.slice(0, volume) });
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "4183"], { env: { ...process.env, NODE_ENV: "production" }, windowsHide: true, stdio: ["ignore", "pipe", "inherit"] });
let startup = "";
next.stdout.on("data", chunk => { startup += chunk.toString(); });
const proxy = createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  if (url.pathname === "/api/public-reports") {
    const result = await discovery.list(url.searchParams);
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    return res.end(JSON.stringify({ ...result, categories }));
  }
  const upstream = request({ hostname: "127.0.0.1", port: 4183, path: req.url, method: req.method, headers: req.headers }, response => {
    res.writeHead(response.statusCode, response.headers);
    response.pipe(res);
  });
  upstream.on("error", () => { res.writeHead(502); res.end(); });
  req.pipe(upstream);
});
let browser;
try {
  await new Promise(resolve => proxy.listen(0, "127.0.0.1", resolve));
  const base = "http://127.0.0.1:" + proxy.address().port;
  let ready = false;
  for (let i = 0; i < 60 && next.exitCode === null; i++) {
    if (/ready in/i.test(startup) && (await fetch(base)).ok) { ready = true; break; }
    await delay(250);
  }
  assert.ok(ready && next.exitCode === null, "Local production build must be running");
  browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  console.log(JSON.stringify({ build, chromium: browser.version() }));
  for (volume of [0, 500]) {
    for (let run = 1; run <= 3; run++) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 93750 });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      const urls = [];
      page.on("request", r => urls.push(r.url()));
      await page.route("https://tile.openstreetmap.org/**", route => route.abort());
      const result = { volume, run };
      async function measure(key, action, settled) {
        const start = performance.now();
        await action();
        await settled();
        result[key] = Math.round(performance.now() - start);
      }
      const cards = page.locator(".report-card");
      await measure("loadMs", () => page.goto(base, { waitUntil: "commit" }), () =>
        volume ? page.locator("#report-AS-0000").waitFor() : page.locator("#reports .empty-state").waitFor());
      result.jsBytes = await page.evaluate(() => performance.getEntriesByType("resource").filter(e => new URL(e.name).pathname.endsWith(".js")).reduce((n,e) => n + e.transferSize, 0));
      if (volume) {
        await measure("filterMs", () => page.getByLabel("Category", { exact: true }).selectOption("streetlights"), () => page.locator(".results-count").filter({ hasText: "250 approved reports" }).waitFor());
        await measure("pageMs", () => page.getByRole("button", { name: "Next page" }).click(), () => page.locator("#report-AS-0040").waitFor());
        await measure("backMs", () => page.goBack(), () => page.locator("#report-AS-0000").waitFor());
        const ids = await cards.evaluateAll(nodes => nodes.map(n => n.id));
        assert.equal(ids.length, 20);
        assert.equal(await page.locator(".maplibregl-canvas").count(), 0);
        assert.ok(!urls.some(url => /maplibre-gl-worker|tile.openstreetmap/.test(url)));
        const beforeMap = urls.filter(url => url.includes("/api/public-reports")).length;
        await measure("mapMs", () => page.getByRole("button", { name: "Map", exact: true }).click(), () => page.waitForFunction(() => document.querySelectorAll(".public-map-marker").length === 10));
        const markerReferences = await page.locator(".public-map-marker").evaluateAll(nodes => nodes.flatMap(n => n.dataset.references.split(",")).sort());
        const expectedPins = records.filter(r => r.publicLocation && ids.includes("report-" + r.reference)).map(r => r.reference).sort();
        assert.deepEqual(markerReferences, expectedPins);
        assert.equal(urls.filter(url => url.includes("/api/public-reports")).length, beforeMap);
        assert.deepEqual(await cards.evaluateAll(nodes => nodes.map(n => n.id)), ids);
      }
      result.discoveryRequests = urls.filter(url => url.includes("/api/public-reports")).length;
      result.summaryRequests = urls.filter(url => url.includes("summary=1")).length;
      console.log(JSON.stringify(result));
      await context.close();
    }
  }
} finally {
  await browser?.close();
  proxy.close();
  next.kill();
  await vite.close();
}
