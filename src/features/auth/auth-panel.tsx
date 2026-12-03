"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useState } from "react";
import { createUserWithEmailAndPassword, deleteUser, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updateProfile } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { useLocale } from "@/features/i18n/use-locale";
import { getFirebaseClient, getSessionlessAuth } from "@/lib/firebase/client";
import { authDestination, authStep } from "./auth-destination";

type AuthPanelProps = {
  mode: "register" | "sign-in";
  nextPath?: string;
};

const authCopy = {
  en: {
    forgot: "Forgot password?", reset: "Send reset link", back: "Back to sign in",
    resetNotice: "If this address can receive a password reset, check your inbox.",
    passwordHelp: "Use at least 8 characters.", resendHelp: "To request another verification email, sign in with your email and password.",
    unavailable: "The account service is temporarily unavailable. Please try again.",
    denied: "This action is unavailable. Contact the pilot desk if you need help.",
    limited: "Too many attempts. Wait before trying again.",
    expired: "Your sign-in expired. Sign in again to continue.",
    registerTitle: "Join the resident pilot",
    signInTitle: "Welcome back",
    registerLead: "Create a verified account to report concerns and follow progress.",
    signInLead: "Sign in to see your reports and resident-only actions.",
    email: "Email address",
    alias: "Public alias",
    password: "Password",
    privacy: "Your email stays private. Neighbors will only see your public alias.",
    registerAction: "Create account",
    signInAction: "Sign in",
    registerSwitch: "Already a member? Sign in",
    signInSwitch: "New to the pilot? Create an account",
    language: "Filipino",
    pilotKicker: "Southville 1 · Resident-led pilot",
    introBefore: "Progress starts with",
    introAccent: "being heard.",
    introLead: "Verified accounts help keep community reports useful while your private identity stays protected.",
    pending: "Please wait…",
  },
  fil: {
    forgot: "Nakalimutan ang password?", reset: "Ipadala ang reset link", back: "Bumalik sa pag-sign in",
    resetNotice: "Kung maaaring mag-reset ng password ang address na ito, tingnan ang iyong inbox.",
    passwordHelp: "Gumamit ng hindi bababa sa 8 character.", resendHelp: "Para makatanggap muli ng verification email, mag-sign in gamit ang email at password mo.",
    unavailable: "Pansamantalang hindi magamit ang serbisyo ng account. Subukan muli.",
    denied: "Hindi magagamit ang gawaing ito. Makipag-ugnayan sa pilot desk para sa tulong.",
    limited: "Masyadong maraming pagsubok. Maghintay bago subukan muli.",
    expired: "Nag-expire ang pag-sign in mo. Mag-sign in muli upang magpatuloy.",
    registerTitle: "Sumali sa pilot ng mga residente",
    signInTitle: "Maligayang pagbabalik",
    registerLead: "Gumawa ng verified account upang mag-ulat at sumubaybay ng progreso.",
    signInLead: "Mag-sign in upang makita ang iyong mga ulat at resident-only na gawain.",
    email: "Email address",
    alias: "Pampublikong alias",
    password: "Password",
    privacy: "Mananatiling pribado ang email mo. Pampublikong alias lang ang makikita ng mga kapitbahay.",
    registerAction: "Gumawa ng account",
    signInAction: "Mag-sign in",
    registerSwitch: "May account na? Mag-sign in",
    signInSwitch: "Bago sa pilot? Gumawa ng account",
    language: "English",
    pilotKicker: "Southville 1 · Pilot ng mga residente",
    introBefore: "Nagsisimula ang progreso sa",
    introAccent: "pakikinig.",
    introLead: "Tumutulong ang verified accounts na manatiling kapaki-pakinabang ang mga ulat habang protektado ang iyong pribadong pagkakakilanlan.",
    pending: "Sandali lang…",
  },
} as const;

