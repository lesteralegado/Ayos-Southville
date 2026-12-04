"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { Locale } from "./messages";
import { InitialLocale, useLocale } from "./use-locale";
import { pageTitle } from "./page-title";

export function LocaleShell({ initial, children }: { initial: Locale; children: ReactNode }) {
  return <InitialLocale.Provider value={initial}><DocumentLanguage />{children}</InitialLocale.Provider>;
}

function DocumentLanguage() {
  const { locale } = useLocale();
  const path = usePathname();
  const title = pageTitle(path, locale);
  useEffect(() => {
    try {
      // Mirror an existing preference for the next server render, including older installations.
      if (localStorage.getItem("ayos-locale") === locale) {
        document.cookie = "ayos-locale=" + locale + "; Path=/; Max-Age=31536000; SameSite=Lax";
      }
    } catch { /* The current document can use its in-memory preference. */ }
  }, [locale]);
  return title ? <title>{title}</title> : null;
}

export function DemoBanner() {
  const { locale } = useLocale();
  return <div className="global-demo-banner" role="status">{locale === "fil"
    ? "Demonstrasyon · Gawa-gawang datos · Hindi opisyal na serbisyo"
    : "Demonstration mode · Synthetic data · Not an official service"}</div>;
}
