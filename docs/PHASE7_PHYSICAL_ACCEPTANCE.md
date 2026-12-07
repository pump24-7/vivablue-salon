# Phase 7 — physical-device acceptance and integration

Status on December 7, 2026 (America/New_York): **physical tests have not run**. The owner has an Android phone, an iPhone and an HP Chromebook with its Linux development environment. The owner confirmed that neither an Expo account nor a paid Apple Developer membership is set up. The Chromebook reports x86_64, 2.7 GiB RAM (about 850 MiB available), no swap and 8.1 GiB free disk; the supplied checks found no Git, Node, npm, Java, Docker or ADB on PATH. The owner reports that Cloud SSH is **disabled by the administrator**. Device models/OS versions and USB access remain to be established. This document prepares the first requested step; it does not approve a release.

## Ordered work and evidence

| Order | Work | Current evidence / next requirement |
|---|---|---|
| 1 | Physical Android and iPhone acceptance | **Deferred at the owner's request.** Phones are available; Cloud SSH is blocked by the administrator, local resources are limited and iPhone signing accounts are absent. Resume with approved access or a suitable local computer, then complete both sessions. |
| 2 | Dependency triage and remediation | Continued after the owner deferred device access. See [current remediation and verification](PHASE7_DEPENDENCY_REMEDIATION.md); repeat device regressions on the resulting build when access is available. |
| 3 | Salon-controlled staging | Prepared in the [staging handoff](PHASE7_STAGING_HANDOFF.md); provisioning is pending salon-controlled resources. Establish provider/account ownership, approved HTTPS endpoints, isolated database/roles, media and email configuration using secure provider settings. No staging resources have been provisioned in Phase 7. |
| 4 | Owner acceptance with real salon configuration | Queued. Owner-approved services, qualifications, schedules, prices, bilingual policies and image rights are required; development fixtures are not approvals. |
| 5 | Store-release verification | Queued. Signed release candidates, physical accessibility/recovery evidence, provider/backup checks, privacy declarations and all six approval gates remain required. |

Record failures and blocked cases explicitly in the initial device sessions; resolve them and repeat affected tests before final acceptance. A successful compile, simulator run, component test or owner approval to begin engineering does not supply physical-device evidence.

## Known build and access evidence

