# Capture environment, method and verification

## Provenance

- Repository: `pump24-7/vivablue-salon`; existing branch `codex/stage-1-2-development`.
- Source commit: `41c0b1058e11611bf972c90a092b9b3d974013d4`.
- Captured December 7, 2026. Individual UTC timestamps are in [capture-manifest.json](capture-manifest.json); displayed appointment times use `America/New_York`.
- 78 unretouched viewport PNGs: 38 customer/account, 12 Spanish, 28 admin. Of the customer/account images, 3 show actual local Keycloak pages; the other 47 customer/Spanish images show current React Native components rendered through Expo Web.
- Browser: exact Chromium version recorded per image. Mobile-sized viewport 390 × 844 CSS px, DPR 2, touch/mobile emulation, `en-US` browser locale. App language is independently recorded as English or Spanish. Admin viewport 1440 × 1000 CSS px, DPR 1.
- No physical phone, Android emulator or iOS simulator was used. PNG dimensions do not imply native device support.

## Environment inspection and isolated services

The selected workspace is Linux x86_64. Android SDK/platform tools are present, but no installed emulator/system image or `/dev/kvm` was available. Xcode/iOS Simulator is unavailable on this host. Approximately 0.9GB of free workspace disk remained during capture. No emulator/system-image installation, operating-system alteration or file cleanup was attempted.

Existing local services were checked and reused: PostgreSQL 16 in the `vivablue-stage6-postgres` development container, database `vivablue_dev` at loopback port 55434; development Keycloak at `https://localhost:8443`; API at port 4000; and the actual Next.js dashboard at port 3000. The database was not reset, migrated or replaced.

A second instance of the unchanged compiled API ran on loopback port 4010 for this review, explicitly checking the development database target before startup. Its temporary environment restricted CORS origins to the local renderer/admin, disabled media uploads and used email capture mode. It did not connect to production financial, identity, database, email or storage services. Existing draft image references can request public website assets; no production API integration was configured.

## Temporary React Native browser renderer

The mobile repository remains configured for Android/iOS. A `git archive` copy of `apps/mobile` was created outside the repository at `/workspace/visual-review/runtime/apps/mobile`. All 25 `app/` and `src/` files in that copy and the original repository were checked against pre-capture SHA-256 hashes: **zero differences**.

Only this external temporary runtime received browser support:

1. Expo Web platform/Metro configuration and an entry wrapper; `react-native-web@0.21.4` was installed separately, matching Expo 54's `~0.21.0` compatibility range. Original package manifests and lockfiles were not edited.
2. A web-only `expo-secure-store` adapter stored tokens in this test browser's sessionStorage. **This does not test or replace native SecureStore.**
3. Expo WebBrowser's browser completion helper completed the actual SessionProvider PKCE flow. A diagnostic wrapper recorded native Alert arguments without supplying replacement UI. React Native Web does not display those native alerts.
4. A new public PKCE client, `vivablue-visual-review`, was created only in the local Keycloak development realm with the exact loopback renderer callback. Existing native/admin clients were unchanged. Chromium trusted the specific development TLS certificate pin; general TLS validation was not disabled.
5. A loopback HTTP proxy at port 4011 forwarded requests to the unchanged API at 4010. It allowed browser PATCH/DELETE CORS preflights for the exact renderer origin. API response bodies were not mocked or transformed. The original API's default CORS methods had prevented the language update in the temporary browser runtime.
6. A local HTTPS server served the exact existing bundled logo bytes as a published synthetic lookbook image. No AI imagery, new branding art, customer photography or old HTML prototype was substituted.

Metro served the temporary project at `http://localhost:8090`. This is an unsupported visual test adapter, not a newly shipped web platform, native runtime or deployment. Temporary scripts, package installation, certificates, tokens, credentials and logs are outside the Git artifact set.

## Test data and actions

The existing development service, stylist, modifier and customer were used. Additional isolated synthetic records supplied a clearly named logo-only lookbook item, product and free event. A separate local QA administrator was created to render existing administrator-only access controls; existing account roles were preserved.

Customer UI actions performed: actual PKCE sign-in; English/Spanish preference switching; service/modifier/consultation/stylist/slot/policy selection; booking request; favorites save; free-event registration; and appointment refresh. The manager confirmed the request through the actual dashboard. No changes to service pricing or appointment rules were made.

For screenshots requiring unsupported native dialogs, the cancellation request and account-deletion review request were created through the real local API, then displayed by unchanged components. A synthetic cash receipt was explicitly recorded as a local QA fixture with a no-money-moved note. This was not a live payment or refund. No account was deleted, no private photo approved and no customer email sent. Admin edit forms were populated from existing records without submitting changes. Language preference was restored to Spanish, its starting value. Synthetic records remain in the isolated development database for traceability.

## Commands and outcomes

These are the relevant executed capture/validation commands; private credentials, token material and raw logs are intentionally excluded. Paths beginning `/workspace/visual-review` are temporary tools outside the repository, not files included in this change.

