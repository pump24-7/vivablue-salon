# Phase 7 staging and acceptance handoff — December 7, 2026

**Prepared, not provisioned.** The owner deferred the physical-device connection issue. Cloud SSH is disabled by the administrator; no alternative tunnel was established. Dependency remediation can proceed independently. Physical Android/iPhone acceptance, hosted staging, owner acceptance and signed-release verification remain pending. See [dependency results](PHASE7_DEPENDENCY_REMEDIATION.md) and [device handoff](PHASE7_PHYSICAL_ACCEPTANCE.md).

This document records the configuration and acceptance contract for the existing application. It is not a claim that endpoints, accounts, databases or provider approvals exist. No production connection, hosted migration, customer communication, cloud-object deletion, store submission or deployment was performed. Do not place credentials in this document, GitHub, chat or mobile public variables.

## 1. Salon-controlled resources

| Resource | Required configuration and ownership | Evidence before use |
|---|---|---|
| Identity | Salon-owned tenant; public mobile client with authorization code + PKCE; separate confidential admin client; workforce MFA and recovery | Verified issuer/discovery/JWKS, API audience, exact callbacks, email verification/recovery/revocation, administrator access recovery |
| API/admin hosting | Separate staging services, approved HTTPS domains/certificates, secret store, retained build commit, process supervision and rollback | API `/health` and `/ready`; protected admin sign-in and role denials; restart and rollback drill |
| PostgreSQL | Isolated staging PostgreSQL 16 with required extensions; migration owner, restricted app and worker roles; private/network-restricted access | Certificate verification, reviewed grants, all six migration checksums, backup and restore into a new database |
| Media | Salon-owned AWS S3 private bucket and least-privilege workload identity; approved region, retention and eventual publication/CDN process | Private access, bounded signed URLs, upload confirmation, inspection/moderation, photo consent and withdrawal/removal |
| Email | Salon-approved Resend account, verified sender domain and secure API key; approved test recipients and delivery authorization | DNS authentication, opt-in/opt-out, EN/ES delivery, retries/idempotency, bounce/complaint and support procedures |
| Mobile distribution | Salon-owned Expo/EAS project and Apple Developer signing for the Chromebook-to-iPhone cloud-build route; Android signing custody and eventual Play Console | Registered test iPhone/signing, installable preview builds, physical test records; later signed store archives |

No salon-owned provider configuration was supplied or verified. The owner reported that Expo and Apple Developer enrollment are not set up. The Chromebook is unsuitable for running the complete local stack and both native toolchains with its current resources. A hosted staging backend and self-contained preview builds would remove the need for a Chromebook-hosted backend or Metro, after provider setup and approval; this does not bypass the Cloud SSH restriction.

## 2. Configuration contract

Use provider secret injection, with distinct staging credentials and no production data. Values below describe placeholders, not runnable deployment configuration. Mobile preview validation deliberately rejects placeholder/localhost endpoints.

| Process | Settings |
|---|---|
| API | `NODE_ENV=production`, host/port chosen by the host; `DATABASE_URL` for the restricted app role; `CORS_ORIGINS` containing only approved admin HTTPS origins; `AUTH_ISSUER`, `AUTH_AUDIENCE`, `AUTH_JWKS_URL`; initially `MEDIA_UPLOADS_ENABLED=false`, `EMAIL_DELIVERY_MODE=disabled`, `EMAIL_PROVIDER_APPROVED=false` |
| Migration job | Separate `MIGRATION_DATABASE_URL` for the isolated staging owner, provider-reviewed certificate-verifying TLS, repository `db/migrations/` available; credentials absent from API/admin/mobile runtimes |
| Worker | API authentication/TLS configuration plus restricted `WORKER_DATABASE_URL`; optional approved email or media settings; never the migration owner's database credential |
| Admin server | `VIVABLUE_API_ORIGIN`, `VIVABLUE_APP_ORIGIN`, `VIVABLUE_OIDC_ISSUER`, `VIVABLUE_OIDC_CLIENT_ID`, `VIVABLUE_OIDC_AUDIENCE`, secret `VIVABLUE_OIDC_CLIENT_SECRET`, independent random `VIVABLUE_COOKIE_SECRET` of at least 32 characters |
| Mobile preview | `APP_ENV=preview`, real approved `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_AUTH_ISSUER`, `EXPO_PUBLIC_AUTH_CLIENT_ID`, `EXPO_PUBLIC_AUTH_AUDIENCE`, `EXPO_PUBLIC_DEMO_GALLERY=false`, salon project `EAS_PROJECT_ID`; **no secrets** |

The API currently accepts one configured issuer and audience (`apps/api/src/auth.ts`). Customer and workforce clients must produce access tokens that match that contract. Workforce federation can be configured behind the shared issuer; unrelated customer/admin issuers are not automatically supported. Register the exact mobile callback `vivablue://auth/callback` and admin callback `<approved-admin-origin>/api/auth/callback`. Use verified identity subjects when provisioning application roles; token role claims alone do not grant salon administration. Plan a reviewed, auditable first-manager bootstrap without running the local seed script against staging.

The production API/worker pool enforces certificate verification and rejects database `ssl*` query overrides (`apps/api/src/config.ts`, `db.ts`). Use the provider's trusted CA configuration, such as a reviewed `NODE_EXTRA_CA_CERTS` file if required; never disable verification. **The migration client is separate:** `apps/api/src/migrations.ts` constructs its own `pg.Client` from `MIGRATION_DATABASE_URL` and does not inherit the pool's TLS policy. Before any hosted migration, explicitly configure and verify its TLS contract, including rejection of an invalid certificate/hostname. This remains a staging integration task, not a completed production safeguard.

