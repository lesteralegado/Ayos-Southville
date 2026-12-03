const account = "/account";
const destinations = new Set([
  account, "/account/privacy", "/account/reports", "/account/notifications",
  "/reports/new", "/moderation", "/administration", "/administration/operations",
  "/administration/measurement",
]);

export function authDestination(value?: string | string[]) {
  if (typeof value !== "string") return account;
  const [path, query] = value.split("?", 2);
  if (destinations.has(path)) return path;
  if (!/^\/reports\/[A-Z0-9-]{3,80}$/.test(path)) return account;
  return new URLSearchParams(query).get("from") === "notification"
    ? path + "?from=notification" : path;
}

export function authStep(path: "/sign-in" | "/register" | "/register/check-email", next?: string | string[]) {
  const destination = authDestination(next);
  return destination === account ? path : path + "?next=" + encodeURIComponent(destination);
}