| Command / action | Result |
| --- | --- |
| `git branch --show-current`; `git rev-parse HEAD`; `git status --short` | Confirmed the existing development branch and source commit. Initially clean; only `docs/app-screenshots/` was added by this task. |
| `git archive HEAD apps/mobile` piped to extraction in the temporary runtime | Copied tracked mobile source without changing the application. |
| `npm --prefix /workspace/visual-review/web-deps --cache /workspace/npm-cache install --legacy-peer-deps --ignore-scripts --no-fund` after preparing the external dependency manifest | Installed the temporary browser dependency tree; no original lockfile changed. This is not a replacement app install or dependency-remediation claim. |
| `NODE_EXTRA_CA_CERTS=… node /workspace/visual-review/run-api.mjs` | Started the unchanged compiled API on local port 4010 with checked development environment overrides. |
| `node /workspace/visual-review/cors-proxy.mjs` | Started local header-only CORS adapter at 4011. |
| `python /workspace/visual-review/assets-server.py` | Served only the bundled-logo fixture over local HTTPS. |
| Temporary-runtime `npm start -- --web --localhost --port 8090` with the public development variables below | Expo Web bundled and rendered the unchanged screen components. |
| `curl -s -i -X OPTIONS http://localhost:4010/api/me -H 'Origin: http://localhost:8090' -H 'Access-Control-Request-Method: PATCH' -H 'Access-Control-Request-Headers: authorization,content-type'` | HTTP 204, `Access-Control-Allow-Methods: GET,HEAD,POST`; confirmed the temporary browser incompatibility. |
| `python /workspace/visual-review/capture-entry.py` | Captured entry/empty/provider forms. |
| `python /workspace/visual-review/debug-login.py` | Confirmed actual SessionProvider PKCE exchange and customer API identity; no token was printed or included in artifacts. |
| `python /workspace/visual-review/capture-mobile.py` | Completed UI booking, manager confirmation, favorite, event registration and English/Spanish capture sequence after local runtime setup corrections. |
| `python /workspace/visual-review/capture-extras.py` | Captured additional Spanish screens and browser network-loss/restoration states. |
| `python /workspace/visual-review/capture-admin.py` | Captured all requested management areas and existing edit/detail/permission views using real development SSO. |
| `python /workspace/visual-review/review-contact-pages.py` | Produced temporary contact sheets for visual inspection; these derived sheets are excluded from the deliverables. |
| SHA-256 comparison of the 25 mobile `app/` and `src/` files in original and temporary copy | Both sets matched. `git diff HEAD --` contained zero tracked application changes before artifact addition. |
| `python /workspace/visual-review/verify-images.py` | Decoded PNGs, checked expected dimensions and capture hashes; supplementary OCR scanned for known local credentials/token patterns. See final artifact validation below. |

Public environment used by the final temporary renderer:

```text
APP_ENV=development
EXPO_PUBLIC_API_URL=http://localhost:4011
EXPO_PUBLIC_AUTH_ISSUER=https://localhost:8443/realms/vivablue-dev
EXPO_PUBLIC_AUTH_CLIENT_ID=vivablue-visual-review
EXPO_PUBLIC_AUTH_AUDIENCE=https://api.vivabluesalon.example
EXPO_PUBLIC_DEMO_GALLERY=false
EXPO_NO_TELEMETRY=1
```

The local CA path and separate Expo state directory were also supplied. These values are documentation of the test renderer, not production setup instructions.

### Setup failures and limitations

Early temporary Web runs needed a local entrypoint instead of an out-of-root symlink and Metro watch folders for the existing vendor module links. An initial browser sign-in attempt timed out before the browser completion helper was in place. Language capture then failed because of the CORS method restriction described above. Capture scripts also required correct translated labels and a row-specific event-registration selector. These were temporary runtime/automation corrections; they did not justify modifying app source or fabricate successful screens.

A local `file://` contact-sheet navigation was blocked by browser policy; the inspection tool used in-memory HTML containing the already captured images. No browser policy was changed. The contact sheets are not presented as application screenshots.

Native splash, native alerts, OS share/export and physical-phone behavior could not be captured. Browser date/font/touch behavior is not proof of corresponding native behavior. Unit/integration/native-build pipelines were not rerun for this screenshot/documentation-only change, and their earlier results are not represented as tests of these captures.

## Artifact validation

The final artifact check covers PNG decoding, consistent dimensions, image hashes, gallery links, metadata completeness, the exact allowed file list and absence of application-source changes. All images were inspected in contact sheets, with representative screens checked at full size. Credential-entry forms are empty in saved images; visible names and IDs belong to synthetic records. OCR is supplementary and cannot establish privacy by itself. Original screenshots are not cropped, composited, retouched or AI-generated.

Final checks passed: **78/78 PNGs decoded**, all dimensions and recorded image hashes matched, **319 local gallery/documentation links resolved**, both sets of **25 mobile source hashes matched**, and no known local credentials or JWT patterns were found in the documentation or supplementary screenshot OCR. The final file list contains **83 additions, all screenshots/documentation**. An initial dimension check found the provider popup at its browser default size; it was recaptured at the required 390 × 844 viewport before the successful rerun.

See [FILES.md](FILES.md) for the exact artifact boundary and [capture-manifest.json](capture-manifest.json) for image SHA-256 values. No temporary runtime code, private logs, environment files, certificate, token, password, database dump or dependency directory is included.
