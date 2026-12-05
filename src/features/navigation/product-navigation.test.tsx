import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { vi } from "vitest";
import { DemoBanner, LocaleShell } from "@/features/i18n/locale-shell";
import { ProductNavigation } from "./product-navigation";

const route = vi.hoisted(() => ({ pathname: "/account/reports" }));
vi.mock("next/navigation", () => ({ usePathname: () => route.pathname }));
beforeEach(() => localStorage.clear());

it("shows the total report count instead of unread notifications", async () => {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => Response.json(url.startsWith("/api/reports") ? { reportCount: 27 } : { unreadCount: 2 })));
  try {
    render(<ProductNavigation signedIn roles={["Resident"]} />);
    expect(await screen.findByText("27")).toBeInTheDocument();
    expect(screen.queryByText("2")).not.toBeInTheDocument();
  } finally { vi.unstubAllGlobals(); }
});

it("shows zero reports and refreshes after a report is withdrawn", async () => {
  let reportCount = 1;
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ reportCount })));
  try {
    render(<ProductNavigation signedIn roles={["Resident"]} />);
    expect(await screen.findByLabelText("Total reports: 1")).toHaveTextContent("1");
    reportCount = 0;
    await act(async () => { window.dispatchEvent(new Event("ayos-updates-changed")); });
    expect(await screen.findByLabelText("Total reports: 0")).toHaveTextContent("0");
  } finally { vi.unstubAllGlobals(); }
});

it("does not expose account or operator links from roles without an authenticated session", () => {
  render(<ProductNavigation roles={["Administrator"]} signedIn={false} />);
  const nav = within(screen.getByRole("navigation"));
  expect(nav.getAllByRole("link")).toHaveLength(1);
  expect(nav.getByRole("link", { name: "Community reports" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Sign in" })).toBeInTheDocument();
});

it.each([[], ["Resident"], ["Moderator"], ["Coordinator"], ["Administrator"]])("shows only authorized everyday destinations for %j", (...roles: string[]) => {
  render(<ProductNavigation roles={roles} signedIn={roles.length > 0} />);
  const nav = within(screen.getByRole("navigation", { name: "Primary navigation" }));
  expect(nav.getByRole("link", { name: "Community reports" })).toHaveAttribute("href", "/");
  if (roles.length) {
    expect(nav.getByRole("link", { name: "Report a concern" })).toHaveAttribute("href", "/reports/new");
    expect(nav.getByRole("link", { name: "My reports" })).toHaveAttribute("aria-current", "page");
    expect(nav.getByRole("link", { name: "Account" })).toBeInTheDocument();
  } else {
    expect(nav.queryByRole("link", { name: "Report a concern" })).not.toBeInTheDocument();
    expect(nav.queryByRole("link", { name: "My reports" })).not.toBeInTheDocument();
    expect(nav.queryByRole("link", { name: "Account" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in" })).toBeInTheDocument();
  }
  expect(nav.queryByRole("link", { name: "Report operations" }) !== null).toBe(roles.some(role => ["Moderator", "Coordinator", "Administrator"].includes(role)));
  expect(nav.queryByRole("link", { name: /Insights|Administration|Pilot/ })).not.toBeInTheDocument();
});

it("identifies report details as community reports and supports Filipino", () => {
  route.pathname = "/reports/AS-ABC123";
  localStorage.setItem("ayos-locale", "fil");
  render(<ProductNavigation />);
  expect(screen.getByRole("link", { name: "Mga ulat sa komunidad" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("navigation", { name: "Pangunahing nabigasyon" })).toBeInTheDocument();
});

it.each(["getItem", "setItem"] as const)("keeps language switching usable when storage %s fails", method => {
  const storage = vi.spyOn(Storage.prototype, method).mockImplementation(() => { throw new DOMException("Blocked", "SecurityError"); });
  try {
    render(<ProductNavigation />);
    const english = screen.queryByRole("button", { name: "English" });
    if (english) fireEvent.click(english);
    fireEvent.click(screen.getByRole("button", { name: "Filipino" }));
    expect(screen.getByRole("link", { name: "Mga ulat sa komunidad" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(screen.getByRole("link", { name: "Community reports" })).toBeInTheDocument();
  } finally { storage.mockRestore(); }
});

it("switches the synthetic-data notice with the shared language control", () => {
  route.pathname = "/sign-in";
  render(<LocaleShell initial="en"><DemoBanner /><ProductNavigation /></LocaleShell>);
  expect(document.title).toBe("Sign in · Ayos Southville");
  expect(screen.getByRole("status")).toHaveTextContent("Demonstration mode");
  fireEvent.click(screen.getByRole("button", { name: "Filipino" }));
  expect(document.title).toBe("Mag-sign in · Ayos Southville");
  expect(screen.getByRole("status")).toHaveTextContent("Demonstrasyon · Gawa-gawang datos · Hindi opisyal na serbisyo");
});

it("measures the resident summary requests across same-path renders and route navigation", async () => {
  const fetcher = vi.fn(async (url: string) => { expect(url).toBe("/api/reports?summary=1"); return Response.json({ reportCount: 3 }); });
  vi.stubGlobal("fetch", fetcher);
  const original = route.pathname;
  try {
    const nav = <ProductNavigation signedIn roles={["Resident"]} />;
    route.pathname = "/";
    const view = render(nav);
    await screen.findByText("3");
    for (const pathname of ["/", "/account", "/"]) {
      await act(async () => {
        route.pathname = pathname;
        view.rerender(<ProductNavigation signedIn roles={["Resident"]} />);
      });
    }
    expect(fetcher).toHaveBeenCalledTimes(3);

  } finally {
    route.pathname = original;
    vi.unstubAllGlobals();
  }
});
