import { authDestination } from "./auth-destination";
it("returns to an authorized local surface without accepting an external redirect", () => {
  expect(authDestination("/reports/AS-123?from=notification")).toBe("/reports/AS-123?from=notification");
  expect(authDestination("/account/notifications")).toBe("/account/notifications");
  for (const value of [undefined, "https://example.test", "//example.test", "/\\example.test", "/api/internal/email-delivery"]) expect(authDestination(value)).toBe("/account");
});

it("preserves supported tasks and only the approved notification context", () => {
  for (const path of ["/reports/new", "/account/privacy", "/moderation", "/administration", "/administration/operations", "/administration/measurement"]) {
    expect(authDestination(path)).toBe(path);
  }
  expect(authDestination("/account/privacy?email=resident%40example.test")).toBe("/account/privacy");
  expect(authDestination("/reports/AS-123?from=notification&email=resident%40example.test")).toBe("/reports/AS-123?from=notification");
});
