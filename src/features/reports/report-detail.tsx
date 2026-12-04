"use client";

import Link from "next/link";
import { useLocale } from "@/features/i18n/use-locale";
import type { PublicReportDetail, ResidentReport } from "./report-module";
import { ResidentClarification } from "./resident-clarification";
import {
  formatManilaDate,
  reportCategoryLabels,
  reportStatusLabel, publicTimelineLabel,
} from "./report-presentation";
import { ReportEngagement } from "./report-engagement";
import { ReportUpdate } from "./report-update";
import { ResolutionResponse } from "./resolution-response";
import { ReportProgress } from "./report-progress";

export function ReportDetail({
  report,
  privateReceipt = false,
  archived = false,
  canRespond = false,
  categoryLabel,
  demonstration = false,
  ownedReport,
}: {
  report: PublicReportDetail;
  privateReceipt?: boolean;
  archived?: boolean;
  canRespond?: boolean;
  categoryLabel?: { en: string; fil: string };
  demonstration?: boolean;
  ownedReport?: ResidentReport;
}) {
  const { locale } = useLocale();
  const fil = locale === "fil";
  const primaryRejection = privateReceipt && !archived && report.status === "Rejected"
    ? ownedReport?.history?.filter(item => item.action.startsWith("rejected:")).at(-1)
    : undefined;
  return (
    <main className="detail-page">
      <header className="composer-header">
        <Link className="brand" href="/">
          Ayos Southville
        </Link>
        <Link className="text-link" href="/account/reports">
          {fil ? "Aking mga ulat" : "My reports"}
        </Link>
      </header>
      <article className="detail-card">
        {demonstration && <p className="privacy-note">{fil ? "Demonstrasyon — gawa-gawang ulat." : "Demonstration mode — synthetic report."}</p>}
        <div className="receipt-banner">
          <strong>{fil ? "Reference ng ulat" : "Report reference"}</strong>
          <span>{report.reference}</span>
        </div>
        <div className="report-card__topline">
          <span>
            {categoryLabel?.[locale] ?? reportCategoryLabels[locale][report.category] ??
              (fil ? "Ulat ng komunidad" : "Community report")}
          </span>
          <span className="status status-review">
            {archived ? (fil ? "Naka-archive" : "Archived") : reportStatusLabel(report.status, locale)}
          </span>
        </div>
        <h1>{report.publicSummary}</h1>
        <ReportProgress report={report} locale={locale} ownedReport={ownedReport} archived={archived} />
        {privateReceipt && report.status === "Rejected" && <Link className="button button-quiet" href="/reports/new">{fil ? "Magsumite ng bagong ulat" : "Submit a new report"}</Link>}
        {privateReceipt && ownedReport?.canonicalReference && <p><Link href={`/reports/${ownedReport.canonicalReference}`}>{fil ? "Kaugnay na ulat" : "Related report"}: {ownedReport.canonicalReference}</Link></p>}
        {ownedReport && <ResidentClarification key={ownedReport.reference + ":" + ownedReport.revision} report={ownedReport} />}
        <p className="report-place">
          <span aria-hidden="true">⌖</span>
          {report.publicArea}
        </p>
        <dl className="report-meta">
          <div>
            <dt>{fil ? "Reference ng ulat" : "Reference"}</dt>
            <dd>{report.reference}</dd>
          </div>
          <div>
            <dt>{fil ? "Isinumite" : "Submitted"}</dt>
            <dd>{formatManilaDate(report.submittedAt, locale, true)}</dd>
          </div>
        </dl>
        {report.media.length > 0 && (
          <section
            aria-label={fil ? "Aprubadong mga litrato" : "Approved photos"}
            className="evidence-previews"
          >
            {report.media.map((asset) => (
              <figure key={asset.id}>
                {/* Only individually approved media is served from this public boundary. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={"/api/public-evidence/" + asset.id} alt={asset.alt} />
                <figcaption>{asset.alt}</figcaption>
              </figure>
            ))}
          </section>
        )}
        <section className="timeline" aria-labelledby="timeline-title">
          <h2 id="timeline-title">{fil ? "Kasaysayan ng ulat" : "Report timeline"}</h2>
          <ol>
            {report.timeline.map((event) => (
              <li key={`${event.status}-${event.occurredAt}`}>
                <span className="timeline-dot" />
                <div>
                  <strong>{publicTimelineLabel(event, locale)}</strong>
                  {event.update && !(event.status === "Rejected" && event.occurredAt === primaryRejection?.occurredAt && event.update.en === primaryRejection.reason) && (
                    <p><ReportUpdate update={event.update} locale={locale} /></p>
                  )}
                  <time dateTime={event.occurredAt}>
                    {formatManilaDate(event.occurredAt, locale, true)}
                  </time>
                </div>
              </li>
            ))}
          </ol>
        </section>
        {report.status === "Resolved" && canRespond && (
          <ResolutionResponse key={report.reference} reference={report.reference} fil={fil} revision={report.revision ?? 0} />
        )}
        {privateReceipt ? (
          <p>
            {fil
              ? "Pribadong resibo. Sa iyo at awtorisadong operator lamang nakikita ang ulat. Hindi ito nakikita ng publiko."
              : "Private receipt. Only you and authorized operators can view this report. It is not publicly visible."}
          </p>
        ) : demonstration ? null : (
          <ReportEngagement reference={report.reference} />
        )}
      </article>
    </main>
  );
}
