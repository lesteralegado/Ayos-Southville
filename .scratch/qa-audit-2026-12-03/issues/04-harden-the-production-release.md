# 04: Harden the production release

**What to build:** Maintainers can verify that locked production dependencies and browser response policies protect the pilot while keeping normal sign-in, map, and evidence tasks usable.

**Blocked by:** None (can start immediately)

**Status:** resolved

[Parent QA spec](../spec.md) · QA-05, QA-12

## Acceptance criteria

- [x] Verify the reported advisories against the locked production dependency tree at implementation time. Identify affected dependency paths and evidence of applicability to the actual runtime, and apply compatible fixes where available. Keep dependency pins exact.
- [x] Record unresolved advisories, affected dependency chains, applicability evidence, and any owner decision required before broader participation. Follow the existing approval boundary for registry scans that share additional project metadata.
- [x] Define and verify content, framing, and referrer policies at the application or hosting boundary. Use Content Security Policy in report-only mode to validate compatibility before enforcing a policy that needs validation.
- [x] Exercise Firebase sign-in, maps, and evidence display against the proposed policies. Record the production build and runtime checks that ran, and identify hosted dependency, runtime, or header verification still pending an authorized run.

## Answer

Local release verification on 2026-12-04 used Node 24.18.0 on Windows. Direct production dependencies and the remediation overrides are exact pins.

| Finding in the previous production lock | Applicability and disposition |
| --- | --- |
| Firebase Admin -> Firestore 9.4.0 -> firestore-api 0.2.0 -> google-gax 5.0.8 -> rimraf 5 -> glob 10 -> foreground-child -> cross-spawn 7.0.6 | The critical advisory concerns untrusted arguments passed to a Windows batch invocation. Application handlers use Firebase APIs and source review found no request-to-process invocation. Firestore 9.4.1 now resolves firestore-api 0.7.1 and google-gax 6. The old production chain is gone. The remaining tooling copy is pinned to 7.1.0. [Advisory](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) |
| Firebase client and Admin database compatibility -> @firebase/database 1.1.5 -> faye-websocket 0.11.4 -> websocket-driver 0.7.5 | The critical advisory affects legacy server handshake parsing. The pilot uses Firebase Auth, Firestore and Storage and exposes no application WebSocket server using this driver. Version 0.8.3 fits the parent range and also incorporates the follow-up memory fixes. [Critical advisory](https://github.com/advisories/GHSA-v36f-rjg3-3v46), [follow-up advisory](https://github.com/advisories/GHSA-j7r2-xppq-m353) |
| Firestore -> google-gax 5 -> rimraf 5 -> glob 10.5.0 -> minimatch 9.0.9 | The old metadata/auth path through gcp-metadata and gaxios also reached rimraf. The findings concern glob cancellation and user-controlled pattern processing. Source review found no public filesystem-pattern input. The Firestore patch removes these versions from the production graph. [Glob advisory](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4), [minimatch escaping](https://github.com/advisories/GHSA-c859-jr93-m5j4), [minimatch resource use](https://github.com/advisories/GHSA-g3hv-75wg-m249) |
| Firebase Admin -> Cloud Storage 8.4.0 -> fast-xml-parser 5.12.0 | The Storage SDK imports the parser in its transfer manager. The app serves approved image bytes by storage object path. The compatible 5.12.1 patch fixes the affected XML validator. [Advisory](https://github.com/advisories/GHSA-7cfw-w2rf-f3jc) |

The previous audit counted seven moderately flagged packages, including indirect findings. Comparing the final production lock to the available local npm advisory cache found zero remaining version matches. This comparison has limited advisory coverage. Automatic approval review rejected a fresh production registry audit because it transmits the production dependency inventory. The release owner must authorize that scan and disposition any new or unresolved findings before broader participation.

Next serves a report-only CSP, denies framing, disables content sniffing and sends only the origin on cross-origin HTTPS requests. The candidate permits inline Next bootstrap code and styles. Development additionally allows script evaluation, and isolated emulator builds allow the two loopback Firebase services. Browser verification captured local policy violation events. The reporting group has no remote collector configured.

A local production build passed TypeScript checks, and the Firebase Admin runtime check passed with CommonJS loading of ES modules disabled. With the production server running locally, `node scripts/verify-release-headers.mjs <port>` verified home, sign-in and the evidence route. Chromium signed in with the Firebase emulator, displayed real MapLibre markers with synthetic tile responses, and decoded an approved 48px JPEG from emulator Storage through the app's evidence route. These tasks emitted zero observed CSP violations. A separate harmless data URL fetch triggered the expected report-only connect-src event, confirming the browser listener was active.

Before enforcement or broader participation, the owner must check the final lock on the hosted runtime, inspect headers at the deployed edge, and repeat the browser tasks against the configured Firebase domain, real tile service and approved staging evidence. Review violations and inline script requirements before enforcing the candidate. Hosted verification and release authorization remain pending.
