import { messages, type Locale } from "@/features/i18n/messages";

export const navigationCopy = {
  en: { reportCount: "Total reports", unread: "Unread updates", primary: "Primary navigation", community: messages.en.reportsLink, report: messages.en.reportAction, mine: "My reports", operations: "Report operations", account: "Account", signIn: messages.en.signIn, advanced: "Advanced settings", tools: "Advanced pilot tools", insights: "Insights", pilot: "Pilot and release evidence", privacy: "Privacy policy", description: "Coverage, safety, privacy, and pilot tools." },
  fil: { reportCount: "Kabuuang mga ulat", unread: "May hindi pa nababasang update", primary: "Pangunahing nabigasyon", community: messages.fil.reportsLink, report: messages.fil.reportAction, mine: "Aking mga ulat", operations: "Pamamahala ng mga ulat", account: "Account", signIn: messages.fil.signIn, advanced: "Mga advanced na setting", tools: "Mga kasangkapan ng pilot", insights: "Mga resulta", pilot: "Tungkol sa pilot", privacy: "Patakaran sa privacy", description: "Coverage, kaligtasan, privacy, at mga kasangkapan ng pilot." },
} satisfies Record<Locale, Record<string, string>>;

export function canOperateReports(roles: readonly string[]) {
  return roles.some(role => ["Moderator", "Coordinator", "Administrator"].includes(role));
}
