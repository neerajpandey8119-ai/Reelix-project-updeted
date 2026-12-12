# Reelix

Video editor for Android and iOS, with a companion website and admin panel.
Built from the Reelix product & technical specification (Dec 2026) and the
14-screen demo UI.

**Current status: Phase 0 · Step 3 complete (drag reorder, timeline zoom, transitions).**

## Repo layout

```
apps/
  mobile/            React Native (Expo) app — the product
  web/               Next.js marketing site + account area + admin (Phase 1)
packages/
  shared/            Theme tokens, timeline schema and shared types
docs/
  adr/               Architecture decision records
```

`packages/shared` is the single source of truth for design tokens and the
timeline document. The RN timeline UI, the preview player and the native
exporter will all read the same timeline JSON.

## Run the app

Requirements: Node 20+, npm 10+, Expo Go on an Android/iOS device (or an emulator).

```bash
npm install
npm run mobile          # start Expo, scan the QR code with Expo Go
npm run android         # start and open on an Android emulator/device
npm run typecheck       # type-check all workspaces
```

> Disk note for this machine: C: is full, so npm's cache and temp directories
> must point at D:. Example before running npm commands:
> `$env:npm_config_cache='D:\_tmp\npm-cache'; $env:TMP='D:\_tmp'; $env:TEMP='D:\_tmp'`

## What Step 3 contains

- **Drag to reorder:** long-press a clip for 240 ms, then drag it along the
  video track. The clip lifts under the finger, a violet insertion marker shows
  the landing slot, and the new order is committed on release (with haptics,
  undo/redo and autosave). The timeline pauses playback and disables scrolling
  while dragging.
- **Timeline zoom:** pinch with two fingers (anchored at the focal point) or use
  the −/×/+ controls in the timeline header; tap the × label to fit the whole
  edit. Zoom runs from 24–190 px/s (0.4×–3.3× the default 58 px/s) and the ruler
  switches between 0.5 s and 2 min ticks as you zoom.
- **Clip transitions:** `none | fade | flash | slide | zoom`, set from the new
  **Transition** tool or sheet. Each is a 450 ms entrance at the start of the
  clip, previewed live on the stage (black/white overlay, slide-in and scale-in
  approximations) and flagged with a badge on the clip.
- Shared helpers behind all of it: `ClipTransition` (optional `transition` on a
  version-1 clip), `setClipTransition`, `clipInsertIndex`, `moveClipTo`,
  `clipTransitionProgress` and `TRANSITION_DURATION_MS`.
- `GestureHandlerRootView` now wraps the app, and the pinch/drag gestures use
  RNGH v3's `usePanGesture`/`usePinchGesture` with `runOnJS: true` (no Reanimated
  worklets required).
- Dependency alignment for SDK 58: Expo 58.1.3, expo-file-system 58.0.18 and
  TypeScript 6.0.3; the deprecated `baseUrl` was dropped from the mobile
  tsconfig.

Not in Step 3 (by design): edge auto-scroll while dragging, dragging text/music
blocks, and baking transitions into an export — the native exporter lands in
Step 4. Transition previews are approximations of the final render.

## What Step 2 contains

- Shared timeline engine (`packages/shared/src/timeline.ts`): speed-aware clip
  lengths, gapless reflow, trim, split, duplicate, move, delete, text/audio
  guards, duration calculation and one `normalizeTimeline` used by every writer
- Editor route reached by tapping a draft or straight after media import:
  - 9:16 / 16:9 / 1:1 / 4:5 preview stage with video/still frames, filter tint,
    fit/fill crop, live text overlays and play/pause seek controls
  - Single `expo-video` player driven by a wall-clock playhead, so video clips,
    stills and speed changes share one timeline clock and switch cleanly
  - Multi-track timeline: filmstrip video track, text overlays, music bed,
    ruler with seek, draggable-free scroll and a white playhead
  - Trim sheet with 0.5 s steppers, move earlier/later and duplicate/delete;
    split at the playhead; clip inspector for quick reorder/delete
  - Text tool with fonts (clean/bold/script/serif), colour, alignment, size,
    position and entrance animation, previewing as you type
  - Music sheet with mood filters, search and a mocked library; the soundtrack
    is stored on the timeline (audio playback is a later native step)
  - Speed (0.25×–2×), filter and crop sheets, plus an AI placeholder sheet
  - Undo/redo history (40 steps) and autosave of every committed document
- Draft store gains `updateDraft` and normalises timelines on rehydrate so
  pre-Step-2 drafts open with valid text/audio arrays and gapless clips

Not in Step 2 (by design): real audio playback, native frame-accurate export
(Step 4), licensed music, AI/cloud, web editor.

## What Step 1 contains

- Real Home: greeting + avatar, gradient New project hero, four quick tools,
  recent drafts with duration/thumbnails, trending templates, bottom nav and a
  live autosave indicator
- Media picker: All / Videos / Photos tabs, newest-first gallery grid, ordered
  multi-select with numbered badges and video durations, selection tray, total
  project length, permission/empty/error states
- Browse files through the system file picker (Android SAF / iOS Files) to reach
  SD cards, USB drives and Downloads; imported files are copied into app storage
- Draft creation from the ordered selection: sequential timeline clips (stills
  default to 3 s), persisted `Draft.media[]`, and a success banner on Home
- Draft store schema v2 with a migration for pre-Step-1 drafts

Not in Step 1 (by design): timeline editing workspace and native playback
(Step 2), native export (Step 4), AI, cloud, web editor.

## What Step 0 contains

- npm-workspaces monorepo with the Expo app and the shared package
- Design tokens taken from the UI deck: dark editor theme, violet `#6A45FF`,
  Pro orange `#FF8A3D`, Space Grotesk + Inter, 390×844 reference frame
- Navigation shell: Splash → Onboarding (3 slides) → Login / Sign up → Home
- Mock authentication (email or mobile + password) with a persisted session
- Guest mode ("Continue as guest")
- Debounced autosave over a storage adapter, with save-status UI, draft
  persistence and flush when the app goes to the background
- TypeScript strict mode across the repo

Not in Step 0 (by design): real Home/media picker (Step 1), timeline model and
native playback (Step 2), native export (Step 4), AI, cloud, web editor.

## Roadmap

| Step | Scope |
| ---- | ----- |
| 0 ✅ | Monorepo, tokens, nav shell, mock auth, guest mode, autosave skeleton |
| 1 ✅ | Home (drafts, quick tools) + media picker with SD/USB browse |
| 2 ✅ | Timeline document + preview editor: playback, trim/split/reorder, text, music, speed, filters, crop, undo/redo |
| 3 ✅ | Editor polish: drag-to-reorder, pinch/zoom timeline, richer transitions |
| 4 | Native 1080p export + progress + save to gallery (benchmark on 3 GB device) |
| 5 | Licensed music playback, export settings/done, profile & settings UI |
| 6 | Polish, low-end test pass, test APK for client review |
| Phase 1 | Firebase auth, RevenueCat, 4K, Next.js site + admin, NestJS backend |
| Phase 2 | AI tools, templates, cloud sync, lite web editor |

## Notes

- Authentication is mocked until Phase 1 (Firebase: email, Google, +91 OTP).
- **Autosave storage:** debounced Zustand storage over AsyncStorage today. The
  adapter interface is MMKV-ready; swap it when we move to a dev client with
  native modules (Step 2), since MMKV is not available in Expo Go.
- No app name, logo colour or pricing is final — all placeholders per the spec.
