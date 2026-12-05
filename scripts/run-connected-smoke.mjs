// Invoked by the Firebase CLI inside a new, disposable emulator project.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "@playwright/test";
import { assertLocalEmulatorServer } from "../src/lib/firebase/local-emulator.ts";

assert.ok(assertLocalEmulatorServer(process.env));
const base = "http://127.0.0.1:3001";
async function run(script) {
  const child = spawn(process.execPath, [script], { stdio: "inherit", windowsHide: true });
  assert.equal((await once(child, "exit"))[0], 0, script);
}
console.log("Chromium browser automation with synthetic Firebase Auth, Firestore and Storage. Physical devices and hosted services are untested. External map tiles are blocked in the map scenario.");
await run("scripts/seed-local-emulators.mjs");
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-H", "127.0.0.1", "-p", "3001"], {
  windowsHide: true, stdio: ["ignore", "pipe", "inherit"],
});
let ready = false;
let startupOutput = "";
server.stdout.on("data", chunk => { process.stdout.write(chunk); if (!ready) { startupOutput = (startupOutput + chunk).slice(-4096); ready = /ready in/i.test(startupOutput); } });
let browser;
try {
  for (let i = 0; i < 240 && !ready && server.exitCode === null; i++) await delay(250);
  assert.ok(ready && server.exitCode === null, "The isolated application must start on port 3001");
  await run("scripts/verify-local-demo.mjs");
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ?? chromium.executablePath(), args: ["--enable-unsafe-swiftshader"] });
  for (const [user, task, destination, heading] of [
    ["resident", "/account/notifications", "/account/reports#notifications", "Updates"],
    ["owner", "/moderation", "/moderation", "Report operations"],
    ["resident", "/moderation", "/account", /LocalResident/],
  ]) {
    const page = await browser.newPage();
    await page.goto(base + task);
    await page.waitForURL(url => url.pathname === "/sign-in" && url.searchParams.get("next") === task);
    await page.getByLabel("Email address", { exact: true }).fill("local-" + user + "@example.test");
    await page.getByLabel("Password", { exact: true }).fill("LocalTestOnly-2026!");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL(base + destination);
    await page.getByRole("heading", { name: heading }).waitFor();
    console.log("PASS", user, task, "landed at", destination);
    await page.close();
  }
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get() { throw new DOMException("Storage blocked", "SecurityError"); } });
  });
  // The exercise uses a landmark-only report. External tile availability is independent.
  await page.route("https://tile.openstreetmap.org/**", route => route.abort());
  await page.goto(base);
  const report = page.getByRole("heading", { name: "SYNTHETIC TEST: streetlight near a covered court.", exact: true });
  await report.waitFor();
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  async function accessible(stage) {
    const violations = await page.evaluate(async () => (await window.axe.run("main", {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] },
    })).violations.map(v => ({ id: v.id, targets: v.nodes.map(n => n.target) })));
    assert.deepEqual(violations, [], stage);
    console.log("PASS axe", stage);
  }
  await accessible("public results");
  await page.getByRole("button", { name: "Filipino", exact: true }).click();
  await page.getByRole("button", { name: "Mapa", exact: true }).waitFor();
  assert.equal(await page.locator("html").getAttribute("lang"), "fil");
  await page.getByRole("button", { name: "English", exact: true }).click();
  const category = page.getByLabel("Category", { exact: true });
  await category.selectOption("roads-drainage");
  await page.waitForURL(url => url.searchParams.get("category") === "roads-drainage");
  await report.waitFor({ state: "hidden" });
  await category.selectOption("streetlights");
  await page.waitForURL(url => url.searchParams.get("category") === "streetlights");
  await report.waitFor();
  await accessible("filtered results");
  await page.getByRole("button", { name: "Map", exact: true }).click();
  await page.locator(".maplibregl-canvas").waitFor();
  await report.waitFor();
  await accessible("map with landmark-only list alternative");
  await report.getByRole("link").click();
  await page.waitForURL(url => url.pathname.startsWith("/reports/"));
  await report.waitFor();
  console.log("PASS blocked storage, language change, filtered map/list and public detail. No automated scenarios skipped. Firebase providers emulated; external tiles blocked. Physical devices and hosted services untested.");
} finally {
  await browser?.close();
  server.kill();
}
