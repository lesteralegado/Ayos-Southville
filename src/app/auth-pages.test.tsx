import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
  createUser: vi.fn(),
  signIn: vi.fn(),
  sendVerification: vi.fn(),
  sendReset: vi.fn(),
  firebaseSignOut: vi.fn(),
  updateProfile: vi.fn(),
  deleteUser: vi.fn(),
  setDoc: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}));

vi.mock("firebase/auth", () => ({
  createUserWithEmailAndPassword: mocks.createUser,
  signInWithEmailAndPassword: mocks.signIn,
  sendEmailVerification: mocks.sendVerification,
  sendPasswordResetEmail: mocks.sendReset,
  signOut: mocks.firebaseSignOut,
  updateProfile: mocks.updateProfile,
  deleteUser: mocks.deleteUser,
}));

vi.mock("firebase/firestore", () => ({
  doc: (_db: unknown, collection: string, id: string) => ({ path: `${collection}/${id}` }),
  serverTimestamp: () => "server-time",
  setDoc: mocks.setDoc,
}));

vi.mock("@/lib/firebase/client", () => ({
  getSessionlessAuth: async () => ({ name: "auth" }),
  getFirebaseClient: () => ({ db: { name: "db" } }),
}));

import RegisterPage from "./register/page";
import SignInPage from "./sign-in/page";

describe("resident authentication", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mocks.setDoc.mockResolvedValue(undefined);
    mocks.sendVerification.mockResolvedValue(undefined);
    mocks.firebaseSignOut.mockResolvedValue(undefined);
    mocks.updateProfile.mockResolvedValue(undefined);
  });

  afterEach(() => vi.unstubAllGlobals());

  it("collects a private email and a separate public alias for registration", async () => {
    render(await RegisterPage({searchParams: Promise.resolve({next: "/reports/new"})}));

    expect(screen.getByRole("heading", { level: 1, name: "Create account" })).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toHaveAttribute("type", "email");
    expect(screen.getByLabelText(/public alias/i)).toHaveAttribute("autocomplete", "nickname");
    expect(screen.getByText(/email stays private/i)).toBeInTheDocument();
  });

  it("offers an accessible sign-in form for returning residents", async () => {
    render(await SignInPage({}));

    expect(screen.getByRole("heading", { level: 1, name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeRequired();
    expect(screen.getByLabelText(/password/i)).toBeRequired();
    expect(screen.getByRole("button", { name: /sign in/i })).toBeInTheDocument();
  });

  it("creates a private profile and sends verification without publishing an alias", async () => {
    const user = userEvent.setup();
    const firebaseUser = { uid: "resident-1" };
    mocks.createUser.mockResolvedValue({ user: firebaseUser });
    render(await RegisterPage({searchParams: Promise.resolve({next: "/reports/new"})}));

    await user.type(screen.getByLabelText(/email address/i), "Resident@Example.com");
    await user.type(screen.getByLabelText(/public alias/i), "Mapagmasid");
    await user.type(screen.getByLabelText(/password/i), "safe-password");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => expect(mocks.setDoc).toHaveBeenCalledWith(
      { path: "residentProfiles/resident-1" },
      expect.objectContaining({ publicAlias: "Mapagmasid" }),
    ));
    expect(mocks.setDoc).toHaveBeenCalledTimes(1);
    expect(mocks.sendVerification).toHaveBeenCalledWith(firebaseUser, expect.any(Object));
    expect(mocks.push).toHaveBeenCalledWith("/register/check-email?next=%2Freports%2Fnew");
  });

  it.each([true, false])("keeps reset confirmation neutral and preserves the private task (known address %s)", async known => {
    const user = userEvent.setup();
    if (known) mocks.sendReset.mockResolvedValueOnce(undefined);
    else mocks.sendReset.mockRejectedValueOnce({ code: "auth/user-not-found" });
    render(await SignInPage({ searchParams: Promise.resolve({ next: "/account/privacy" }) }));
    await user.click(screen.getByText("Account help"));
    await user.click(screen.getByRole("button", { name: "Forgot password?" }));
    await user.type(screen.getByLabelText("Email address"), "resident@example.test");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(await screen.findByRole("status")).toHaveTextContent("If this address can receive a password reset, check your inbox.");
    expect(mocks.sendReset).toHaveBeenCalledWith(expect.anything(), "resident@example.test", {
      url: window.location.origin + "/sign-in?next=%2Faccount%2Fprivacy",
    });
  });

  it("gates an unverified sign-in and sends a fresh verification link", async () => {
    const user = userEvent.setup();
    const firebaseUser = { emailVerified: false };
    mocks.signIn.mockResolvedValue({ user: firebaseUser });
    render(await SignInPage({}));

    await user.type(screen.getByLabelText(/email address/i), "resident@example.com");
    await user.type(screen.getByLabelText(/password/i), "safe-password");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/verify your email first/i);
    expect(mocks.sendVerification).toHaveBeenCalledWith(firebaseUser, expect.any(Object));
    expect(mocks.push).not.toHaveBeenCalledWith("/account");
  });

  it("creates a server session and opens the account after verified sign-in", async () => {
    const user = userEvent.setup();
    const getIdToken = vi.fn().mockResolvedValue("verified-id-token");
    mocks.signIn.mockResolvedValue({ user: { emailVerified: true, getIdToken } });
    const fetchSession = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchSession);
    render(await SignInPage({}));

    await user.type(screen.getByLabelText(/email address/i), "resident@example.com");
    await user.type(screen.getByLabelText(/password/i), "safe-password");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/account"));
    expect(getIdToken).toHaveBeenCalledWith(true);
    expect(fetchSession).toHaveBeenCalledWith("/api/session", expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ idToken: "verified-id-token" }),
    }));
    expect(mocks.firebaseSignOut).toHaveBeenCalled();
  });
});
