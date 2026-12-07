# Visual QA report — December 7, 2026

The current application produces a coherent blue/lilac customer interface and an operational administration interface. This review contains **78 authentic screenshots** of running components: 47 React Native component renders through Expo Web, 3 local identity-provider page captures, and 28 Next.js dashboard captures. **Zero screenshots are from a native device or emulator.**

Source reviewed: [`41c0b1058e11611bf972c90a092b9b3d974013d4`](https://github.com/pump24-7/vivablue-salon/commit/41c0b1058e11611bf972c90a092b9b3d974013d4), branch `codex/stage-1-2-development`. The original 25 files under `apps/mobile/app` and `apps/mobile/src` match their pre-capture hashes, including the copies rendered by Expo Web. The tracked repository diff was empty before adding this documentation. No application repairs or design changes were made.

[Open the gallery](README.md) · [Per-image evidence](capture-manifest.json) · [Capture environment](CAPTURE_DETAILS.md)

## What the session actually verified

| Observation | Evidence and boundary |
| --- | --- |
| Customer sign-in | The existing `SessionProvider` opened local Keycloak, completed PKCE/code exchange and loaded the synthetic customer through the real API. Temporary browser auth completion and session-storage adapters were required. Native authentication and SecureStore were not tested. |
| Language switching | The existing language control changed the persisted profile from Spanish to English and back; screens rendered both languages. The original Spanish preference was restored. Browser PATCH requests required a temporary local CORS proxy. |
| Booking | The customer selected the existing test service, consultation acknowledgement, $5/15-minute modifier, qualified stylist, real available slot and policies. The server quote was $30 for 60 service minutes. The UI submitted a request and rendered its persisted Requested status. All values are test fixtures, not salon-approved offers. |
| Salon confirmation | The existing Next.js manager control confirmed that request. Customer refresh displayed Confirmed. This is development integration evidence, not native acceptance. |
| Cancellation | The cancellation action is visible. The browser renderer cannot display its native confirmation alert. The real local API created the cancellation request; the unchanged screen then displayed Cancellation requested. The native button/dialog sequence is unverified. |
| Saved look | The existing Save action persisted a favorite, and the Favorites screen displayed it. The only published image fixture is the exact bundled salon logo, explicitly labeled as a visual test. |
| Free event | The existing Register button registered the synthetic customer for the synthetic free event. The customer screen showed Already registered, and the admin registration list showed the development account. |
| In-app updates | Requested, confirmed and cancellation-requested changes produced real notification records displayed in English and Spanish. No real email or OS push was sent. |
| Receipt display | A clearly documented, local synthetic cash ledger record rendered in customer receipts and admin reconciliation. No money was received, charged, transferred or refunded. Recording a receipt is not a payment transaction with a financial provider. |
| Privacy | Existing email, export, photo-consent and deletion-review controls rendered. A synthetic deletion-review request was created through the real API because its native confirmation alert is unavailable on web. No account deletion or photo withdrawal was performed. |
| Browser connection recovery | Playwright disabled networking, the existing refresh displayed `Failed to fetch` while retaining the last appointment list, then a real refresh succeeded after networking was restored. This does not test native offline recovery. |
| Administration | All requested dashboard areas rendered after real development SSO. A separate synthetic administrator exposed role-management controls; existing staff roles were not changed. Edit forms were loaded, not saved. |

Registration forms were viewed but no registration submission/email-verification journey was tested. This session did not retest two-customer isolation, native token revocation, push delivery, accessibility services, signed builds or production approval gates.

## Requested screen coverage

“Captured” below means a running browser component/page capture, subject to the limitation above. Multiple captures can show one scrolling route.

| Requested customer screen | Result | Example / current source |
| --- | --- | --- |
| 1. Launch / splash | **Unavailable natively.** No substitute image created. | Native assets/configuration exist in `apps/mobile/app.json`, `app.config.js`; native runtime unavailable. |
| 2. Home | Captured, top/services/lower, before and after fixture publication. | [Home](mobile/02-home.png); `apps/mobile/app/index.tsx` |
| 3. Sign-in | Captured app sign-in card and actual local provider page. | [App](mobile/03-sign-in.png), [Keycloak](mobile/03-identity-sign-in.png); `src/session.tsx`, `src/widgets.tsx` |
| 4. Registration | Captured actual provider form, top/lower; submission untested. | [Registration](mobile/04-registration.png), [lower](mobile/04-registration-lower.png); `scripts/dev/setup.mjs` realm configuration |
| 5. Language selection | Existing toggle captured; no standalone language-selection route. | [English profile](mobile/15-profile.png), [Spanish profile](spanish/04-profile-language-es.png); `src/widgets.tsx`, `src/language.tsx` |
| 6. Services | Captured upper/lower catalog. | [Catalog](mobile/05-services.png); `app/services.tsx` |
| 7. Service details | Captured existing combined booking screen. | [Details](mobile/06-service-details.png); `app/service.tsx` |
| 8. Modifiers / consultation | Captured controls and selected state. | [Options](mobile/06-modifiers-consultation.png); `app/service.tsx` |
| 9. Stylist selection | Captured inline qualified stylist and biography. Separate stylist-profile route absent. | [Stylist](mobile/07-stylist-selection.png); `app/service.tsx` |
| 10. Appointment calendar | Captured implemented horizontal 21-day date strip; no month grid. | [Dates](mobile/08-calendar.png); `app/service.tsx` |
| 11. Appointment times | Captured server-generated availability. | [Times](mobile/08-available-times.png); `app/service.tsx` |
| 12. Review / pricing | Captured authoritative quote and policy acknowledgement. | [Review](mobile/09-booking-review.png); `app/service.tsx` |
| 13. Request confirmation | Captured persisted Requested state. Native success alert unavailable; no separate confirmation page. | [Requested](mobile/10-booking-confirmation.png); `app/service.tsx`, `app/bookings.tsx` |
| 14. My Appointments | Captured Requested, Confirmed, cancellation-requested and historical states. | [Confirmed](mobile/12-appointments.png); `app/bookings.tsx` |
| 15. Details / cancellation | Inline details and button captured; native cancellation dialog unverified. | [Details](mobile/12-appointment-details.png), [request state](mobile/12-cancellation-requested.png) |
| 16. My Viva | Captured top/lower and Spanish. | [My Viva](mobile/11-my-viva.png); `app/my-viva.tsx` |
| 17. Lookbook | Captured original empty state and explicitly labeled logo fixture. | [Empty](mobile/13-lookbook-empty.png), [fixture](mobile/13-lookbook.png); `app/lookbook.tsx` |
| 18. Individual hairstyle details | **Missing as a separate feature/route.** Existing cards shown; no invented page. | `app/lookbook.tsx`, `src/gallery.ts` |
| 19. Saved looks | Captured persisted favorite. | [Favorites](mobile/14-favorites.png); `app/favorites.tsx` |
| 20. Profile | Captured English/Spanish. | [Profile](mobile/15-profile.png); `app/profile.tsx` |
| 21. Events | Captured empty, available and registered states. | [Event](mobile/16-events.png), [registered](mobile/16-event-registered.png); `app/events.tsx` |
| 22. Products | Captured empty and synthetic product; no mobile checkout. | [Product](mobile/17-products.png); `app/shop.tsx` |
| 23. Notifications | Captured actual in-app records; no OS push screen. | [Updates](mobile/18-notifications.png); `app/notifications.tsx` |
| 24. Receipts | Captured synthetic ledger receipt, English/Spanish. | [Receipt](mobile/20-receipts.png); `app/receipts.tsx` |
| 25. Privacy / account settings | Captured top/lower, email and photo controls, deletion-review state. Native export/share and confirmation dialogs unavailable. | [Privacy](mobile/19-privacy.png), [account controls](mobile/19-account-settings.png); `app/privacy.tsx` |

Mobile paths abbreviated as `app/` or `src/` are relative to `apps/mobile/`.

All 14 requested administration categories have captures:

| Category | Evidence | Source |
| --- | --- | --- |
| Sign-in | [SSO landing](admin/00-sign-in.png) | `apps/admin/app/page.tsx` |
| Main dashboard | [Overview](admin/01-dashboard.png) | `apps/admin/app/page.tsx` |
| Appointments | [Queue](admin/02-appointments.png), [inline details](admin/02-appointment-details.png) | `apps/admin/app/page.tsx` |
| Stylist management | [Qualifications](admin/03-stylist-qualifications.png) | `apps/admin/src/management-panels.tsx` |
| Scheduling | [Weekly shifts](admin/04-scheduling.png), [time off](admin/04-time-off.png) | `apps/admin/src/management-panels.tsx` |
| Services | [Service editor](admin/05-service-editor.png), [modifier editor](admin/05-modifier-editor.png) | `apps/admin/src/management-panels.tsx` |
| Products | [Inventory](admin/06-inventory.png), [product editor](admin/06-product-editor.png) | `apps/admin/src/management-panels.tsx` |
| Events | [Event editor](admin/07-event-editor.png), [registrations](admin/07-event-registrations.png) | `apps/admin/src/management-panels.tsx` |
| Lookbook / approval | [Publication review](admin/08-image-approval.png), [disabled private queue](admin/08-private-image-queue.png) | `apps/admin/src/management-panels.tsx` |
| Payments / receipts | [Finance](admin/10-finance.png), [receipt/refund controls](admin/10-receipts-refunds.png) | `apps/admin/src/operations-panels.tsx` |
| Privacy requests | [Review request](admin/09-privacy-requests.png) | `apps/admin/src/operations-panels.tsx` |
| Access controls | [Admin-only controls](admin/13-access-controls.png) | `apps/admin/src/management-panels.tsx` |
| Audit log | [Audit](admin/12-audit.png) | `apps/admin/src/management-panels.tsx` |
| Operational monitoring | [Operations](admin/09-operations.png) | `apps/admin/src/operations-panels.tsx` |

Operating policies and closure controls are additional existing screens, captured in [calendar/settings](admin/11-policies-calendar.png) and [bilingual policy fields](admin/11-policy-approval.png). Admin language is English; bilingual content fields do not constitute a Spanish admin interface.

## Findings and evidence

| ID / priority | Finding | Classification, evidence and practical implication |
| --- | --- | --- |
| V01 / medium | Admin “Upcoming studio appointments” includes a cancelled visit. | **Confirmed display/query mismatch.** [Overview](admin/01-dashboard.png); `apps/api/src/management.ts:81–95` selects appointments after yesterday without excluding terminal statuses; `apps/admin/app/page.tsx:68` labels them Upcoming. Align the query or label with the intended queue. No change made. |
| V02 / medium | Spanish product screen contains English product name, description and ingredient/sensitivity text. | **Confirmed localization gap.** [Spanish product](spanish/08-products-es.png); `apps/mobile/app/shop.tsx` renders single-language product fields; `apps/admin/src/management-panels.tsx` has no bilingual product fields. Translated labels alone do not translate catalog content. Stylist biography is also a single field; the synthetic English biography is not proof that real copy will be bilingual. |
| V03 / low | Home lookbook CTA arrow and admin sign-out glyph render as missing-glyph boxes. | **Confirmed in Chromium only.** [Home](mobile/02-home.png), [dashboard](admin/01-dashboard.png); `apps/mobile/app/index.tsx`, `apps/admin/app/page.tsx`. Native font support remains untested; validate on both platforms before choosing a stable icon representation. |
| V04 / medium | Some customer interaction targets are small. | **Measured browser concern.** Home language switch is approximately 54 × 16 CSS px; lookbook favorite control is approximately 146 × 27 CSS px, below a 44px touch-target review threshold. `app/index.tsx`, `app/lookbook.tsx`. Shared `LanguageToggle` elsewhere has a 48px minimum. This is not a complete WCAG or native accessibility audit. |
| V05 / medium | Dense admin forms hide parts of long values in narrow single-line fields. | **Observed layout/usability concern.** [Stylist](admin/03-stylist-qualifications.png), [service](admin/05-service-editor.png), [policies](admin/11-policy-approval.png). Biography, UUIDs, policy text and ISO timestamps require horizontal field navigation at 1440px. No data truncation was established. Consider appropriate field types and grouping with owner review. |
| V06 / medium | Approved hairstyle/product imagery is not available in this local dataset. | **Confirmed data/readiness limitation.** Five existing private lookbook image references did not load in the admin browser; [image approval](admin/08-image-approval.png) retains their real broken-image rendering. They were not published. Customer home/service/product flower placeholders and empty states are actual components with demo gallery disabled. The added logo fixture proves card/favorite rendering, not hairstyle-photo quality or release rights. Private storage is disabled. |
| V07 / low | Compact logo artwork and tagline are very small; titles repeat between navigation and screen headings. | **Observed design concern, not a functional defect.** `src/BrandLogo.tsx`, `src/theme.ts`, `app/_layout.tsx`, `src/widgets.tsx`. The actual bundled logo loads successfully. Review optical size and vertical spacing without changing approved branding by assumption. |
| V08 / medium | Authentication branding differs from the salon app. | **Confirmed local-provider presentation.** [Provider sign-in](mobile/03-identity-sign-in.png) and [registration](mobile/04-registration.png) use the actual Keycloak test-realm theme. Production identity branding is not configured/verified. The admin landing includes engineering-oriented configuration copy. Owner/provider approval is needed before final customer-facing copy/theme work. |
| V09 / low | Booking is a long scrolling form; the date strip hides most of its 21 days horizontally. | **Observed usability concern.** [Calendar](mobile/08-calendar.png), [times](mobile/08-available-times.png), [review](mobile/09-booking-review.png); `app/service.tsx`. Current controls work in this browser session. Test date discoverability and returning to the review controls on real phones before changing layout. |
| V10 / low | Image crops depend on the container, and the fixture is cropped differently in lookbook and favorites. | **Observed fixture behavior.** `resizeMode="cover"` in `app/lookbook.tsx` crops the logo tagline in the narrow card. This does not establish that approved portraits would crop badly. Review representative authorized imagery and focal points before owner approval. |
| V11 / low | Offline refresh exposes the raw English message “Failed to fetch” below retained records. | **Confirmed browser behavior.** [Offline](mobile/12-offline-error.png), [restored](mobile/12-network-restored.png); `src/language.tsx`, `app/bookings.tsx`. Recovery succeeded. More helpful connection wording is a recommendation; native error wording may differ. |
| V12 / test limitation | API browser CORS defaults omit PATCH/DELETE methods. | **Confirmed temporary-web incompatibility, not evidence of a native failure.** `apps/api/src/app.ts:34` registers default methods; actual preflight returned `GET,HEAD,POST`. An external loopback proxy changed CORS headers for this review only. API bodies and repository code stayed unchanged. Do not represent this renderer as a supported web release. |

### Navigation, layout and accessibility boundaries

The existing Home → Services → Service → Appointments path, lookbook → saved looks link and admin tabs were exercised. My Viva navigation controls are visible. Some captures used direct route entry to avoid repeating login/navigation; absence of a back arrow in those images reflects a fresh browser route, not proof of a missing native back action. No universal navigation pass is claimed.

No page-wide horizontal overflow was measured in seven sampled 390px browser views (Home, Appointments, Spanish Products, Appointments, Notifications, Receipts and Lookbook). Deliberate horizontal date strips and image rows are excluded from that statement. Long synthetic names wrapped in customer cards. Most primary buttons are clearly visible and comfortably sized; icon-only/role-less home shortcuts, small helper copy, focus order, dynamic text, contrast in all states, VoiceOver and TalkBack still need targeted review. Desktop admin captures do not verify Chromebook-specific scaling or a mobile-admin layout.

The blue/lilac palette, bundled logo, serif display headings and blue primary buttons remain intact. No active Rewards, Club or Membership navigation/promotion appears in these captures. No obsolete prototype was used. These observations do not replace the earlier source audit.

## Functional screens versus placeholders

The app layouts, service quote, availability, appointment statuses, favorite, free-event registration, receipt rendering and admin data are backed by current components and the real isolated API/database. They are not static mockup screens.

The initial empty lookbook/events/products views and flower artwork are current intentional states. Nine original service entries still show consultation/non-bookable behavior; only the explicitly named development service supplies the synthetic bookable example. The logo image is a test fixture. Paid event registration, product checkout, customer photo upload/storage, standalone hairstyle details and OS push are not demonstrated as functioning features.

## Recommendations for owner review

1. Review this gallery and approve priorities, preserving the current blue/lilac direction. Address the misleading admin Upcoming label/query and product-language data model first.
2. Approve actual bilingual service/product/policy copy, stylist biographies, service qualifications and publication-authorized photographs. Do not promote the synthetic pricing, dates, receipts or imagery as business data.
3. Review compact logo legibility, touch targets, form density, date-strip discoverability and identity-provider branding. These are proposals, not changes made in this task.
4. Resume Android and iPhone acceptance when installation/signing access is available. Validate native splash, authentication return, SecureStore, alerts, cancellation, export/share, text scaling, screen readers, offline recovery and account isolation with signed development builds.

All six production approval gates remain unchanged. A gallery of successful renders does not establish production readiness or complete owner acceptance.
