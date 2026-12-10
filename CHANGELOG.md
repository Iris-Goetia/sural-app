# Sural changelog

## 1.2.0 — December 10, 2026

- Added an explainable spaced-repetition scheduler with Again / Hard / Good / Easy reviews.
- Added edit-material workflow; changing source text clears stale generated cards and quizzes.
- Added validated JSON backup export / import with ID remapping and size limits.
- Added optional Supabase email auth and manual AES-256-GCM encrypted cloud snapshot backup / restore.
- Added an account-deletion Edge Function and user-scoped Row Level Security policy.
- Added optional daily iOS / Android local reminders with permission-aware enable / disable, time editing, and notification-tap navigation to cards.
- Improved focus timer background catch-up and separated focus-session metrics from quiz attempts.
- Hardened the AI API with production auth checks, allowlisted CORS origins, request limits, rate limiting, request timeouts and safer error logging.
- Added setup notes, a privacy draft, app-store listing draft and release gates.

## Release status

This is a source-code MVP, not a signed store binary. The web build and native packaging still require dependency installation, platform toolchains, live service configuration, and physical-device QA. See `RELEASE_CHECKLIST.md` before distributing.
