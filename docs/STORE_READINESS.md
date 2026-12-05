# Store preparation — drafts requiring owner review

No store listing was created or submitted. App identifiers remain `com.vivabluesalon.app` for Android/iOS, display name Viva Blue Salon, version 0.3.0. Confirm salon legal ownership and availability of these identifiers in the salon-owned developer accounts before signing.

Suggested English description:

> Explore Viva Blue Salon services and hairstyle inspiration. Save your favorite looks, request an appointment with a qualified stylist, and follow your appointment updates in My Viva. Browse salon events and products, manage your profile, and choose English or Spanish. The salon reviews and confirms appointment requests.

Suggested Spanish description:

> Explora los servicios de Viva Blue Salon y encuentra inspiración para tu estilo. Guarda tus estilos favoritos, solicita una cita con un estilista calificado y consulta las actualizaciones en Mi Viva. Descubre eventos y productos del salón, administra tu perfil y elige inglés o español. El salón revisa y confirma las solicitudes de cita.

These drafts intentionally make no promise of instant confirmation, ecommerce, online payment, OS push, membership benefits or automatic account erasure. Review every statement against the accepted release build.

Owner/provider work before distribution:

- Establish salon-owned Apple Developer/App Store Connect, Google Play Console and Expo/EAS accounts with appropriate access, agreements, recovery and signing-key custody. Confirm developer identity/business verification, testing-track requirements and applicable fees in each provider's current console.
- Approve the store-quality icon, splash treatment and original photo rights. The recovered original logo is 500×500; development resizing is not a substitute for a high-resolution approved store asset. Capture actual screenshots on both platforms in both languages; never substitute the HTML prototype.
- Supply published HTTPS privacy, support and account-deletion request webpages, support contact details, response ownership, terms/cancellation/refund policies and age/minor/guardian decisions. Google requires an external account-deletion link in addition to the in-app path. Confirm Apple's deletion requirements against the actual operator/provider process.
- Configure production OIDC, email verification/recovery, private media/storage and approved communication providers; verify real service prices, qualifications and schedules in staging. Supply store-review access through the providers' secure review fields without committing credentials.
- Complete App Store privacy labels and Google Data safety from the final compiled application's behavior, SDK inventory and processor contracts. Verify privacy manifests, required-reason API declarations and third-party SDK signatures in the built iOS archive. Do not simply copy a template declaration.
- Resolve or formally assess each current dependency finding, complete device/accessibility evidence and central monitoring/backup drills, then record the six release approvals. The code currently blocks production configuration while these approvals are false.

Data inventory to verify with the owner (not a submitted legal declaration):

| Data | Current purpose and handling | Review needed |
|---|---|---|
| OIDC identity, name, email, language | Sign-in and profile; API stores verified claims/role, secure native session storage | Provider terms, recovery/revocation, retention |
| Appointments, notes, consent, stylist choices | Scheduling, salon service and communications | Access by role, retention, minor/health-related notes policy |
| Favorites and event registrations | Customer experience and attendance | Retention and export/deletion handling |
| Customer photos and publication consent | Optional consultation/moderation; private storage until approval | Storage rights, scanning, public copies, withdrawals |
| Payment/refund ledger | Records of salon-handled money; no PAN/CVC or active online card charging | Accounting retention, processor references, lawful holds |
| Email preference and delivery metadata | Opted-in operational notifications | Provider processing, bounce/complaint handling, opt-out |
| API/audit/operational logs | Security and reliability | Access, redaction, monitoring and retention |

No advertising or analytics product was added. Assess every transitive SDK and final release binary before asserting “no tracking” or “no data shared” on a store form. Development inspector features are not a production privacy assessment. Standard HTTPS/platform encryption is used; the iOS non-exempt-encryption flag is configured false, subject to final binary/export-compliance review.

## Official requirements checked December 5, 2026

- [Apple SDK minimum requirements](https://developer.apple.com/support/upcoming-requirements/requirement-20260428a/) require Xcode 26 or later and the iOS/iPadOS 26 SDK or later for uploads since April 28, 2026. A successful development simulator build alone does not prove a signed store archive satisfies that requirement.
- [Google Play target API policy](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en) requires Android 16 / API 36 or higher for new phone apps and updates since August 31, 2026. The generated project targets API 36; final release-binary verification and other Play requirements remain pending.
- [Google account-deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en) require both an in-app deletion path and a functional external deletion-request web resource for apps that support account creation. The app provides an in-app review request, but the external page and completed operator/provider deletion process still need implementation/approval before launch.

These are dated checks of public provider documentation, not a statement that every store requirement has been met. Recheck at submission time.
