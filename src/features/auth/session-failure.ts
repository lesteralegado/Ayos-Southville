const invalidCredentials = new Set([
  "auth/argument-error", "auth/invalid-argument", "auth/invalid-id-token",
  "auth/id-token-expired", "auth/id-token-revoked", "auth/invalid-session-cookie",
  "auth/session-cookie-expired", "auth/session-cookie-revoked",
  "auth/user-disabled", "auth/user-not-found",
]);

export function invalidSessionCredential(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error
    && typeof error.code === "string" && invalidCredentials.has(error.code);
}

export class SessionUnavailable extends Error {
  constructor() { super("The account service is temporarily unavailable."); }
}