Current Fastify rate limiting is process-local with `trustProxy:false` (`apps/api/src/app.ts`). Behind a shared reverse proxy, traffic may share a rate-limit identity. Select the hosting/network topology and test trusted client-IP handling before changing proxy trust; do not blindly trust forwarded headers. Multiple API replicas also need a deliberate rate-limit/monitoring strategy.

S3 integration currently uses AWS region/bucket configuration, not an arbitrary custom object-store endpoint. Approved media does not automatically become a public CDN asset. Neither automatic malware scanning nor external email delivery has been verified. Keep those features disabled until their provider acceptance is complete. Push notifications and SMS are not implemented; in-app updates must not be presented as background delivery.

## 3. Build and deployment sequence after provider configuration

The following are **future staging commands, not commands executed against a hosted system in Phase 7**. Run them in isolated build/release jobs on the reviewed commit. API and admin are separately installed applications, not root workspaces.

```bash
npm ci --prefix apps/api
npm --prefix apps/api run typecheck
npm --prefix apps/api test
npm --prefix apps/api run build
npm ci --prefix apps/admin
npm --prefix apps/admin test
npm --prefix apps/admin run build
```

Run database integration tests only on a disposable dedicated test database. For staging, first verify the target host/database identity, migration TLS, backup/restore and reviewed role grants. Then run the existing checksum-checked, serialized migrator using a restricted release job with its separate owner credential:

```bash
npm --prefix apps/api run migrate
```

Retain `db/migrations/001` through `006` and their exact filenames/content. Never apply archival `db/001_init.sql`, reset an existing database or run `seed:dev` on hosted staging. The migration command needs the API development dependencies (`tsx`) plus the repository migration files; a production-only dependency install is insufficient for that job. Application/runtime identities should not hold schema-owner permissions.

After readiness and grants are verified, the service supervisor can start the compiled applications:

```bash
npm --prefix apps/api start
npm --prefix apps/admin start -- --hostname 0.0.0.0 --port 3000
```

Supply approved public endpoints and the host's ports separately. API runtime configuration is loaded at process startup. Admin credentials and API origin are server-only; never add `NEXT_PUBLIC_` to them. Pin the tested Node release and lockfiles in the chosen build environment; current CI uses Node 22, and package engines require at least 22.13.0. No provider deployment manifest, DNS record or hosting account was created here.

After communication approval, schedule `node apps/api/dist/worker.js notifications` as a bounded job with its restricted environment. The compiled media job `node apps/api/dist/worker.js media` is dry-run by default. Actual external delivery and media deletion require their separate operational authorization; do not add `--apply` during a read-only acceptance drill. See [operations](OPERATIONS.md) for idempotency, uncertain deliveries and retention boundaries.

For later phone acceptance, install mobile dependencies, configure the salon's EAS **preview** environment and run `npm --prefix apps/mobile run preflight` with the same approved public values. Use the existing `preview` profiles in `apps/mobile/eas.json` for Android APK and registered-device iOS distribution. These embed JavaScript and staging endpoints; the current GitHub development APK instead requires Metro. The GitHub unsigned iOS simulator artifact cannot be installed on a physical iPhone. Do not flip production approval flags to obtain a staging build.

## 4. Owner acceptance and release evidence

Enter approved data through the existing management UI after bootstrap; preserve historical finance/program records. Obtain the following from the owner without inventing prices or importing website imagery as presumed authorization:

- Bilingual service names/descriptions, authoritative prices, duration/buffers, modifiers and consultation rules.
- Real staff identities, qualifications, weekly shifts, time off, holidays, salon timezone and operating policies.
- Authorized lookbook/product/event imagery with photographer/model rights and linked consent where applicable; retail stock and event details.
- English/Spanish cancellation/refund/consent/privacy terms, support contacts, deletion-request website and accountable retention/deletion procedure.

Use at least two synthetic customer identities plus staff and manager identities. Record build commit, signed artifact identifier, device/OS, locale, exact scenario, outcome and redacted evidence. Reuse all scenarios in [device acceptance](DEVICE_ACCEPTANCE.md) and [the Phase 7 handoff](PHASE7_PHYSICAL_ACCEPTANCE.md); approval requires observed results. Validate time zones/DST, eligibility, simultaneous bookings, approval/decline/cancellation, offline/retry and account switching. Verify provider email with authorized test recipients and recover identity-provider, API, database and queue failures. Load approved business data only after isolation/access controls are demonstrated.

| Production flag | Required evidence still pending |
|---|---|
| `brandAssets` | Owner-approved final icon/splash/logo and imagery rights |
| `policiesAndPrivacy` | Published EN/ES policies, support and privacy operating ownership |
| `servicePricingAndSchedules` | Owner acceptance of the real catalog, qualifications, availability and booking behavior |
| `dataSafetyAndAccountDeletion` | Binary/SDK data inventory, accurate store forms, external deletion link and completed operator/provider erasure procedure |
| `deviceAcceptance` | Physical Android and iPhone journeys, accessibility/large text, network recovery and account isolation |
| `securityAndOperations` | Remaining dependency advisory disposition, least privilege, provider verification, monitoring/incident ownership and measured staging backup/restore |

All six flags in `apps/mobile/config/release-approvals.json` remain **false**. Signed Android/iOS builds, privacy-manifest/declaration review, current store requirements and recovery drills must use the actual release artifacts. Passing local tests or compiling an unsigned simulator app does not satisfy these gates. See [store readiness](STORE_READINESS.md) for the current draft inventory and owner/provider decisions.
