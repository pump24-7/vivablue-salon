# Device acceptance record — pending

December 7, 2026: the owner confirmed an Android phone, an iPhone and an HP Chromebook with Linux, then deferred the connection issue after reporting administrator-disabled Cloud SSH. Installation, signing and connectivity setup remain pending; no physical-device row has passed. Dependency remediation and Android/iOS compilation have since passed their automated checks; repeat the device scenarios against those updated dependencies when access is available. Follow the source-specific [Phase 7 session and Chromebook handoff](PHASE7_PHYSICAL_ACCEPTANCE.md).

Native compilation and component tests do not mark any of these rows as passed. Enter an actual tester, timestamp, commit/build, device/model, OS, language, expected result, observed result and evidence link for each run. Use synthetic accounts; exclude customer information and credentials from screenshots/logs.

| Scenario | Android | iPhone | Required result |
|---|---|---|---|
| Install, cold start, splash/logo offline | Not run | Not run | Correct bundled blue artwork, stable startup, usable retry |
| Registration, sign-in, PKCE return/cancel | Not run | Not run | Correct account, no secret/token in logs or navigation |
| Expiration, refresh, revocation and sign-out | Not run | Not run | Safe retry; disabled account denied; personal data cleared |
| Account recovery and verified email | Not run | Not run | Approved provider configuration and delivered test message |
| Service/modifier/qualified stylist/slot | Not run | Not run | Current server options, price, salon-local time |
| Policies, consultation, request and retry | Not run | Not run | Explicit consent, one request after a lost response |
| Manager confirm/decline, foreground update | Not run | Not run | Customer sees current persisted state |
| Cancellation, conflict and second customer | Not run | Not run | No overlapping appointment; ownership enforced |
| Saved looks, products and free events | Not run | Not run | Approved imagery/data; no paid checkout or retired programs |
| Profile, English/Spanish persistence | Not run | Not run | Complete labels and correct account-specific language |
| Receipts/refunds and private-data isolation | Not run | Not run | Only owned history and truthful payment status |
| Email consent, capture, opt-out | Not run | Not run | Versioned consent; no unwanted external delivery |
| Export, sharing cancellation, account switch | Not run | Not run | Explicit sharing; stale export discarded |
| Deletion review and photo withdrawal | Not run | Not run | Truthful request status; linked imagery hidden |
| VoiceOver/TalkBack navigation | Not run | Not run | Names, roles, state, focus order and errors understandable |
| Large text, small screen, keyboard | Not run | Not run | No clipped essential action or hidden form controls |
| Tablet, safe areas, rotation | Not run | Not run | Readable layout, valid orientation and touch areas |
| Permission denial/revocation | Not run | Not run | No crash; explain available action without coercion |
| Weak network, retry, background/resume | Not run | Not run | No duplicate writes, stale availability or data leakage |
| Timezone change, DST, 12/24-hour format | Not run | Not run | Salon availability and appointment instants unchanged |

Test at the minimum supported OS and a current OS on each platform, including a small iPhone/Android viewport and one tablet. Generated Android settings use minimum SDK 24 and target/compile SDK 36. The generated iOS Podfile defaults to iOS 15.1; confirm deployment targets in the compiled project and choose the actual supported-device policy before release. Store rules can change: review current Play target-API/testing requirements and App Store SDK/privacy requirements at submission time.

Release sign-off remains blocked until all required rows and the operational/provider gates pass. Record accessibility exceptions and owner decisions explicitly; do not replace manual screen-reader/device evidence with a component-test count.
