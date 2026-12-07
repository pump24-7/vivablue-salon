# Android and iPhone development and release

Both platforms have equal priority. The Expo/React Native app is in `apps/mobile`; the HTML prototype is not a mobile build. See `STAGE6_RELEASE_PREPARATION.md` for observed results rather than treating these instructions as completed device tests.

For the current physical Android/iPhone testing sequence, Chromebook setup and per-scenario evidence requirements, use [PHASE7_PHYSICAL_ACCEPTANCE.md](PHASE7_PHYSICAL_ACCEPTANCE.md). Device availability does not establish installation or a passing test.

## Tools and local services

Use Node 22.13+ (Node 22 CI, Node 24 local checks), npm and per-app lockfiles, Git, PostgreSQL 16 with `pgcrypto`/`btree_gist`, OpenSSL and the Keycloak version documented in `DEVELOPMENT.md`. Android needs Android Studio/SDK, JDK 17+, platform/build tools 36, NDK 27.1.12297006, CMake and an emulator or USB-debuggable device. Reserve at least 30 GB for SDK/build caches. iOS needs macOS, Xcode 26 or later for store preparation (CI selects 26.2) with simulator runtimes, command-line tools, CocoaPods and adequate disk space. A physical iPhone needs Developer Mode and Apple provisioning; a simulator build does not require distribution credentials.

From the repository root:

```bash
npm ci --prefix apps/api
npm ci --prefix apps/admin
npm ci --prefix apps/mobile
node scripts/dev/setup.mjs
docker compose --env-file work/dev/database.env -f docker-compose.dev.yml up -d
npm --prefix apps/api run migrate
npm --prefix apps/api run seed:dev
```

Use `DEVELOPMENT.md` to install/run local Keycloak with `VIVABLUE_KEYCLOAK_BIN`. In separate terminals:

```bash
node scripts/dev/run.mjs auth
node scripts/dev/run.mjs api
node scripts/dev/run.mjs admin
node scripts/dev/run.mjs mobile
```

Metro defaults to **8086** in the runner; `VIVABLUE_METRO_PORT` can override it. API 4000, admin 3000, Keycloak HTTPS 8443 and PostgreSQL loopback 55434 remain unchanged. Generated credentials stay in ignored private `work/dev/credentials.json`; use the synthetic customer/manager/admin identities listed in `scripts/dev/fixtures.json`. Do not publish these files. Nothing in these commands accesses production or charges a customer.

Check configuration before building:

```bash
npm --prefix apps/mobile run preflight
npm --prefix apps/mobile run typecheck
npm --prefix apps/mobile test
npm --prefix apps/mobile run test:config
cd apps/mobile
npx expo-doctor
npx expo install --check
npx expo export --platform all --output-dir ../../work/device-export
```

`all` means Android and iOS because the Expo config explicitly declares those two platforms. JS exports exercise Metro/Hermes bundling; they do not compile or install native apps.

## Android emulator or physical device

Connect your Android emulator or USB-debuggable phone; confirm it appears in `adb devices`. For the generated localhost setup, forward all three device ports:

```bash
adb reverse tcp:4000 tcp:4000
adb reverse tcp:8443 tcp:8443
adb reverse tcp:8086 tcp:8086
cd apps/mobile
npx expo run:android --device --no-bundler --port 8086
```

Keep the API, auth service and Metro running. The native development client must be installed; scanning a QR code does not install it. In its launcher, open the Metro URL `http://localhost:8086`. Existing scheme `vivablue://auth/callback` must exactly match the public OIDC client's redirect allowlist and PKCE S256 configuration.

The local identity provider uses the generated local CA. On a test Android device, install only `work/dev/tls/ca.crt` as a trusted CA; never copy its private key. The development-only Android network-security configuration permits user-installed CAs **only when the native app is debuggable**. Preview/production omit this override and prohibit HTTP. TLS verification is never disabled. Remove the local CA after testing. For remote testers, prefer approved, publicly trusted HTTPS development API/identity endpoints rather than sharing private CA material.

If using another computer, start the services and Metro there. `localhost` on a phone is the phone; reverse port forwarding does not reach this Cloud workspace from an unrelated computer. A Cloud web preview is not automatically a device-reachable API/OIDC/Metro setup.

## iPhone simulator and physical iPhone

On a Mac with the local services running, boot an iPhone simulator and trust the **local test** root certificate:

```bash
xcrun simctl keychain booted add-root-cert work/dev/tls/ca.crt
cd apps/mobile
npx expo run:ios --no-bundler --port 8086
```

The simulator can reach the Mac's localhost. Keep Metro on 8086 and verify Safari can reach the configured identity-provider discovery page with a valid certificate before attempting sign-in.

For a physical iPhone, configure reachable HTTPS development endpoints first. The generated `localhost` issuer cannot point to the Mac from the phone. Set the API origin, issuer, public client ID and audience consistently in the app, API and provider; register `vivablue://auth/callback`. Use an approved development hostname with a valid certificate, or a deliberately managed local hostname/certificate trusted on the test phone. Update the provider's advertised issuer as well as the app URL. Do not solve certificate errors by disabling validation.

