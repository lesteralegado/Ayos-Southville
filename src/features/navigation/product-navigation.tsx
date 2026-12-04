"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "@/features/i18n/use-locale";
import { navigationCopy, canOperateReports } from "./navigation-copy";
import { useEffect, useRef, useState } from "react";

export function ProductNavigation({ roles = [], signedIn = false }: { roles?: readonly string[]; signedIn?: boolean }) {
  const pathname = usePathname();
  const { locale, chooseLocale } = useLocale();
  const fil = locale === "fil";
  const copy = navigationCopy[locale];
  const menuButton = useRef<HTMLButtonElement>(null);
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menuOpen = menuPath !== null && menuPath === pathname;
  const [reportCount, setReportCount] = useState<number | null>(null);
  useEffect(() => {
    if (!signedIn) return;
    const controller = new AbortController();
    const refresh = () => { void fetch("/api/reports?summary=1", { cache: "no-store", signal: controller.signal }).then(response => response.ok ? response.json() : null).then(value => { if (!controller.signal.aborted && Number.isSafeInteger(value?.reportCount) && value.reportCount >= 0) setReportCount(value.reportCount); }).catch(() => {}); };
    refresh(); window.addEventListener("ayos-updates-changed", refresh);
    return () => { controller.abort(); window.removeEventListener("ayos-updates-changed", refresh); };
  }, [signedIn, pathname]);
  const links = [
    { href: "/", label: copy.community, active: pathname === "/" || (pathname?.startsWith("/reports/") && pathname !== "/reports/new") },
    ...(signedIn ? [{ href: "/reports/new", label: copy.report, active: pathname === "/reports/new" },
    { href: "/account/reports", label: copy.mine, active: pathname?.startsWith("/account/reports") || pathname === "/account/notifications" }] : []),
    ...(signedIn && canOperateReports(roles)
      ? [{ href: "/moderation", label: copy.operations, active: pathname === "/moderation" }] : []),
    ...(signedIn ? [{ href: "/account", label: copy.account, active: pathname === "/account" || pathname?.startsWith("/administration") || pathname === "/account/privacy" }] : []),
  ];
  return <header className="product-header">
    <a className="skip-link" href="#main-content" onClick={event => {
      const main = document.querySelector<HTMLElement>("#main-content main");
      if (main) {
        event.preventDefault();
        main.tabIndex = -1;
        main.focus();
      }
    }}>{fil ? "Lumaktaw sa pangunahing nilalaman" : "Skip to main content"}</a>
    <Link className="brand" href="/"><span className="mark" aria-hidden="true"><svg viewBox="0 0 36 36"><path d="M7 19.5 14.5 27 29 10.5" /></svg></span>Ayos Southville</Link>
    <nav aria-label={copy.primary} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setMenuPath(null);
    }} onKeyDown={event => {
      if (event.key === "Escape" && menuOpen) {
        setMenuPath(null);
        menuButton.current?.focus();
      }
    }}>
      <button type="button" ref={menuButton} className="navigation-menu" aria-expanded={menuOpen}
        aria-controls="navigation-links" onClick={() => setMenuPath(menuOpen ? null : pathname)}>Menu</button>
      <div className="navigation-links" id="navigation-links" data-open={menuOpen}>
        {links.map(link => (
          <Link key={link.href} href={link.href} onClick={() => setMenuPath(null)}
            className={link.href === "/reports/new" ? "navigation-primary" : undefined}
            aria-current={link.active ? "page" : undefined}>
            {link.label}
            {link.href === "/account/reports" && reportCount !== null &&
              <span className="unread-indicator" aria-label={copy.reportCount + ": " + reportCount}>{reportCount}</span>}
          </Link>
        ))}
      </div>
    </nav>
    <div className="product-utilities">
      {!signedIn && <Link href="/sign-in">{copy.signIn}</Link>}
      <button type="button" className="language-button" onClick={() => chooseLocale(fil ? "en" : "fil")}>{fil ? "English" : "Filipino"}</button>
    </div>
  </header>;
}
