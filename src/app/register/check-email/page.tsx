import { CheckEmailPanel } from "@/features/auth/check-email-panel";

export default async function CheckEmailPage({ searchParams }: { searchParams?: Promise<{ next?: string | string[] }> }) {
  const next = (await searchParams)?.next;
  return <CheckEmailPanel nextPath={typeof next === "string" ? next : undefined} />;
}
