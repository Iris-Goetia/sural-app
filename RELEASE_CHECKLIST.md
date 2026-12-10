# Sural release checklist

## Product readiness
- [ ] Confirm the product name and clear trademark / domain checks.
- [ ] User can add, edit, and delete learning materials safely.
- [ ] Verify PDF imports on iOS and Android with scanned, multi-column, and text-based PDFs.
- [ ] Verify Mongolian Cyrillic rendering, line breaks, long content, and screen readers.
- [ ] Verify local data persistence after app restart and OS updates.
- [ ] Verify AI output against source text; test unsupported, empty, and very long inputs.
- [ ] Make local fallback clearly distinguishable from AI-generated content.
- [ ] Add optional content-sharing integration only with clear consent and working settings.
- [x] Add JSON export / restore controls.
- [x] Add in-app account deletion flow for configured Supabase accounts (deploy and test Edge Function).
- [ ] Validate backup encryption / recovery across devices and browsers.
- [x] Integrate Capacitor Local Notifications; physical-device validation remains a release gate.

## Security and privacy
- [ ] Use HTTPS for all production API traffic.
- [ ] Store AI API credentials only in server-side secret storage.
- [ ] Add production rate limiting, abuse prevention, request size limits, and cost ceilings.
- [ ] Do not log uploaded study text or API secrets.
- [ ] Document what is sent to the AI provider, retention, deletion, and support contact.
- [ ] Publish a complete privacy policy and support page.
- [ ] Complete Apple's privacy nutrition labels and Google Play Data safety form accurately.
- [ ] Verify the Supabase SQL / RLS policies and delete-account Edge Function in the production project.
- [ ] Test that the service-role key is only available to the Edge Function.
- [ ] Test account and data deletion end-to-end, including remaining local copies on other devices.

## iOS
- [ ] Set the final bundle identifier and version/build numbers.
- [ ] Generate all iOS icon sizes from the 1024px source.
- [ ] Configure launch screen and safe-area behavior.
- [ ] Test on physical iPhone sizes, offline mode, import, app relaunch, and daily notification delivery.
- [ ] Configure signing and App Store Connect records.
- [ ] Provide review notes and a working demo mode; keep backend active during review.
- [ ] Complete Sign in / account deletion / privacy review requirements for any enabled account flow.
- [ ] Complete TestFlight testing and resolve crashes / review feedback.

## Android
- [ ] Set the final application ID and version code.
- [ ] Generate adaptive launcher icons and splash resources.
- [ ] Test on multiple Android versions and screen sizes.
- [ ] Test Android 13+ notification permission prompt and Android 12+ inexact daily reminder timing.
- [ ] Configure signing key and securely back it up.
- [ ] Produce a signed Android App Bundle (.aab).
- [ ] Complete Play Console content, target audience, Data safety, account-deletion URL / policy requirements, and policy forms.
- [ ] Complete required testing tracks for the specific developer account.

## Launch
- [ ] Prepare store screenshots from the final native app, not mockups.
- [ ] Complete name, subtitle, description, keywords, support URL, and privacy URL.
- [ ] Test production API with expected load and AI cost ceilings.
- [ ] Replace the in-memory rate limiter with a shared production limiter and per-account quota.
- [ ] Set up crash monitoring with data minimization.
- [ ] Prepare a feedback channel and a post-launch release plan.
