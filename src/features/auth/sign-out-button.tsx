"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/features/i18n/use-locale";

import { clearResidentDeviceDraft } from "@/features/reports/evidence-drafts";

export function SignOutButton({ residentUid }: { residentUid?: string }) {
  const [clearDevice, setClearDevice] = useState(false);
  const router = useRouter();
  const { locale } = useLocale();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function signOut() {
    setPending(true);
    setError("");
    try {
      let cleanupFailed = false;
      if (clearDevice && residentUid) {
        try { await clearResidentDeviceDraft(residentUid); } catch { cleanupFailed = true; }
      }
      const response = await fetch("/api/session", { method: "DELETE" });
      if (!response.ok) throw new Error("Sign out failed");
      if (cleanupFailed) window.alert(locale === "fil" ? "Naka-sign out na. Hindi makumpirmang nabura ang draft. Mag-sign in muli gamit ang parehong account at subukang burahin ang draft." : "Signed out. Draft removal could not be confirmed. Sign back in with the same account and try clearing your draft again.");
      router.push("/");
      router.refresh();
    } catch {
      setError(locale === "fil" ? "Hindi makapag-sign out. Subukan muli." : "Could not sign out. Try again.");
      setPending(false);
    }
  }
  const label = pending ? (locale === "fil" ? "Nagsa-sign out…" : "Signing out…") : (locale === "fil" ? "Mag-sign out" : "Sign out");
  return <>{residentUid && <label><input type="checkbox" checked={clearDevice} disabled={pending} onChange={event => setClearDevice(event.target.checked)} />{locale === "fil" ? "Burahin ang aking draft sa device sa pag-sign out" : "Clear my device draft when signing out"}</label>}<p className="form-error" role="alert" aria-live="polite">{error}</p><button className="button button-dark" type="button" disabled={pending} onClick={signOut}>{label}</button></>;
}
