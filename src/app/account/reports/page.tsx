import { redirect } from "next/navigation";
import { getVerifiedResident } from "@/features/auth/session";
import { getReportModule } from "@/features/reports/firebase-report-store";
import { ResidentReportList } from "@/features/reports/resident-report-list";
import { isReportIndexPending, ReportIndexPending } from "@/features/reports/report-query-error";

import { getDiscoveryCategories } from "@/features/reports/firebase-discovery";

export const dynamic = "force-dynamic";

export default async function MyReportsPage() {
  const resident = await getVerifiedResident();
  if (!resident) redirect("/sign-in?next=/account/reports");
  const reports = await getReportModule();
  let page;
  try { page = await reports.listMinePage(resident.uid); }
  catch (error) {
    if (isReportIndexPending(error)) return <ReportIndexPending href="/account/reports" />;
    throw error;
  }
  const [categories, total] = await Promise.all([getDiscoveryCategories(), reports.countMine(resident.uid)]);
  return <ResidentReportList categories={categories} total={total} reports={page.reports} nextCursor={page.nextCursor} />;
}