- **Current post-remediation builds:** [native run 47872095711](https://github.com/pump24-7/vivablue-salon/actions/runs/47872095711) passed for Android and iOS on `c8701c09529bb5e6a02048f387002a4f8aa383d0`. Its Android development APK and unsigned iOS simulator artifact expire December 14, 2026; [PHASE7_NATIVE_BUILDS.json](PHASE7_NATIVE_BUILDS.json) records job results and archive digests. Use the matching source/dependencies when device testing resumes. These are compilation results, not device passes; expired artifacts can be rebuilt.
- [Native run 47548442326](https://github.com/pump24-7/vivablue-salon/actions/runs/47548442326) produced an Android debug APK and an **unsigned simulator-only** iOS app from application commit `18e8bf6df13b85382aac88f169bf591a6df87a53`. Artifact metadata was rechecked on December 7: neither artifact was expired; both expire December 12. Metadata and archive digests are in [STAGE6_NATIVE_BUILDS.json](STAGE6_NATIVE_BUILDS.json).
- The iOS artifact cannot be installed on an iPhone. A physical iPhone build needs Apple provisioning/signing. With a Chromebook, the available route is an EAS cloud build using salon-controlled Expo and paid Apple Developer accounts, then registered-device internal distribution. No paid plan, account enrollment or cloud build has been initiated here.
- The Android APK is a Metro development client. It is not a standalone customer application. API, HTTPS identity provider and Metro must be reachable; phone `localhost` does not refer to this Cloud workspace.
- This Cloud host is Linux, without Xcode or an exposed USB device bus. ADB is present outside PATH but cannot start because its default `/home/agent/.android` directory is read-only; setting `ANDROID_USER_HOME` did not resolve that installed ADB behavior. No physical device was enumerated or controlled. This host limitation does not establish whether the owner's Chromebook can forward USB.
- A December 7 Cloud CLI artifact-download attempt exited 1 and produced no APK. Use the authenticated Actions download page; no binary installation or local binary inspection is claimed from that attempt.

## Prepared Chromebook path: Cloud services plus USB — blocked by administrator

The reported Chromebook resources are tight for the complete application stack and unsuitable for an Android SDK/NDK build. Keep API, identity, database, admin and Metro on the existing Cloud computer; use the Chromebook for a private connection and Android USB access. This uses the isolated development environment, not a newly deployed staging service.

On December 7 the Cloud PostgreSQL container was restarted with its existing data. The six-migration command completed successfully. Keycloak 26.8.2 was downloaded and verified against the recorded official SHA-256. The API, admin, Keycloak and Metro wrappers were started. `node scripts/dev/check.mjs` passed: verified TLS/PKCE discovery, bilingual synthetic catalog/database, protected admin API and running Metro. This verifies the Cloud side only. Processes may stop when Cloud sleeps or is replaced; recheck before a device session.

Metro was stopped before dependency installation/remediation. Restart the matching development services and recheck their health before resuming phone setup; the earlier service pass does not establish that Metro is still running.

The current environment has **no configured SSH portal**, and the owner reports the setting is disabled by the administrator. An authorized workspace administrator must permit SSH before this path can proceed; neither an ordinary settings change nor the available environment-change tool can resolve that reported policy restriction. Do not work around it with another tunnel or by exposing the development services. Once authorized and enabled, verify the environment ID, SSH user and host-key fingerprint before providing or running a connection command. A Cloud web-preview URL is not a substitute for native API/OIDC/Metro connectivity.

The owner asked to return to this connection problem later, so physical testing is deferred and dependency remediation continues. This does not authorize bypassing administrator policy or inventing provider credentials. A suitable local computer or administrator-approved access remains necessary; hosted staging still requires salon-controlled providers and configuration. Do not treat an installed APK launcher as a functional physical-device acceptance pass.

The following are instructions for the Chromebook, not commands already executed there. Install the small connection/USB tools in Linux:

```bash
sudo apt-get update
sudo apt-get install --no-install-recommends adb openssh-client curl ca-certificates tar unzip
```

A native Codex CLI avoids installing Node/npm on the Chromebook. This official Linux x86_64 release and its `tcp-tunnel` command were verified in Cloud; it is not an application dependency upgrade:

```bash
mkdir -p "$HOME/.local/bin" "$HOME/.cache/vivablue-tools"
cd "$HOME/.cache/vivablue-tools"
curl -fL https://github.com/openai/codex/releases/download/rust-v0.174.0/codex-x86_64-unknown-linux-musl.tar.gz -o codex-0.174.0-linux-x86_64.tar.gz
printf '%s  %s\n' 'f724403204e9c42ce4d4f7d4a3de15b1d7aadb267cd0dd86e1f8d6e6da54aca1' 'codex-0.174.0-linux-x86_64.tar.gz' | sha256sum --check -
```

Continue only if the checksum reports **OK**:

```bash
tar -xzf codex-0.174.0-linux-x86_64.tar.gz codex-x86_64-unknown-linux-musl
install -m 755 codex-x86_64-unknown-linux-musl "$HOME/.local/bin/vivablue-codex-0.174.0"
"$HOME/.local/bin/vivablue-codex-0.174.0" --version
"$HOME/.local/bin/vivablue-codex-0.174.0" login --device-auth
```

Complete login in the provider's interface using the same account that owns the Cloud task; do not paste authentication/device codes into chat. The versioned executable name avoids replacing an existing CLI. Authentication and portal access still need to be verified on the Chromebook.

After SSH access is verified, keep one connection open with **loopback-only** forwards for 3000 (admin), 4000 (API), 8443 (identity) and 8086 (Metro). Forward the Android device ports 4000, 8443 and 8086 to that Chromebook using ADB. PostgreSQL is not forwarded. The resulting `localhost` chain intentionally ends at the matching Cloud development services.

Transfer only the development CA certificate and the private phone-test credential subset through the verified SSH connection. The subset at `work/phase7/device-credentials.json` contains only synthetic customer/manager passwords; it excludes database passwords, OAuth client secrets and cookie keys. Keep it private on the Chromebook and out of screenshots. Never copy CA/server private keys. Download the Android APK from the authenticated Actions page, share the downloaded ZIP with Linux if needed, and follow the install/TLS steps below. No Chromebook connection, download, installation or device pass is claimed yet.

## Alternative: full stack on a sufficiently resourced developer computer

The owner already supplied the prerequisite output above. The commands below remain a reference for a different computer or a deliberately enlarged Linux environment; do not install the full stack on the reported Chromebook just to follow this alternative.

1. In the Chromebook Linux terminal, collect these non-secret prerequisite checks. These commands are instructions for the owner's machine, not completed checks here:

   ```bash
   uname -m
   cat /etc/os-release
   free -h
   df -h "$PWD"
   node --version
   npm --version
   java -version
   docker version
   docker compose version
   adb version
   ```

   Missing tools are setup requirements, not application failures. Use the repository's Node/npm requirements, Java 21 for local Keycloak and PostgreSQL 16. Confirm adequate RAM/disk before running Keycloak, PostgreSQL, Next.js and Metro together. Use the existing Android CI APK to avoid a full SDK/NDK compile on a resource-limited Chromebook.

2. Follow [DEVELOPMENT.md](DEVELOPMENT.md) for the isolated database, local identity provider, API/admin and Metro. Keep generated credentials in ignored local files. Do not paste passwords, provider keys, tokens or signing material into chat, GitHub or the acceptance record.

3. Enable USB debugging on the Android **phone**, connect it with a data-capable cable, and allow the Chromebook's Linux USB connection if offered. Approve the phone's USB-debugging prompt. In Linux, run `adb devices -l`. Stop if it is empty, offline or unauthorized. Do not enable Chromebook Developer Mode or reset the Chromebook merely to work around a missing device.

4. With exactly the intended phone selected, install the extracted Android APK. Replace `PHONE_SERIAL` and the path locally; do not publish serial numbers:

   ```bash
   adb -s PHONE_SERIAL shell getprop ro.kernel.qemu
   adb -s PHONE_SERIAL shell getprop ro.product.model
   adb -s PHONE_SERIAL shell getprop ro.build.version.release
   adb -s PHONE_SERIAL install -r /path/to/app-debug.apk
   adb -s PHONE_SERIAL reverse tcp:4000 tcp:4000
   adb -s PHONE_SERIAL reverse tcp:8443 tcp:8443
   adb -s PHONE_SERIAL reverse tcp:8086 tcp:8086
   ```

   A `ro.kernel.qemu` value of `1` identifies an emulator and does not qualify for this phase. A different value alone is not proof of a physical device; the tester must identify the actual phone. Trust only the generated **development** CA certificate as explained in [MOBILE_RELEASE.md](MOBILE_RELEASE.md). Never transfer the CA private key. Open Metro at `http://localhost:8086` in the installed development client, with all local services running in Linux.

5. For iPhone, the account owner needs to create a [salon-controlled Expo account](https://expo.dev/signup) and complete [Apple Developer enrollment](https://developer.apple.com/programs/enroll/), including the provider's identity/business checks, agreements and payment. Those owner actions have not been performed by this session. Keep credentials and two-factor codes in the provider's own interface. Then establish the Expo project, check build-plan limits, and register the test iPhone through the supported EAS provisioning flow; store signing material in provider credential management. The existing `development` EAS profile targets a physical iPhone, while `development-simulator` does not. Use [MOBILE_RELEASE.md](MOBILE_RELEASE.md) for build commands after account/project configuration. Android USB testing with the existing APK does not require these Apple/Expo accounts.

6. Before building for iPhone, arrange reachable development API/identity endpoints and Metro. The current local setup binds to loopback and its TLS certificate covers only localhost/127.0.0.1. Chromebook port forwarding alone does not fix the issuer, TLS hostname or service bindings. A local LAN setup needs deliberate bindings, certificate names, phone trust and matching advertised OIDC issuer; an approved HTTPS development service is another option. Do not disable TLS validation, expose PostgreSQL or forward development ports to the public internet. Staging provisioning remains the later third step.

Record the native artifact commit **and** the Metro JavaScript commit/configuration. Prefer the same application revision for both. The subsequent `8227a33` commit changes documentation only. A changed native dependency, plugin or permission requires a rebuilt client.

## Test-session prerequisites

Use synthetic records in an isolated development environment for this first pass. Each session needs two distinct customer accounts (A and B), a separate manager session, a qualified test stylist with future availability, the test service/modifier and bilingual test policies. The built-in fixture provides one customer; create the second through the configured registration flow. Never use a manager or stylist as the second customer. Do not reuse real customer accounts.

Inspect the actual records before assuming seeded values are current: the seeder preserves existing records. Initial synthetic values are a 45-minute service at 2500 cents, a 15-minute/500-cent modifier and a 15-minute booking buffer. The server quote remains authoritative, including any configured adjustments. No real service or charge is provided by these fixtures.

Saved-look tests need a published, rights-reviewed test look. The website reference entries are initially unpublished and the demo-gallery switch is not a substitute. Use an authorized non-personal test image and the existing manager review workflow. Photo-withdrawal testing also needs an approved upload owned by A and a linked published look; uploads are disabled in the default local setup. If that fixture/provider is unavailable, mark that subcase **blocked** and preserve the outstanding test for configured media integration. Do not fabricate upload records or claim provider deletion.

## Execute on each physical phone in English and Spanish

| ID | Actions | Required observation |
|---|---|---|
| P7-01 Login | Cold launch online; choose Sign in or create account; cancel once, then authenticate as A; return through `vivablue://auth/callback`; restart and sign out/in. | Correct native callback and account; no crash, duplicate session or personal data after sign-out. Record device/browser prompts. Provider recovery is separate if recovery email is not configured. |
| P7-02 Language | Switch English → Español on Home, visit Services, My Viva, Appointments, Favorites and Privacy; restart; switch back. | Labels and account preference persist, appointment dates remain salon-local, no layout blocks an action. Repeat with B's different language preference. |
| P7-03 Booking | Choose the synthetic service, modifier and qualified stylist; inspect a future slot and authoritative quote; accept consultation/policies; submit once. Attempt the same slot from B on the other phone. | One persisted `requested` appointment for A; details, modifier, duration and price match the server. B cannot double-book. Reconcile a lost response in Appointments/admin before retrying. |
| P7-04 Confirmation | As manager, confirm A's request; bring the phone back to Appointments and Appointment updates; use Refresh if necessary. | Status becomes `confirmed` with the correct stylist/time and corresponding in-app update. This is not proof of OS push or external email. |
| P7-05 Cancellation | First dismiss Request cancellation; then send it; inspect admin and B's availability; manager approves cancellation; refresh both phones. | Dismissal changes nothing; submission becomes `cancel_requested` and keeps the slot reserved; manager action becomes `cancelled`, retains history and releases the slot. |
| P7-06 Saved looks | Save the authorized look, open Favorites/My Viva, restart, then remove it and revisit the gallery. | Exactly the owning customer's favorite persists; removal updates both screens/counts. Unapproved/demo images cannot satisfy the test. |
| P7-07 Privacy | Inspect email preference/availability, cancel export confirmation, then export and dismiss the OS share sheet; submit a deletion-review request once; manager reviews it. Withdraw a prepared test-photo consent when available. | No share before confirmation; export contains only A's data; request is shown as review, not completed erasure; linked imagery is hidden after withdrawal. Record provider-dependent subcases as blocked when unavailable. Keep exports/screenshots private. |
| P7-08 Offline recovery | After loading the app, make the API unreachable while retaining Metro; refresh, restore API and retry. Separately test connection loss during submission and background/foreground. | Recoverable error, no false success, no duplicate booking/write, correct state after reconnect. A Metro client may need Metro to cold-start: standalone cold-start offline remains a separate embedded/signed-build check in step 5. |
| P7-09 Account isolation | Give A distinct profile/favorites/appointments; begin a slow read/export, sign out and authenticate as B; inspect Home/My Viva, appointments, favorites, notices, receipts, privacy and profile; go back/foreground/restart; then return to A. | No A data or delayed share/confirmation appears for B; B cannot mutate A's records; A's data remains intact. Provider browser SSO must actually select B—do not assume signing out clears the provider's browser session. Record any case that could not be reproduced. |

For export testing, respect the existing three-per-hour limit; do not loosen rate limits to finish a session. Use API/admin state to corroborate UI behavior without copying bearer tokens into a report. Device screen recordings must exclude sign-in passwords, notification contents from other apps and unrelated personal information.

## Record and hand off results

Copy the following structure into a private test record for **each** platform, and update [DEVICE_ACCEPTANCE.md](DEVICE_ACCEPTANCE.md) with only a sanitized summary/evidence reference after execution:

```text
Tester alias and date/time/timezone:
Platform / physical phone model / OS:
Native build commit / version / signing type / artifact reference:
JavaScript commit / development endpoint aliases:
Synthetic customer A/B and manager aliases (no credentials):
Case ID / language / pass | fail | blocked | not_run:
Expected / observed result:
Private evidence reference / defect reference / retest result:
```

Do not mark the entire privacy or isolation case passed when a subcase was blocked. Keep raw account exports, credentials and device identifiers out of the public repository. Clean up through normal cancellation, opt-out and image-withdrawal workflows; retain audit history. Both phones must have actual session results before physical acceptance can be assessed. None of the six production approval flags should change merely because this packet exists.

## Checks performed for this handoff

| Check on the Cloud workspace | Actual result | Limitation |
|---|---|---|
| `git status --short`, `git rev-parse HEAD`, remote branch/PR inspection | Started clean at `8227a33f9a19040abf3eead2ec491854a3195cb8`; PR #1 open/draft/unmerged; main unchanged | Repository state, not phone execution |
| `/workspace/tools/android-sdk/platform-tools/adb devices -l` | Exit 1: ADB cannot create its default state directory | No phone enumeration succeeded |
| Same command with `ANDROID_USER_HOME=/workspace/stage7/android-user` | Exit 1 with the same state-directory error | Does not diagnose the owner's Chromebook |
| `gh run download 47548442326 --repo pump24-7/vivablue-salon --name android-development-client --dir work/phase7/android-artifact` | Exit 1; no files downloaded (actual destination was the absolute workspace path) | Artifact metadata was checked separately; no new binary inspection |
| `git diff --check` and local documentation-link/approval-state checks | Passed; links resolve, all six flags false, all 20 matrix rows still Not run on both platforms | Documentation validation only |
| `docker --host=unix:///var/run/docker.sock start vivablue-stage6-postgres` with inherited Docker target variables unset | Existing isolated PostgreSQL container started | Retains data; no reset or production connection |
| `npm --prefix apps/api run migrate` | Exit 0 against verified loopback `vivablue_dev` on port 55434 | No destructive migration or historical-data removal |
| `node scripts/dev/run.mjs auth`, `api`, `admin`, `mobile` | Four existing services started; auth uses the verified local Keycloak installation | Local listeners only, no external provider or deployment |
| `node scripts/dev/check.mjs` | All four service checks passed | Does not test a phone, SSH forwarding or a native callback |
| `python scripts/dev/verify-browser.py` | Exit 0; 13 browser/API checks passed with real local Keycloak/PostgreSQL | Verified admin SSO, PKCE rejection, refresh, registration, profile/language, quote, booking, confirmation/cancellation, inbox ownership and revocation; not native/physical execution |
| Official Codex 0.174.0 archive digest, `--version`, `tcp-tunnel --help` | Digest matched; native executable and tunnel command available | No account login or tunnel established in this session |

The [documentation-commit application pipeline](https://github.com/pump24-7/vivablue-salon/actions/runs/47864846569) also passed on December 7. Application sources, application dependencies, native settings and approval flags are unchanged by this handoff. Existing local development services/data were resumed; the browser suite created synthetic registrations and cancelled test appointments, preserving audit history. No real salon records were loaded. Native builds remain the dated Stage 6 evidence; no new physical-device pass is claimed.
