# Operational development procedures

Use these with generated **local development data only**. Production database grants, retention schedules, email contracts and financial rules need a separate review. No automated card charging, subscription billing, rewards or paid-event enrollment is enabled.

## Database and process separation

Run `node scripts/dev/setup.mjs`, all migrations, then `npm --prefix apps/api run seed:dev`. Repeat setup retains generated passwords. Migration 006 is additive; retain migrations 001–005 and the historical finance/program tables. Never apply archival `db/001_init.sql` over a migrated database.

`DATABASE_URL` uses `vivablue_app`; `WORKER_DATABASE_URL` uses `vivablue_worker`; `MIGRATION_DATABASE_URL` uses the isolated development owner. The API cannot rewrite stored appointment amounts or delete financial history. The worker cannot read payment records or edit appointments. For hosted environments, have the database administrator reproduce/review these grants without using the local seed script.

```bash
cd apps/api
node --env-file=.env --import tsx scripts/verify-local-operations.ts
```

The API exposes `/health` for process liveness and `/ready` for database/schema readiness. Admin Operations reports process-local request/error counters, queue status, pending privacy work and expired-image counts. Restarting resets counters; they are not a replacement for a central metrics/alerting service. Configure database backups, monitoring, on-call ownership and tested restore targets before launch. Request logs omit query strings, bodies and authorization headers; audit/history access remains restricted. Protect logs as customer-related information and agree their retention period.

## Customer communications

Local setup uses `EMAIL_DELIVERY_MODE=capture` and a private directory under `work/dev/email-capture`. It sends no email to the internet. Enable appointment email in the customer's Privacy and updates screen only after the sign-in provider verifies the email claim. In-app appointment updates remain independent of email consent.

```bash
npm --prefix apps/api run worker:notifications
npm --prefix apps/api run worker:media
```

These are bounded, one-shot jobs. Schedule the approved notification worker roughly once a minute in staging/production, using its restricted database identity. Test reminders, customer language, provider rate limiting and opt-out. Multiple workers claim rows with database leases and skip locked work. Delivery retries use a stable provider idempotency key, bounded attempts/backoff and a conservative 23-hour retry window. After that, or after an uncertain outcome, review with the provider before any retry. Never hand-edit a sent row to force another email.

External email is implemented through a Resend adapter but was not exercised against the provider. Activation requires `EMAIL_DELIVERY_MODE=resend`, `EMAIL_PROVIDER_APPROVED=true`, `EMAIL_FROM` and `EMAIL_API_KEY` in the approved secret store. Verify sender domain, SPF/DKIM/DMARC, agreement, budget, bounce/complaint handling and retention. Do not paste keys into an issue, report or PR. Capture mode is rejected in production. Cancellation notices and reminders require opt-in; staff must contact affected customers through an approved alternative when email is unavailable. A delivery already handed to a provider cannot be recalled by a later opt-out.

OS push notifications and SMS are not implemented. The mobile inbox is an in-app feature, not evidence of background delivery.

## Salon receipts and reconciliation

Admin Finance records **money already handled at the salon**. Confirm the appointment; verify the stored quote and actual receipt; select cash or salon card terminal. Card records require the terminal reference. The API checks the exact authoritative appointment amount, idempotency, one active receipt per appointment and manager authorization. Do not enter PAN, CVC or other cardholder secrets in references/notes.

Record a refund only after the original processor/cash refund is complete. Partial refunds cannot exceed the remaining receipt amount, including simultaneous requests. Voiding corrects an erroneous ledger entry and does not return funds; refunded payments cannot be voided. Historical entries remain intact. Date filters/reconciliation use the salon timezone; totals cover all rows while lists are capped at 1,000. The mobile customer sees only their own latest 100 receipts, with refunds and void status; request older records from staff.

Tax, tips, deposits, adjusted prices, installment payments, disputes, Stripe payout/webhook reconciliation, retail checkout and paid events require separately approved workflows. Never use the retired membership checkout to fill these gaps.

## Privacy and images

Customers can export their own data, withdraw linked photo consent, change email consent and initiate an account-deletion review. The native share sheet opens only after confirmation; the export is discarded if the account changes while loading. Exported records include owned archived records where relevant; this does not activate the historical programs.

Managers review requests in Operations and provide a response in the customer's language. Coordinate retention/legal holds, identity-provider deletion/revocation, storage/CDN deletion, external processors and backup expiry; keep a documented evidence trail. The current workflow cannot mark a request as fully erased. A privacy/support website and a complete accountable deletion procedure are still needed for store launch.

For customer imagery, enter its source upload ID when creating the lookbook entry. The ID cannot subsequently be detached from consent. Withdrawal hides linked images and prevents republishing. Unlinked external URLs/CDN copies need manual tracking and removal. Existing private signed URLs may remain usable until expiry. Uploads stay disabled until private storage, image inspection, moderation and retention are verified.

The media worker defaults to **dry-run**. `--apply` requires approved private storage and explicit operational authorization; it deletes only expired pending-upload/rejected objects. Pending-review and approved imagery are excluded. This session used an in-memory fake object remover in integration tests; no cloud object was deleted.

## Local backup/restore drill

With the dedicated local container running, choose its actual `vivablue-*` name:

```bash
VIVABLUE_DEV_DB_CONTAINER=vivablue-stage6-postgres node scripts/dev/verify-backup.mjs
```

The Linux/Docker script checks the fixed local `vivablue_dev` database, creates a private custom-format dump and restores into a new `vivablue_test_restore_*` database. It checks eleven table counts and six migration records. It retains both the backup and restored copy; it never overwrites the source. For a Compose container, inspect its name with `docker compose -f docker-compose.dev.yml ps`. Hosted backups additionally need encryption, access controls, point-in-time recovery, retention, restore ownership/grants, measured RPO/RTO and a provider-specific drill. This local check is not production recovery certification.
