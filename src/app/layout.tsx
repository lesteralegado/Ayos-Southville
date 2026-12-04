import PageError from "./error";
import { SessionUnavailable } from "@/features/auth/session-failure";
import { LocaleShell, DemoBanner } from "@/features/i18n/locale-shell";
import { cookies } from "next/headers";
import "./globals.css";
import { getVerifiedOperator } from "@/features/auth/session";
import { ProductNavigation } from "@/features/navigation/product-navigation";

export const viewport = { interactiveWidget: "resizes-content" } as const;

export const metadata = {
  description: "A resident-led pilot for clearer community issue reporting in Southville 1.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const actor = await getVerifiedOperator().catch(error => {
    if (error instanceof SessionUnavailable) return "unavailable" as const;
    throw error;
  });
  const locale = (await cookies()).get("ayos-locale")?.value === "fil" ? "fil" : "en";
  return (
    <html lang={locale}>
      <body><LocaleShell initial={locale}>
        {process.env.NEXT_PUBLIC_DEMO_MODE === "true" && <DemoBanner />}
        {actor === "unavailable" ? <PageError /> : <>
          <ProductNavigation roles={actor?.roles} signedIn={!!actor} />
          <div id="main-content" tabIndex={-1}>{children}</div>
        </>}
      </LocaleShell></body>
    </html>
  );
}
