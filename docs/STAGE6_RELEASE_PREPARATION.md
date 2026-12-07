# Stage 6 release preparation — December 5, 2026

Engineering preparation is implemented on the existing draft development branch. **This is not production release approval.** Android and iPhone have equal priority. No store submission, production connection, live payment, deployment or merge was performed. Native build results are tracked below; actual-device acceptance remains pending.

## Foundation and recovery

This Cloud machine initially held only published Stage 4 commit `b75311d`. The unpublished Stage 5 workspace was absent. Previously approved operational functionality was reconstructed from the recorded history, with fresh verification, then published to prevent another workspace-only loss. See `STAGE5_VALIDATION.md`; no prior missing test artifact is claimed as current evidence. Architecture remains Expo 54 / React Native 0.81.5 / React 19.1, Fastify, Next.js 15 and PostgreSQL. Historical migrations 001–005 are unchanged; migration 006 is additive.

## Implemented release work

- Exact official 500×500 blue salon artwork is bundled in mobile/admin and used for development icons/splash. Original source URL, SHA-256 and owner asset gates are documented in `BRAND_ASSETS.md`. Blue/lilac styling and navigation are retained.
- Android/iOS development, simulator, preview and production EAS profiles; fixed app IDs/scheme; version/build metadata; explicit native platforms; endpoint validation and fail-closed production approvals. Expo's environment loader runs before validation for commands that resolve dynamic configuration early. No public build variable may contain a secret.
- Removed unnecessary camera, microphone and Face ID permission declarations. Photo-purpose strings exist in English and Spanish. Android backup is disabled. Production/preview forbid cleartext and omit local CA trust; development permits a user CA only through Android's debug override. Existing OIDC/PKCE protections remain.
- Shared buttons/language control have at least 48-point touch targets; shared rows wrap for larger text; screen titles expose heading roles; look captions avoid a fixed two-line truncation. These targeted adjustments preserve the design and still require device/screen-reader review.
- Metro's local runner defaults to 8086, avoiding the Cloud system port. `MOBILE_RELEASE.md` gives both platform paths, TLS/deep-link setup, local services and complete synthetic appointment acceptance procedures.
- Store description drafts, data inventory, owner gates and an unmarked device test matrix are in `STORE_READINESS.md` and `DEVICE_ACCEPTANCE.md`. No approval checkbox was marked based on source presence.
- GitHub workflows validate the applications/database and compile Android and an unsigned iOS simulator client. They use generated local fixtures, not production secrets or signing credentials. Builds do not publish a store release.

## Verification and confidence

| Check | Observed result | What it establishes |
|---|---|---|
| Per-app dependency installation | All three installed; mobile tree regenerated after an npm peer-resolution defect | Reproducible lockfiles; CI also ran `npm ci` |
| API TypeScript/build | Passed | API source and test types compile |
| API unit tests | 15 passed | Pricing/timezone/auth/config assertions |
| Full API/database suites | 39 passed in GitHub CI after harness fix | Real PostgreSQL, Fastify HTTP and signed synthetic JWTs; booking/payment concurrency and ownership |
| Mobile TypeScript | Passed | Mobile sources typecheck |
| Mobile component tests | 25 passed in final CI, including the account-switch confirmation regression | Real screen components with mocked HTTP/native boundaries |
| Mobile release configuration | 7 passed | Unsafe endpoint/placeholder/approval inputs rejected; valid fixture accepted without connecting |
| Admin build | Passed locally and in CI | Next.js production compilation; new admin panels not manually browser-tested this session |
| Expo compatibility/Doctor | Packages match; 18/18 Doctor checks passed | SDK/native dependency/config checks, not security or device acceptance |
| Android and iOS generation | Prebuild passed | Native project/config generation, not signed binaries |
| Native compilation (GitHub) | Final Android and unsigned iOS simulator builds succeeded; Xcode 26.2 / simulator SDK 26.2 | Native compiler/linker builds; no device execution or store signing |
| Native manifest inspection | Passed | Scheme, backup/TLS settings, denied unnecessary permissions and bilingual photo purpose strings |
| Android and iOS JS/Hermes exports | Both passed; 32 bundled assets include local logo | Metro resolution and native-platform JS bundling |
| Production preflight | Deliberately blocked, exit 1 | Local endpoints, absent project binding and six missing approvals cannot pass as production |
| v0.3 assurance | 17/17 static guards | Retired screens/routes remain absent; brand/features/migrations retained |
| Migration/roles/backup/workers | Six migrations; restricted role checks; eleven restored table counts; one-shot workers passed | Isolated development operations; no external delivery/object deletion or production recovery claim |

Final application CI passed on commit `18e8bf6`: https://github.com/pump24-7/vivablue-salon/actions/runs/47548448171 . The complete command ledger, including failed attempts, is `STAGE6_COMMANDS.json`. Date/time entries are UTC; this report's calendar date follows the owner's America/New_York context.

## Confirmed defects encountered and fixed

