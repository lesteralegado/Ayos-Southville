"use client";

import { createContext, useContext, useEffect, useSyncExternalStore } from "react";
import type { Locale } from "./messages";

const localeEvent = "ayos-locale-change";

export const InitialLocale = createContext<Locale>("en");
let lastChoice: Locale | undefined;
let unsavedChoice: Locale | undefined;

function readLocale(initial: Locale): Locale {
  if (unsavedChoice) return unsavedChoice;
  try {
    const saved = window.localStorage.getItem("ayos-locale");
    if (saved === "en" || saved === "fil") {
      lastChoice = saved;
      return saved;
    }
    lastChoice = initial;
    return initial;
  } catch {
    return lastChoice ?? initial;
  }
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(localeEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(localeEvent, onStoreChange);
  };
}

export function useLocale() {
  const initial = useContext(InitialLocale);
  const locale = useSyncExternalStore(subscribe, () => readLocale(initial), () => initial);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  function chooseLocale(nextLocale: Locale) {
    lastChoice = nextLocale;
    try {
      window.localStorage.setItem("ayos-locale", nextLocale);
      unsavedChoice = undefined;
    } catch {
      unsavedChoice = nextLocale;
    }
    document.documentElement.lang = nextLocale;
    window.dispatchEvent(new Event(localeEvent));
  }

  return { locale, chooseLocale };
}
