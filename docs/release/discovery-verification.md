# Ticket 05: live discovery verification

## Story and boundaries

An anonymous visitor opens the homepage, filters approved reports through `/api/public-reports`, switches the same bounded result page between MapLibre and its complete accessible list, opens approved evidence and a public timeline, and reads aggregates through `/api/insights`.

- Firebase Admin reads only explicit approved projections; a shared runtime allowlist strips all unapproved fields, nested extras, private identities and exact locations. Approximate coordinates are rounded to two decimals. Only five accepted public statuses are eligible.
- Detail and public-photo authorization use that same projection. Photos are served through the existing no-store authorization boundary, never public Storage URLs. Resolution photos remain restricted unless independently approved; public resolution timeline updates are shown.
- Duplicate references resolve through a bounded, cycle-safe lookup only to a currently approved live canonical report; no private source or canonical payload is returned.
- Filters persist in shareable URL parameters and support reload and back navigation. Dates mean the preceding rolling 7/30 days from the server clock. Distance is approximate kilometres from latitude 14.281, longitude 121.127, not geolocation or a resident address. Reports lacking a reviewed point remain listed but cannot match a distance filter.
- Pages contain at most 20 reports. The controlled pilot scans at most 501 approved documents and refuses complete results/aggregates above 500 rather than silently reporting partial totals. Raise this capacity only with a reviewed indexed/paginated aggregation design before a larger rollout.
- Insights include all currently approved projections, not homepage filters/page. Median durations use valid, nonnegative submission-to-first-public-review / first-operator-claimed-resolution intervals. Resolution is not confirmation and can precede a reopening. Confirmation counts current status. Recurring areas require at least three approved reports, not necessarily three distinct residents.

## Local evidence

Behavior tests exercise public report/service and API boundaries with deterministic external Firebase/Storage adapters. The browser harness uses the actual UI, discovery/insights boundaries and real MapLibre WebGL renderer with synthetic external records and deterministic raster tiles. These are not production Firebase or consented participant evidence.

Commands: `npm run typecheck`, `npx eslint src scripts --quiet`, `npm test -- --maxWorkers=2`, `npm run build`, `npm run verify:discovery` (captures), `npm run verify:discovery -- --functional-only` (no visual inspection), and `node scripts/verify-discovery-production.mjs` (built Next.js worker smoke check, synthetic API/tile interception).

