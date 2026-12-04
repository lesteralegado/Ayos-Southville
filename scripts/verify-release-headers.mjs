import assert from "node:assert/strict";

// Run against a local next start process built without emulator settings.
const port = Number(process.argv[2] ?? 3000);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535, "Expected a local port");
for (const path of ["/", "/sign-in", "/api/public-evidence/invalid"]) {
  const response = await fetch(`http://127.0.0.1:${port}${path}`, {
    method: path.startsWith("/api/") ? "OPTIONS" : "GET",
    redirect: "manual",
  });
  if (path.startsWith("/api/")) {
    assert.equal(response.status, 204, path);
    assert.ok(response.headers.get("allow")?.split(/,\s*/).includes("GET"), path);
  } else {
    assert.equal(response.status, 200, path);
  }
  const headers = response.headers;
  assert.equal(headers.get("x-content-type-options"), "nosniff", path);
  assert.equal(headers.get("x-frame-options"), "DENY", path);
  assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin", path);
  const policy = headers.get("content-security-policy-report-only") ?? "";
  assert.match(policy, /frame-ancestors 'none'/, path);
  assert.match(policy, /object-src 'none'/, path);
  assert.doesNotMatch(policy, /127\.0\.0\.1|unsafe-eval/, path);
}
console.log("Production response headers passed for home, sign-in, and evidence.");
