"use client";

import { useLocale } from "@/features/i18n/use-locale";

export default function PageError() {
  const { locale } = useLocale();
  const filipino = locale === "fil";
  return <main className="message-page"><section className="message-card">
    <h1>{filipino ? "Pansamantalang hindi mabuksan ang pahina" : "This page is temporarily unavailable"}</h1>
    <p>{filipino ? "Subukang i-load muli ang pahina upang magpatuloy." : "Reload this page to continue where you left off."}</p>
    <button className="button button-primary" onClick={() => window.location.reload()}>
      {filipino ? "Subukan muli" : "Try again"}
    </button>
  </section></main>;
}
