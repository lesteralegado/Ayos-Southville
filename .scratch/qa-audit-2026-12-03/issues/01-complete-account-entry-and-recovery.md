# 01: Complete account entry and recovery

**What to build:** A resident or operator who follows a supported link can sign in, verify their account, or recover access and return to the intended task. A resident who starts with Report a concern can see and complete the participation decision before continuing.

**Blocked by:** None (can start immediately)

**Status:** resolved

[Parent QA spec](../spec.md) · QA-01, QA-03, QA-06, QA-07, QA-20

## Acceptance criteria

- [x] Signing in from Report a concern, a report notification, an account privacy task, or an authorized operator link resumes the supported destination and its approved context. Registration, verification, and recovery preserve that destination where applicable. Unsupported destinations fall back to Account.
- [x] A return destination grants no access by itself. Existing role, ownership, eligibility, consent, and pilot operating checks still control access. Verify permitted and refused paths with synthetic resident and operator accounts.
- [x] The check-email page explains the next step. Confirmation URLs and continuation state omit the email address and other sensitive account data. Application telemetry excludes email-bearing URLs, and any hosted telemetry check is recorded for release.
- [x] Password reset and verification resend work through the existing identity provider in English and Filipino. Password requirements appear before submission. Responses keep account existence private.
- [x] A temporary provider outage gives a retryable response. Failed credentials and expired or revoked sessions get appropriate recovery instructions without revealing private account state. Verify these responses through the existing HTTP contract.
- [x] When a resident comes to start a report, the participation decision and next action appear near the top. Accepting resumes reporting when the resident is eligible. Declining explains the outcome and respects the choice. Confirmed participation keeps its compact disclosure.

## Answer

Supported return destinations survive sign-in, registration, verification, and password reset. Chromium exercised the assembled app with synthetic Firebase accounts. A resident returned to Privacy and my data, an Administrator returned to Administration, and a resident following the same Administration link returned to Account. From Report a concern, the resident could decline participation, reconsider, accept, and continue to the composer.

A second browser journey registered a synthetic account, requested another verification email in Filipino, and reset the password. The emulator applied both action codes. Its reset continuation returned the resident to sign-in and then to the original privacy task. Component and HTTP tests cover notification context, account-neutral reset responses, confirmation URL privacy, and retryable outages versus expired or revoked credentials.

The application monitoring test verifies that its emitted fields exclude URLs and email addresses. At release, verify hosted request logs, analytics, and identity-provider email delivery using an authorized test account, including redaction for historical email-bearing confirmation links.