1. npm's compatible audit repair introduced a nested React Native 0.88.1 beside 0.81.5. Component parsing and Expo Doctor caught it. Regenerated the lockfile and enforced the existing React/React Native versions through overrides; component tests and Doctor then passed.
2. A restored access-suspension route incorrectly required a role field, and receipt retries needed a post-lock replay check. Corrected and exercised through authenticated database integration tests. Two incomplete synthetic SQL fixtures were also corrected; those fixture failures were not product defects.
3. CI suites raced during shared PostgreSQL extension creation. Serialized test files while retaining explicit concurrent booking/refund/migration tests inside the suites. CI then passed all 39 integration tests. A subsequent run exposed an order-dependent queue test: either worker can win the lease, so both now use the same fake transport and the assertion verifies exactly one delivery rather than assuming the first worker wins.
4. Expo export resolved dynamic configuration before loading `.env`, and `all` included unsupported web output. Explicit Expo environment loading and `platforms: [ios, android]` resolved both failures. No web prototype was substituted for the native app.
5. A pending privacy confirmation could survive an account switch. Confirmation now checks the originating session generation before submitting; a component regression verifies no request is made for the next account.
6. Cloud-specific Expo/npm state paths were unwritable, and Java did not inherit the managed network proxy. Writable task-local state and explicit Gradle proxy configuration resolved those environment issues without disabling TLS.

## Native build evidence

Local Linux prebuild and manifest checks passed for both platforms. Android Gradle compiled its build plugins and selected SDK/build-tools 36, minimum SDK 24, NDK 27.1.12297006, Kotlin 2.1.20. The local compile then failed with **“No space left on device”** during NDK extraction in the 7.9 GB Cloud filesystem. Earlier attempts recorded a proxy connection failure and an interrupted dependency-directory transition; neither is represented as a passing app build. This machine has no Xcode or connected physical devices.

Final GitHub native verification passed for **both** Ubuntu/Android and macOS/iOS simulator jobs on commit `18e8bf6`:
https://github.com/pump24-7/vivablue-salon/actions/runs/47548442326

The iOS log explicitly reports `Xcode 26.2`, `SDKROOT = iphonesimulator26.2` and `** BUILD SUCCEEDED **`. Android job `145762442729` and iOS job `145762443056` both uploaded their development artifacts successfully. Artifact names, sizes, hashes and expiry are in `STAGE6_NATIVE_BUILDS.json`. Android artifact is about 44 MB; the iOS simulator artifact is about 31 MB; both expire December 12, 2026. Download while signed into GitHub and follow `MOBILE_RELEASE.md`.

Earlier [verification on commit `9ebf7c2`](https://github.com/pump24-7/vivablue-salon/actions/runs/47546831509) also passed both jobs, but its default macOS image used Xcode 16.4 / simulator SDK 18.5, below Apple's current upload SDK requirement. Selecting Xcode 26.2 and rerunning the final source resolved that build-verification gap. Initial artifacts remain recorded as historical evidence, not the recommended build.

An unsigned simulator `.app` is not installable on a physical iPhone. An Android development APK still needs its matching Metro and reachable development services. Builds use synthetic localhost configuration and must not be distributed to salon customers as a standalone production app. No signed store archive or physical-device execution is claimed.

## Dependency/security release blockers

December 5 scans: API **0**, admin **0**, mobile **82 package-level findings (14 high, 68 moderate, 0 critical)** on the clean compatible lockfile. Counts include propagated findings, not 82 independent exploits. They differ from earlier/inconsistent trees; this is not an across-the-board vulnerability-remediation claim. PostCSS was patched to 8.5.34, and compatible package updates removed the critical node-forge finding. Full advisory details are in `STAGE6_DEPENDENCY_FINDINGS.json`.

Remaining underlying packages are `decode-uri-component`, `image-size`, `tar`, `glob` and `minimatch`. URI decoding can be involved in runtime navigation/auth input; image parsing, archive extraction and matching primarily affect build/dev tooling in this tree. Scope and exploitability require a current security review. Available major/ESM fixes cannot be forced into old CommonJS/API consumers without compatibility work. No audit ignore rule or framework-major upgrade was used to make a clean report. A focused tested dependency/SDK remediation task is required before release; keep Metro off the public internet and do not accept untrusted build archives meanwhile.

## Remaining acceptance and owner/provider work

Physical Android/iPhone flows, VoiceOver/TalkBack, large text and device compatibility remain unverified. Native binaries do not establish customer journey completion. Approve a high-resolution store icon, real pricing/schedules, bilingual policies, support/privacy/deletion webpages, photo rights and the actual account-deletion operator process. Configure salon-owned Expo/Apple/Google accounts and signing; approved HTTPS development/staging/production endpoints; OIDC registration/recovery/verification; production email/media providers; central monitoring, backup/restore and retention.

OS push/SMS are not implemented. Email has a local capture/provider adapter but no external provider delivery was tested. Payment records never charge/refund cards; online checkout, tax/tips/deposits and paid events remain separate approved scope. Privacy requests initiate review rather than claiming instant erasure. No Rewards, Club, memberships or subscription billing were reintroduced.

Artifact access limitation: a Cloud CLI attempt to download the Android ZIP received HTTP 403 from the artifact storage endpoint. Artifacts were verified through GitHub job success and artifact metadata; local binary inspection or device installation is not claimed. Download through the authenticated GitHub Actions run page. Both initial and final iOS logs were retrieved separately; the final log confirms Xcode 26.2 / simulator SDK 26.2 and a successful build.
