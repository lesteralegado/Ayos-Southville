# 05: Protect drafts and recover stalled submissions

**What to build:** A resident controls whether a draft stays on the current device and can resume or recover a stalled submission without losing private work or creating another report.

**Blocked by:** None (can start immediately)

**Status:** resolved

[Parent QA spec](../spec.md) · QA-08, QA-09, QA-13

## Acceptance criteria

- [x] Report a concern offers a clear device save choice and explains what is stored and when it expires. A resident can resume compatible saved text, permitted photos, and submission state for their own draft.
- [x] A resident can clear their device draft at sign-out. The operation preserves server-confirmed receipts, submitted reports, and other residents’ local drafts. Verify the saved, expired, and cleared states on a synthetic shared device.
- [x] Duplicate suggestions use the existing bounded JSON parser. Verify the request size boundary through the existing HTTP contract. Measure lookup cost and document whether a route-specific limit is warranted.
- [x] Availability checks, duplicate suggestions, submissions, and receipt recovery stop waiting within a bounded time and expose the relevant recovery action.
- [x] A lost submission acknowledgement enters the existing uncertain state and preserves the draft and submission identity until recovery is confirmed or the resident explicitly discards it through the safe recovery path. Verify that retrying recovers the original receipt and leaves one persisted report.

## Answer

Device saving starts off. Residents can opt in to store text, location, compressed photos and submission recovery state for 24 hours. Compatible older drafts receive an expiry on first access. The account sign-out action can remove the signed-in resident's draft and photos without modifying server records.

The composer bounds availability and receipt reads at 15 seconds and suggestion and submission requests at 30 seconds. An unacknowledged submission keeps its original identity and evidence. A retry checks the receipt first. Explicit discard during recovery also checks the receipt and retains the draft if the service cannot confirm the outcome.

In Chromium against local Auth, Firestore and Storage emulators, an opted-out draft left no saved text. After selecting a synthetic photo and enabling saving, reloading restored the draft and photo. The browser deliberately dropped a successful report response, reloaded, and recovered the original receipt. The resident's report list contained one matching report. An expired draft disappeared on return. Signing out with clearing enabled removed the resident's saved draft while preserving another resident's stored draft. The ten real SDK persistence contracts passed, including concurrent retries returning one persisted receipt.

A warmed synthetic authenticated suggestions request took 312 to 355 ms across three runs with an empty collection and 466 to 543 ms across three runs with 500 approved projections. Each lookup reads up to 501 public documents before filtering. The route therefore has a separate 30-lookups-per-resident hourly quota. This pilot budget bounds repeated reads independently of report submission. The HTTP tests cover the shared 32,768-byte limit, rejection at 32,769 bytes, and a rate-limit response before the report query. These are local development timings.
