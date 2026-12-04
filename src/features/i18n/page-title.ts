import { navigationCopy } from "@/features/navigation/navigation-copy";
import type { Locale } from "./messages";

const titles: Record<string, keyof typeof navigationCopy.en | Record<Locale, string>> = {
  "/": "community",
  "/sign-in": "signIn",
  "/register": { en: "Create account", fil: "Gumawa ng account" },
  "/register/check-email": { en: "Check your inbox", fil: "Tingnan ang iyong inbox" },
  "/reports/new": "report",
  "/reports/[reference]": { en: "Report details", fil: "Detalye ng ulat" },
  "/account": "account",
  "/account/reports": "mine",
  "/account/notifications": { en: "Updates", fil: "Mga update" },
  "/account/privacy": { en: "Privacy and my data", fil: "Privacy at aking datos" },
  "/moderation": "operations",
  "/administration": { en: "Administration", fil: "Pamamahala" },
  "/administration/operations": { en: "Pilot privacy operations", fil: "Pamamahala ng privacy sa pilot" },
  "/administration/measurement": { en: "Pilot measurement", fil: "Pagsukat ng pilot" },
  "/privacy": "privacy",
  "/insights": "insights",
  "/pilot": "pilot",
};

export function pageTitle(pathname: string, locale: Locale) {
  const route = titles[pathname] ?? (/^\/reports\/[^/]+$/.test(pathname) ? titles["/reports/[reference]"] : undefined);
  if (!route) return undefined;
  const label = typeof route === "string" ? navigationCopy[locale][route] : route[locale];
  return label + " · Ayos Southville";
}
