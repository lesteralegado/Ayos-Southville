import { AuthPanel } from "@/features/auth/auth-panel";

export default async function RegisterPage({ searchParams }: { searchParams?: Promise<{ next?: string | string[] }> }) {
  const next = (await searchParams)?.next;
  return <AuthPanel mode="register" nextPath={typeof next === "string" ? next : undefined} />;
}
