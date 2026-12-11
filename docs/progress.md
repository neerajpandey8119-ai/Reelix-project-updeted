# Progress log

## 2026-12-11 — Phase 0 · Step 0 complete

### Delivered

- npm-workspaces monorepo: `apps/mobile`, `packages/shared`, `apps/web` (placeholder)
- Shared design tokens and domain types from the spec/UI deck
  (`#6A45FF`, `#FF8A3D`, Space Grotesk + Inter, dark editor palette)
- Navigation shell: Splash → Onboarding (3 slides) → Login / Sign up → Home
- Mock auth: email or +91 mobile + password, persisted session, guest mode
- Debounced autosave skeleton (1.2 s), save-status indicator, draft persistence,
  background flush via `AppState`, seeded drafts for the demo
- Step 0 placeholder Home: session/guest state, draft autosave sandbox,
  next-step card
- ADR 0001: React Native (Expo prebuild) + Android-first; native Media3 /
  AVFoundation exporters planned

### Verification

| Check | Result |
| ----- | ------ |
| `npm run typecheck` (both workspaces) | pass |
| `npx expo-doctor` | 20/20 checks pass |
| `npx expo export --platform android` | pass, 3.8 MB Hermes bundle |
| `npx expo install --check` | dependencies up to date |
| Duplicate native modules | none (React 19.3.0 / worklets 0.13.0 pinned) |

### Manual smoke test (Expo Go)

1. `npm run mobile`, scan the QR code.
2. Splash auto-advances to onboarding; swipe all three slides → Get started.
3. Log in with any valid email (or 10-digit Indian mobile) and any 6+ char
   password, or choose **Continue as guest**.
4. On Home, tap a draft a few times: the status line shows *Saving…* then
   *Saved just now*; duration and timestamp update.
5. Kill and reopen the app: you return to Home and the edits are still there.
6. Sign out → returns to Login. Reopen the app → Login (onboarding is not
   repeated).

### Notes / follow-ups

- AsyncStorage backs the autosave adapter today; swap to MMKV when the project
  moves to a dev client in Step 2 (MMKV is not in Expo Go).
- Real Home design and media import are Step 1; the current Home is a
  deliberate placeholder that proves the shell works end to end.
- Brand, pricing and Android-first/iOS timing remain client decisions; all
  placeholders per the spec.

### Next

Step 1 — Home (real layout, drafts, quick tools) + media picker (All / Videos /
Photos, ordered multi-select, total duration, SD card and USB browse).