export function AuthPanel({ mode, nextPath }: AuthPanelProps) {
  const router = useRouter();
  const { locale } = useLocale();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const copy = authCopy[locale];
  const isRegister = mode === "register";

  const [resetting, setResetting] = useState(false);
  const [notice, setNotice] = useState("");
  const signInPath = authStep("/sign-in", nextPath);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setNotice("");
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    let destination: string | undefined;
    let auth: Awaited<ReturnType<typeof getSessionlessAuth>> | undefined;
    try {
      auth = await getSessionlessAuth();
      const settings = { url: window.location.origin + signInPath };
      auth.languageCode = locale;
      if (resetting) {
        await sendPasswordResetEmail(auth, email, settings);
        setNotice(copy.resetNotice);
        return;
      }
      if (isRegister) {
        const publicAlias = String(formData.get("publicAlias") ?? "").trim();
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        const profileRef = doc(getFirebaseClient().db, "residentProfiles", credential.user.uid);
        try {
          await updateProfile(credential.user, { displayName: publicAlias });
          await sendEmailVerification(credential.user, settings);
          await setDoc(profileRef, { publicAlias, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        } catch (registrationError) {
          await deleteUser(credential.user).catch(() => undefined);
          throw registrationError;
        }
        destination = authStep("/register/check-email", nextPath);
      } else {
        const credential = await signInWithEmailAndPassword(auth, email, password);
        if (!credential.user.emailVerified) {
          await sendEmailVerification(credential.user, settings);
          setError(locale === "fil" ? "I-verify muna ang email. Nagpadala kami ng bagong link." : "Verify your email first. We sent a new link.");
          return;
        }
        const idToken = await credential.user.getIdToken(true);
        const response = await fetch("/api/session", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ idToken }) });
        if (!response.ok) {
          const messages: Record<number, string> = { 401: copy.expired, 403: copy.denied, 429: copy.limited };
          setError(messages[response.status] ?? copy.unavailable);
          return;
        }
        destination = authDestination(nextPath);
      }
    } catch (failure) {
      const code = failure && typeof failure === "object" && "code" in failure ? failure.code : "";
      if (resetting && code === "auth/user-not-found") setNotice(copy.resetNotice);
      else if (code === "auth/too-many-requests") setError(copy.limited);
      else if (failure instanceof TypeError || ["auth/network-request-failed", "auth/internal-error"].includes(String(code))) setError(copy.unavailable);
      else setError(locale === "fil" ? "Hindi natuloy. Suriin ang detalye at subukan muli." : "That did not work. Check your details and try again.");
    } finally {
      try {
        if (auth && !resetting) await signOut(auth);
      } catch {
        // A full navigation clears the in-memory Firebase identity.
        if (destination) window.location.assign(destination);
        else setError(copy.unavailable);
        destination = undefined;
      }
      setPending(false);
    }
    if (destination) {
      router.push(destination);
      router.refresh();
    }
  }

  return (
    <main className="auth-page" data-mode={mode}>
      <section className="auth-intro">
        <div>
          <h1>{copy.introBefore} <em>{copy.introAccent}</em></h1>
          <p>{copy.introLead}</p>
        </div>
      </section>
      <section className="auth-form-wrap">
        <div className="auth-form-card">
          <h2>{resetting ? copy.forgot : isRegister ? copy.registerTitle : copy.signInTitle}</h2>
          <p>{isRegister ? copy.registerLead : copy.signInLead}</p>
          <form onSubmit={submit}>
            <label htmlFor={`${mode}-email`}>{copy.email}</label>
            <input id={`${mode}-email`} name="email" type="email" autoComplete="email" required />
            {isRegister && <><label htmlFor="public-alias">{copy.alias}</label><input id="public-alias" name="publicAlias" type="text" autoComplete="nickname" minLength={3} maxLength={32} required /></>}
            {!resetting && <><label htmlFor={`${mode}-password`}>{copy.password}</label>
            <input id={`${mode}-password`} name="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} aria-describedby={isRegister ? "password-requirements" : undefined} minLength={isRegister ? 8 : undefined} required /></>}
            {isRegister && <p id="password-requirements">{copy.passwordHelp}</p>}
            {isRegister && <p className="privacy-note">{copy.privacy}</p>}
            {isRegister && <Link href="/privacy">{locale === "fil" ? "Patakaran sa privacy, retention at pagbura" : "Privacy, retention and deletion policy"}</Link>}
            {notice && <p role="status">{notice}</p>}
            <p className="form-error" role="alert" aria-live="polite">{error}</p>
            <button className="button button-primary auth-submit" type="submit" disabled={pending}>{pending ? copy.pending : resetting ? copy.reset : isRegister ? copy.registerAction : copy.signInAction}</button>
          </form>
          {!isRegister && <details className="advanced-disclosure"><summary>{locale === "fil" ? "Tulong sa account" : "Account help"}</summary>
            <p>{copy.resendHelp}</p>
            <button className="button button-quiet" type="button" disabled={pending} onClick={() => { setResetting(!resetting); setNotice(""); setError(""); }}>{resetting ? copy.back : copy.forgot}</button>
          </details>}
          <Link className="auth-switch" href={authStep(isRegister ? "/sign-in" : "/register", nextPath)}>{isRegister ? copy.registerSwitch : copy.signInSwitch}</Link>
        </div>
      </section>
    </main>
  );
}