The first responsive inspection found inherited mobile hiding of quiet controls, low-contrast report metadata and overlapping approximate markers. These were corrected together. MapLibre v6 needs explicit worker configuration; the installed package and [official bundler guide](https://maplibre.org/maplibre-gl-js/docs/#installation) guided the Next.js worker asset setup. Responsive captures under `.scratch/ayos-southville-production-completion/artifacts/discovery-*.png` are local, ignored artifacts. One final confirmation batch covers desktop 1440×1000, tablet 768×1024 and phone 390×844, EN/FIL, axe WCAG AA checks, keyboard focus, 200% text scaling and reduced-motion preference.

Final confirmation passed all responsive axe checks; the targeted Impeccable detector returned `[]`. Insights now use a bounded operational content wrapper rather than the inherited full-width marketing headline. The review-requested Filipino engagement correction is separately covered by a focused UI test and functional-only pending/offline rollback assertions; captures predate that localized control correction. Grouped-marker popups and their keyboard focus pass the functional browser check. The real Next.js production smoke check confirms hydration and successful hashed worker-asset responses after tile decoding; its fixture tiles are valid generated PNGs, not live OSM imagery.

Two-axis review used the user-approved Ticket 04 baseline `630bbe3`. Standards: zero documented-rule breaches; one accepted low-priority duplication suggestion for the two public-data fetch routines. Spec: the Filipino engagement copy gap was corrected and re-reviewed with zero remaining findings. Supporting-photo persistence remains a separate hardening gate, not a demonstrated success of this ticket.

## Demo isolation

Live mode is the default and never substitutes invented reports for failures. Client query parameters cannot enable demo mode. `DEMO_MODE=true` is allowed only in a non-production runtime and selects the separate `demoPublicReports` collection. All demo surfaces disclose synthetic activity and disable engagement/resolution actions.

`npm run seed:demo` refuses production and requires a separate `DEMO_FIREBASE_PROJECT_ID` ending in `-demo`, distinct from the live `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, plus an appropriate demo credential and `DEMO_SEED_PASSWORD` of at least 12 characters. It writes no live `publicReports`. After seeding, run the local app against that separate demo project's Firebase configuration with explicit demo mode. Do not repoint a production deployment or commit credentials. The seed was not executed during this ticket.

## External/human launch gates

1. Deploy reviewed Firestore rules: direct client `publicReports` reads are denied; anonymous browsing uses the allowlisted API. Confirm private/default-denied collections and Storage rules with the real emulator/deployment security checks in Tickets 06/07. Old synthetic `publicReports` records are withheld; review legacy data without deleting user records automatically.
2. Verify deployed Firebase credentials/configuration and approved category labels using consented persisted live fixtures. Confirm accept/reject/merge and evidence approval/revocation immediately affect homepage, detail, photo access and insights. Test anonymous, invited resident and operator accounts. No production data was written during this ticket.
3. Verify the deployed MapLibre worker asset and public tile loading/CSP. The pilot basemap uses attributed OpenStreetMap standard raster tiles only on explicit map view; no offline prefetch or bulk download is implemented. Follow the [OSM tile usage policy](https://operations.osmfoundation.org/policies/tiles/) (visible attribution, valid browser Referer, normal cache behavior). Service availability is not guaranteed; review provider capacity or replace the style adapter before expanding beyond this small pilot.
4. Complete physical-device touch, real screen-reader and Filipino comprehension checks. Emulated Chromium/axe evidence is not a substitute for human accessibility or resident usability testing.
5. Tickets 06/07 still gate abuse controls, monitoring, privacy retention/deletion, supporting-evidence hardening, two verified administrators, deployed end-to-end checks and release readiness. This ticket is not authorization for public rollout.

## Ticket 10 capacity measurements

Reproduce with `npm run build`, then `node scripts/measure-discovery-capacity.mjs`. Run the discovery API and product navigation tests to reproduce the read and count-request measurements. Build DBY5DXiZHpwMP34_kORG8 used Next.js 16.4.5 and Chromium 156.0.8078.4. Three fresh anonymous browser contexts per volume used a 390 × 844 touch viewport at DPR 2, 4× CPU slowdown, 150 ms network latency, 1.6 Mbps download and 0.75 Mbps upload. The browser connected over HTTP to a local proxy serving production Next assets and the actual discovery module backed by synthetic in-memory projections. The server was warm. Timings include browser automation, transfer and rendering until the expected list, empty message or markers appeared. They exclude Firestore latency, physical device thermals and external basemap tile delivery.

| Action | Empty, median (range), ms | 500 approved reports, median (range), ms |
| --- | ---: | ---: |
| Cold navigation to first result or empty message | 2,087 (2,069–2,137) | 2,096 (2,087–2,147) |
| Apply category filter | — | 313 (296–365) |
| Open next filtered page | — | 348 (335–400) |
| Browser Back to previous page | — | 263 (263–331) |
| Open map to marker creation | — | 2,389 (2,341–2,439) |

Initial JavaScript resource transfer was 150,004 bytes in every run. The loaded fixture used two equally populated categories, tied submission timestamps and 20 rows per page. Half the filtered page had landmark-only reports. All 20 references remained in the same order on opening the map, with ten markers. The list worked before any map canvas, worker request or tile request. The loaded sequence made four discovery requests (initial, filter, next, Back), and changing presentation reused the current page. The anonymous sequence made zero report-count requests.

### Read cost and query decision

The real public route was run against an instrumented Firebase adapter. Each initial, filtered, paged and direct map request made three point reads (two operating-state checks and one category configuration read), plus one approved-projection query returning 0, 500 or 501 documents. At capacity, each request reads 500 projections to display at most 20. The four-request browser sequence therefore corresponds to 2,000 returned projection documents and 12 point reads on the live code path. These are adapter observations and a derived workload estimate. Firestore billing, index entries scanned and hosted latency were outside the measurement. At 501, every tested query returned the capacity error and HTTP 503, including selective filters. The pilot limit remains 500.

Keep the current query for this pilot. Before raising capacity or responding to high traffic, prototype bounded reads with a global approved-count guard independent of the filters. Preserve the public eligibility and field allowlist before computing totals. Order by submission time descending and reference ascending and use both as the page cursor. Verify timestamp representation and reference collation against legacy data before relying on database order. The tests inserted tied references in reverse order and checked exact membership for both pages and both views. Filtering must include legacy Assigned in In progress, keep inclusive date cutoffs, and apply the same radius calculation only to approved coordinates. A spatial index would need exact distance post-filtering. Apply all predicates before page limits and totals. Validate clamped page numbers, page counts, safety restrictions and retention on each read. Keep one result page for list and map.

### Rendering and count requests

The comparable empty and loaded timings suggest the cold browser path deserves more investigation than reducing the displayed page size. Prototype server-rendering the first list page before adopting it. Compare first visible results and total bytes on the same profile with real database latency, avoid a duplicate hydration fetch, and verify that restriction and expiry checks still govern every response. Keep MapLibre deferred.

A separate synthetic signed-in navigation test recorded three summary requests across mount at home, a same-path rerender, navigation to Account and return home. The same-path render added zero. Filters and paging do not change the pathname. Count deduplication would therefore benefit repeated cross-route visits, with no measured benefit to anonymous discovery. Keep current refresh behavior for the pilot. If signed-in telemetry shows meaningful cost, test short-lived per-session reuse with immediate invalidation after report submission, withdrawal and account changes.

## Connected browser checks

Run `npm ci`, install Chromium with `npx playwright install chromium`, and run `npm run verify:connected` with Node 24 and Java 21. The command starts disposable loopback Firebase emulators and the application on port 3001. Start with these ports free. The connected-browser CI job runs the same command on pull requests and the default branch.

| Coverage | Evidence |
| --- | --- |
| Browser automation | Chromium exercises resident and operator sign-in destinations, restricted access, moderation decisions, and public search with storage blocked. Axe checks the main content of public results, filtered results and the map view. |
| Simulated services | Auth, Firestore and Storage use the Firebase emulators. The map scenario blocks external tiles and follows a landmark-only result through the list. |
| Physical devices | This command uses desktop Chromium with a mobile viewport. Physical-device verification is separate. |
| Hosted verification | The job tests a loopback application. Hosted authentication, delivery and deployed accessibility require separate evidence. |