```bash
cd apps/mobile
npx expo run:ios --device --no-bundler --port 8086
```

Select the salon's development team in Xcode, register the phone and enable Developer Mode. For Metro over Wi-Fi, run Expo with `--lan --port 8086` on the same trusted network and open the reachable URL in the installed development client. Verify firewall access and avoid public exposure of development services.

## EAS development, preview and store configuration

`eas.json` provides `development`, `development-simulator`, `preview`, `preview-simulator` and `production`. Development is a Metro-connected client; preview embeds the JavaScript bundle; production emits an Android App Bundle and a signed iOS store build. Simulator builds cannot be installed on a physical iPhone. Identifiers remain `com.vivabluesalon.app` and scheme `vivablue`.

Before using EAS, bind a **salon-owned** Expo project and configure its UUID, Android signing ownership and Apple team/profiles in the provider. Store private credentials in its credential manager. Configure these public build variables in the appropriate EAS environment:

```dotenv
APP_ENV=preview
EXPO_PUBLIC_API_URL=https://<approved-development-api-host>
EXPO_PUBLIC_AUTH_ISSUER=https://<approved-development-identity-issuer>
EXPO_PUBLIC_AUTH_CLIENT_ID=<public-mobile-client-id>
EXPO_PUBLIC_AUTH_AUDIENCE=<api-audience>
EXPO_PUBLIC_DEMO_GALLERY=false
EAS_PROJECT_ID=<salon-owned-project-uuid>
```

The angle-bracket entries are placeholders, not working configuration. Anything named `EXPO_PUBLIC_*` is included in the application; it must never contain a client secret, password or provider key. Rebuild the binary/bundle after changing endpoints. Do not distribute a build containing someone else's localhost configuration to customers.

After that setup, the development commands are:

```bash
cd apps/mobile
npx eas-cli build --profile development --platform android
npx eas-cli build --profile development --platform ios
```

EAS may require a paid plan/queue and Apple registration. These commands are documented, not executed in this session. No store submission or automatic deployment command is included. Before any store build, resolve the dependency findings, complete actual-device acceptance and record the six explicit approvals in `config/release-approvals.json`; all remain false pending evidence/owner review. Increment build numbers/version codes for distribution. Do not mark a gate true simply to make a build pass.

## Device acceptance procedure

On both platforms, record model, OS, app commit/build, language and result in `DEVICE_ACCEPTANCE.md`. Use synthetic records and the isolated development service, never a real payment.

1. Cold launch online/offline; verify bundled logo, splash, navigation, readable error/retry and no private-data flash.
2. Register/sign in through PKCE, return by deep link, cancel sign-in, refresh an expired token, revoke/disable the account and sign out. Provider password recovery/email verification must also be tested after provider setup; the local fixture provider intentionally lacks production recovery email.
3. Select the development service, modifier, qualified stylist and real available slot. Review authoritative price, consultation and bilingual policy acknowledgments, then submit. Retry after a simulated lost response and confirm one appointment.
4. In the SSO admin, confirm or decline. Refresh/foreground the phone, verify in-app status and details, then request cancellation. Verify approved cancellation frees the slot; test competing requests from a second account.
5. Save/remove an approved look, edit profile/language, browse products and register for a free event. Cancel the event in admin and check history.
6. With synthetic receipts already handled in the test scenario, record a payment/refund in admin and check only the owning customer's receipts. Test opt-in/opt-out with local email capture; no external messages should be sent.
7. Confirm privacy export sharing, reject sharing, change account while export loads, submit deletion review and withdraw a test photo release. Check admin queue and linked-gallery withdrawal.
8. Test VoiceOver/TalkBack, large text, small screens, tablet layout, keyboard dismissal, focus order, landscape restrictions, permission denial, slow/lost network, background/resume and timezone/DST edges.

Use approved business data/policies and staffed support in staging before inviting real customers. Push/SMS, real photo storage/moderation, external email, final deletion and provider recovery are independent launch gates.


## CI development artifacts

The current native verification run linked in [PHASE7_NATIVE_BUILDS.json](PHASE7_NATIVE_BUILDS.json) provides `android-development-client` (debug APK, arm64/x86_64) and `ios-simulator-development-client` (unsigned simulator app) after dependency remediation. Download while signed into GitHub; these artifacts expire December 14, 2026 and can be rebuilt later. Extract the Android ZIP and install its APK with `adb install -r <apk-path>`. Extract the iOS artifact and its inner ZIP, then use `xcrun simctl install booted <VivaBlueSalon.app-path>` on a Mac. Start Metro on port 8086 from the matching source/dependencies. The clients contain synthetic localhost configuration; follow the TLS/service steps above before sign-in. These are not App Store/TestFlight releases or standalone customer-ready apps. The Stage 6 artifact record remains historical evidence.
