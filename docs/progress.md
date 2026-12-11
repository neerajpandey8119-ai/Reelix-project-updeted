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

## 2026-12-11 — Phase 0 · Step 1 complete

### Delivered

- Home rebuilt to the deck: greeting + avatar, gradient **New project** hero,
  four quick tools (AI captions, Remove BG, Trim, Slideshow), recent drafts
  with thumbnails/duration/last-edited, trending-template rail, bottom nav and
  live autosave indicator.
- Media picker (`MediaPicker` modal route):
  - All / Videos / Photos tabs with counts.
  - 3-column gallery grid (newest-first, up to 300 assets) using the SDK 58
    `expo-media-library` `Query` API; thumbnails are generated lazily with a
    3-task concurrency cap and cached in memory.
  - Ordered multi-select with numbered badges, per-tile video durations,
    selection tray (remove/clear), total project length and **Next**.
  - Permission states (checking / denied with settings fallback), pull-to-refresh,
    empty and error states.
  - **Browse files** via `expo-document-picker`, which reaches SD cards, USB
    drives, Downloads and cloud providers through Android SAF / iOS Files.
    Imported videos are probed with `expo-video`, copied into app storage, and
    appended to the selection.
- Draft creation: selected media becomes a sequential video-track `Timeline`
  (stills default to 3 s), a persisted `Draft` with `media[]`, and a success
  banner back on Home.
- `Draft` schema extended with `media`; `reelix.drafts` persist store bumped to
  version 2 with a migration that defaults old drafts to `media: []`.
- Shared additions: `MediaKind`, `MediaSource`, `MediaAsset`,
  `DEFAULT_IMAGE_DURATION_MS`, `formatBytes`.
- iOS/Android permission copy wired through the `expo-media-library` config
  plugin (photo + video only; no audio permission).

### Verification

| Check | Result |
| ----- | ------ |
| `npm run typecheck` (both workspaces) | pass |
| `npx expo-doctor` | 20/20 checks pass |
| `npx expo install --check` | dependencies up to date |
| `npx expo config --type public` | permissions resolved (READ_MEDIA_IMAGES/VIDEO) |
| `npx expo export --platform android` | pass, 4.0 MB Hermes bundle |

### Manual smoke test (device / Expo Go)

1. `npm run mobile`, sign in or continue as guest.
2. Home shows the greeting, gradient hero, quick tools, drafts, templates and
   bottom nav.
3. Tap **New project** → allow photo/video access when prompted.
4. Select clips in a deliberate order: badges show 1, 2, 3…, the tray shows the
   order, count and total length; tapping a tray tile removes it.
5. Use **Browse files** to pick a video from SD card / USB / Downloads: it is
   copied into app storage and appended to the selection.
6. Tap **Next · create project** → Home shows the “Draft created” banner and the
   new draft at the top of Recent drafts.
7. Kill and reopen the app: the draft is still listed. Tap the draft → summary
   alert (editor workspace is Step 2).
8. Delete a draft from its **⋯** menu; the list and autosave state update.

### Notes / follow-ups

- `expo-video-thumbnails` is deprecated in SDK 58 and removed in SDK 59. It is
  isolated in `apps/mobile/src/media/thumbnails.ts` with a TODO to move to
  `expo-video` thumbnails or a custom native module before upgrading.
- Draft media currently stores resolved file/`content://` URIs. Copying gallery
  originals into app storage (or using a media-library “restore by id” pass) is
  a Step 2 concern for drafts that must survive permission changes.
- Quick tools and templates are intentionally UI-only in Phase 0; they alert
  with the planned Step 2 behaviour instead of pretending to work.
- Web editor/admin remain placeholders per the spec; `apps/web` is still the
  Step 0 shell.
