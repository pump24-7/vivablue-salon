# Phase 7 dependency remediation — December 7, 2026

The owner deferred the physical-device connection issue after confirming administrator-disabled Cloud SSH. Device acceptance remains pending; this work continues the dependency step without bypassing that restriction or approving a release.

## Changes and compatibility

Expo **54.0.38**, React Native **0.81.5**, React **19.1.0**, Expo Router **6.0.24** and Metro **0.83.3** are retained. The application architecture, native identifiers, blue/lilac assets, English/Spanish flows and retired-program safeguards are unchanged.

| Dependency | Selected fixed implementation | Integration |
|---|---|---|
| decode-uri-component | 0.5.1 | A small CommonJS entry adapter exposes the upstream ESM default to Router's existing query-string 7 consumer. |
| image-size | 2.3.0 | A synchronous filename/byte adapter preserves Metro's API; filename reads are bounded to 512 KiB and descriptors close on failure. Parsing stays in upstream. |
| tar | 8.1.4 | An adapter maps Expo CLI's Node writable extraction stream to the upstream async iterable, preserves backpressure/completion/errors and maps `onentry` to `onEntry`. |
| glob used by Expo's modern tooling | 14.0.8 | Scoped override replaces the 13.x dependency; legacy 7.x consumers remain tracked below. |
| minimatch 7+ consumers | 11.0.10 | Compatible named APIs retained; old 3.x consumers remain on their separate compatible line. |

The adapters are in `apps/mobile/vendor/`; no upstream decoder, image-format parser or archive extractor was copied or reimplemented. Exact npm aliases retain upstream registry integrity and license files in the installed packages. They remain explicit dependencies in the lockfile for auditing. Each adapter documents its narrow supported contract and removal condition. No generic claim is made that it replaces every historical upstream API.

`apps/mobile/package.json` records the scoped overrides and local adapters; `package-lock.json` was resolved in a clean directory and verified through `npm ci` and `npm ls --all`. The existing single React/React Native versions remain enforced. Jest transforms the fixed ESM decoder alongside Expo's normal modules. The CI workflow now runs dependency-consumer regressions and fails on high/critical audit findings in each app; moderate findings still require review for release.

## Current audit and remaining risk

| App | Before | Final resolved tree |
|---|---|---|
| API | 0 findings | 0 findings |
| Admin | 0 findings | 0 findings |
| Mobile | 82 package-level findings: 14 high, 68 moderate | **55 moderate; 0 high, 0 critical** |

Counts include propagation through dependent packages; they are not counts of distinct exploits. An intermediate tree reported 33 moderate findings. The clean, internally consistent final tree reports 55 and is the authoritative snapshot. Machine-readable results are in `PHASE7_DEPENDENCY_FINDINGS.json`.

The remaining underlying advisory is [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g): legacy `glob` can fail to apply an absolute ignore pattern when its root/cwd contains braces. Remaining 7.2.3 copies belong to Jest reporting/config/runtime, test-exclude, rimraf, React Native scripts and React Native codegen. These are build/test paths, not an API authorization boundary. Keep workspaces and CI paths free of braces, treat build inputs as trusted and never rely on an ignore glob to protect secrets. Existing CI uses synthetic configuration and read-only repository permissions.

The 7.x callable/callback/default-export contract differs from modern glob; a global major override would break consumers. It has not been forced or hidden with an audit exception. A coordinated tooling upgrade or a separately reviewed compatible fix is still required before closing the security gate. Residual-risk acceptance has **not** been granted. All six production approval flags remain false.

## Verification

- Clean mobile install and full dependency-tree validation passed.
- Mobile TypeScript and **28** Jest tests passed, including actual query-string handling of Spanish text, callback values and malformed encoding.
- The [expanded application CI on `6392c6f`](https://github.com/pump24-7/vivablue-salon/actions/runs/47873991065) passed: clean installs, all three high/critical audit gates, API typecheck/build with **15 unit and 39 database integration tests**, admin build with **3 security tests**, mobile **28 component/query, 7 configuration and 10 dependency-consumer tests**, static guards, preflight and exports. Job steps and test-count log markers are in [PHASE7_CI_RESULTS.json](PHASE7_CI_RESULTS.json). This rerun adds the existing admin security suite to CI; application/native build inputs are unchanged from `c8701c0`. The admin tests also passed locally; Node emitted a non-fatal module-type performance warning.
- **10** dependency-consumer tests passed: full Metro asset loading of the actual salon logo, byte-based loading, malformed image/URI time bounds, real native-codegen fixture discovery, archive symlink rejection, Expo template-stream extraction/renaming/filtering/completion, invalid-stream rejection, literal matching and absolute-ignore handling in brace-containing paths.
- Both Android/iOS native projects generated successfully after compatibility fixes; callback, permissions, backup and development TLS manifests passed inspection.
- Expo Doctor passed **18/18** with the environment's normal outbound proxy enabled. The initial direct-fetch attempt failed two network-dependent checks; no check was disabled to obtain the pass.
- Final Android/iOS Hermes exports passed. Their source maps contain the patched upstream URI decoder and no glob, tar or image-size sources; this supports the distinction between bundled URI parsing and the remaining build-tool advisory. It does not replace signed-binary/device inspection.
- [Both native builds passed on `c8701c0`](https://github.com/pump24-7/vivablue-salon/actions/runs/47872095711): Android debug APK (arm64/x86_64) and unsigned iOS simulator app with Xcode 26.2 configured. Successful job steps, artifact sizes/digests and December 14 expirations are recorded in [PHASE7_NATIVE_BUILDS.json](PHASE7_NATIVE_BUILDS.json). No physical installation or signed store archive was tested. Subsequent changes only affect documentation and inclusion of admin tests in the application-validation workflow; native build inputs are unchanged.
- v0.3 static guards passed **17/17**. No historical migration or production approval flag was changed.

Actual local commands, exits and failed candidate checks are recorded in `PHASE7_COMMANDS.json`; executed CI steps and outcomes are recorded in the linked JSON evidence. The complete API/database/admin/mobile pipeline and both native compilers passed after remediation. This verifies the changes at test/build level, with the remaining moderate advisory tracked and unaccepted. No physical-device, signed-store or external-provider test is implied.

The [staging and acceptance handoff](PHASE7_STAGING_HANDOFF.md) records required salon-controlled resources, exact configuration contracts, migration TLS/proxy integration tasks, owner data and six pending release gates. No hosted staging was provisioned.

## Candidate failures resolved before publication

The first image-size override supported byte inputs but failed Metro's filename-based asset path. Full bundle generation exposed it; the adapter and full-asset regression cover that path. The first tar override supported file extraction but rejected Expo's stream input; native prebuild exposed it, and the real Expo helper regression now covers streaming, renaming and lifecycle behavior. Neither failure was a passing native build.

An experimental nested file override left stale lock entries, and later scoped legacy-glob experiments produced invalid npm override relationships. Those experiments were removed. Clean isolated lock resolution, a fresh install and an error-free full dependency tree establish the final dependency layout. These were installation/compatibility failures during remediation, not failures observed on customers' phones.
