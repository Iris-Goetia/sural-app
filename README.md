# Sural — Ухаалаг суралцахуй

**Sural** is a Mongolian-first study companion for iOS, Android and web. It turns a student's own lecture material into an organized revision workflow: notes → flashcards → spaced review → quizzes → focus sessions.

## Product scope — v1.2

### Available in the app
- Mongolian-first responsive interface with a mobile bottom navigation.
- Add, edit and delete lecture materials; import text from PDF, TXT and Markdown files.
- Generate a summary, 6–10 flashcards and a short multiple-choice quiz with the optional OpenAI server.
- Offline/local heuristic fallback when the AI server is unavailable. It is not represented as equivalent to an AI model.
- Four-button spaced-repetition review: Again (10 minutes), Hard, Good and Easy. The transparent interval scheduler is intentionally simple and is not marketed as FSRS.
- Quiz results, focus-session totals, streak tracking and daily study goals.
- Pomodoro timer based on an absolute deadline, so it catches up after the mobile app is backgrounded.
- Opt-in daily native reminder for iOS / Android using local notifications. Permission is requested only when the user turns it on; schedules are stored on the device.
- JSON backup export and restore.
- Optional Supabase email authentication and manually triggered, client-side encrypted cloud backup.
- Account deletion through a Supabase Edge Function.
- PWA shell and Capacitor configuration for Android/iOS.

### Data and privacy model
- Local study content stays in the browser / app's local storage by default.
- The AI generation checkbox or explicit AI action sends the selected material text to the Sural API server. If configured, the server forwards it to the configured AI provider. The server calls the Responses API with `store: false`.
- Optional cloud backup is **manual**. Before upload, the app encrypts the complete study snapshot in the client using PBKDF2-SHA-256 (310,000 iterations) and AES-256-GCM. Supabase receives the ciphertext and account metadata, not the plaintext study material.
- The backup passphrase is never sent to Supabase and is not stored by Sural. Losing it means the encrypted cloud backup cannot be restored.
- Account deletion removes the Supabase Auth user and its `user_backups` row (foreign-key cascade), then clears Sural data on the device performing deletion. Local copies already stored on other devices are not remotely erased; the user must clear them there too.
- No analytics or advertising SDK is included.

## Requirements

- Node.js 24 or later (required by the current Capacitor toolchain).
- npm.
- Android Studio 2026.1.4+ + Android SDK for Android builds.
- macOS + Xcode 27.0+ for local iOS builds. A Mac build environment is still required to sign and submit an iOS app.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Open the Vite address shown in the terminal (normally `http://localhost:5173`). The app works without Supabase or an OpenAI key using local data and local fallback generation. Native daily reminders require an iOS / Android build; they are not available in the browser preview.

## Enable AI generation

1. Keep `OPENAI_API_KEY` in the server-side `.env` only.
2. Set `OPENAI_MODEL` if you want to use a different supported model. For production, configure `SUPABASE_URL` and `SUPABASE_ANON_KEY` too; production AI requests require a valid Supabase access token.
3. If the native app calls a separate API host, set `VITE_API_BASE_URL` to that HTTPS origin at build time and add the iOS / Android app origins plus your web origin to the server `CORS_ORIGINS`.
4. In a second terminal run:

```bash
npm run server
```

The Vite development proxy forwards `/api/*` to the local server. Never put the OpenAI key in a `VITE_` variable, `src/`, or a mobile build.

### Production AI security

When `NODE_ENV=production`, AI generation is disabled unless Supabase token verification is configured on the server. When Supabase is configured, each AI request must carry a valid Supabase access token. The included in-memory rate limiter is suitable only for a single-instance MVP; replace it with a shared limiter and add usage quotas / cost controls before a public launch.

## Native daily reminder

The Settings screen can schedule one opt-in daily notification through `@capacitor/local-notifications`. The plugin is aligned with Capacitor 9. The app asks for permission only after the user enables the reminder. Android 13+ requires notification permission; Android 12+ may deliver non-exact scheduled alarms with OS-dependent timing because this MVP intentionally does not request the special exact-alarm access. Test timing and permissions on physical devices before launch. The browser preview does not run native notifications.

## Optional encrypted cloud backup and accounts

See [`SUPABASE_SETUP_MN.md`](./SUPABASE_SETUP_MN.md). In brief:

1. Create a Supabase project and run [`supabase/schema.sql`](./supabase/schema.sql) in its SQL editor.
2. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for the app, and `SUPABASE_URL` / `SUPABASE_ANON_KEY` for the API server.
3. Deploy `supabase/functions/delete-account` so in-app account deletion works.
4. In Sural Settings, create an account. Sign in on each device, then manually upload or restore an encrypted backup using the same 12+ character backup passphrase.

The Supabase anon/publishable key is intended for frontend use and is protected by Row Level Security. **Never expose the Supabase service-role key**; it is used only in the managed Edge Function environment for account deletion.

## Quality checks

```bash
npm test
npm run build
```

Twelve unit tests cover backup encryption/decryption, due-card / review-interval scheduling, and reminder-time validation. The test suite does not replace device-level QA or security review.

## Native packaging

```bash
npm run build
npx cap add android
npx cap add ios
npx cap sync
```

Then open the corresponding project:

```bash
npx cap open android
npx cap open ios
```

Android: configure the final application ID, signing key, app icons, adaptive icon, target SDK, privacy disclosures and release track in Android Studio / Play Console; output a signed `.aab`.

iOS: on macOS, configure the bundle ID, signing team, icons, launch screen, deployment target and privacy declarations in Xcode; run on a physical iPhone and create an Archive for TestFlight / App Store Connect.

The repository contains a Capacitor wrapper configuration and local-notification integration, **not** signed `.aab` / `.ipa` binaries. Store accounts, signing certificates, final legal/support details and physical-device testing are required before submission.

## Project layout

```text
sural-app/
├── src/main.js                 # UI and app workflows
├── src/scheduler.js            # spaced-repetition rules
├── src/cloud.js                # Supabase authentication client
├── src/backup-crypto.js        # client-side encrypted backup
├── src/reminders.js            # native daily reminder scheduling
├── src/reminder-time.js        # validated 24-hour reminder time
├── server/index.mjs            # AI API proxy and auth/rate-limit checks
├── supabase/schema.sql         # encrypted backup table + RLS policies
├── supabase/functions/         # account deletion Edge Function
├── tests/scheduler.test.js     # scheduler unit tests
├── tests/backup-crypto.test.js # encryption unit tests
├── tests/reminders.test.js     # reminder-time validation tests
├── public/                     # PWA assets and service worker
└── resources/                  # Capacitor icon and splash sources
```

## More setup notes

- Mongolian quick-start: [`START_HERE_MN.md`](./START_HERE_MN.md)
- Supabase configuration: [`SUPABASE_SETUP_MN.md`](./SUPABASE_SETUP_MN.md)
- Release gate: [`RELEASE_CHECKLIST.md`](./RELEASE_CHECKLIST.md)
