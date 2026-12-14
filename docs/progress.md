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

## 2026-12-11 — Phase 0 · Step 2 complete

### Delivered

- Shared timeline engine in `packages/shared/src/timeline.ts` (exported from the
  package index):
  - speed-aware clip length, gapless `reflowVideoClips`, `timelineDurationMs`
  - trim, split at a time, duplicate, move by offset, remove, set speed/filter/
    crop, text upsert/remove, music set/remove
  - `active*` helpers for the playhead, and one `normalizeTimeline` used by the
    draft store, editor commits and rehydration
  - constants for minimum clip length, default text duration and speed bounds
- Shared schema extended (still timeline version 1, all new fields optional):
  `FilterId`, `CropMode`, `TextFont`, `TextAnimation`, `TextAlign`,
  `TimelineText`, `TimelineAudio`, clip `speed`/`filter`/`crop`, timeline
  `texts`/`audio`.
- Editor screen (`Editor` route) with real preview playback:
  - One `expo-video` player with a wall-clock playhead: plays/pauses, seeks,
    loads the next clip on boundary crossings, handles stills and applies
    playback rate. Drift is only corrected when it becomes visible.
  - Aspect-ratio-aware stage with video/still display, fit/fill crop, filter
    tint approximation, animated text overlays and tap-to-play.
  - Transport bar with time, ±1 s nudge, play/pause and mute.
- Multi-track timeline: ruler with tap-to-seek, scrolling filmstrip video track
  (cached thumbnails), text track and music track, white playhead, auto-follow
  during playback.
- Editing tools:
  - Split at the playhead (guarded to 0.3 s from either edge).
  - Trim sheet with 0.5 s start/end steppers, move earlier/later, duplicate and
    delete; trim/speed reflow the timeline automatically.
  - Text sheet with live preview, four font styles, eight colours, 2/3/5 s
    durations, top/middle/bottom position, alignment, size and entrance
    animation (fade, pop, typewriter).
  - Music sheet with search, moods, Pro flags and a mocked library; selection is
    stored on the timeline as the soundtrack (no audio engine yet).
  - Speed (0.25/0.5/1/1.5/2×), filters (warm/cool/mono/vivid/fade) and crop.
  - Clip inspector for quick move/duplicate/delete; aspect-ratio picker.
  - AI tools placeholder sheet that clearly labels Phase 2 scope.
  - Undo/redo with 40-step history across every committed edit.
- Draft store: `updateDraft` action, duration/aspect recompute, timeline
  normalisation on rehydrate, and every editor commit auto-saved through the
  existing debounced storage.
- Entry points: media import now replaces the picker with the editor; tapping a
  draft on Home opens the editor; the old “Step 2” summary alert is gone.

### Verification

| Check | Result |
| ----- | ------ |
| `npm run typecheck` (both workspaces) | pass |
| `npx expo-doctor` | 20/20 checks pass |
| `npx expo export --platform android` | pass, 4.1 MB Hermes bundle |

### Manual smoke test (device / Expo Go)

1. Home → **New project** → select two videos and a photo → **create project**:
   the editor opens with the clips in pick order and the first frame visible.
2. Press play: video clips play in sequence, the still holds for 3 s, the
   playhead moves and the timeline auto-scrolls. Pause and tap the ruler to seek.
3. Select a clip → **Split** near the playhead → two clips appear; use the
   inspector arrows to reorder and the trash icon to delete. Undo/redo each step
   from the header.
4. **Trim** a clip with the steppers and apply: the clip and total duration
   shrink, and the following clips close the gap.
5. **Speed** a clip to 2×: it halves on the timeline; **Filters** tints the
   preview; **Crop** toggles fit/fill.
6. **Text**: type a title, switch fonts/colours/animations, change position and
   duration — the preview updates live. Add a second title and tap it on the
   text track to edit it.
7. **Music**: search or filter by mood, pick a track; a music block appears on
   the music track. Pro tracks show the mocked upgrade alert.
8. Tap the title/aspect chip → change to 16:9 → the preview frame reshapes.
9. Leave the editor and reopen the draft: all edits are restored; “Auto-saved”
   is shown in the header.

### Notes / follow-ups

- Music is timeline state only in Step 2. Real audio playback/import needs the
  native audio engine planned with export.
- Filter previews are colour-tint approximations; the native exporter will apply
  real LUTs.
- Text positions use the named top/middle/bottom anchors; free drag is a
  follow-up.
- Reordering uses inspector arrows rather than drag; drag/zoom timeline polish
  is Step 3.
- Seeded demo drafts have no media, so they open on the editor's empty state.
- Draft media still points at resolved file/`content://` URIs; durability across
  permission changes remains a follow-up.

## 2026-12-12 — Phase 0 · Step 3 complete

### Delivered

- **Drag-to-reorder** on the video track:
  - Long-press a clip (240 ms) to lift it (scale + shadow + haptic), drag it
    along the track, and drop it into the slot shown by the violet insertion
    marker. Clips reflow gaplessly, and the move is an undoable, autosaved
    commit. Dragging pauses playback and locks timeline scrolling.
  - Shared insertion maths: `clipInsertIndex` (centre of the dragged clip vs the
    other clips' midpoints) and `moveClipTo`; both unit-checked with a throwaway
    Node run.
- **Timeline pinch/zoom**:
  - Two-finger pinch anchored at the focal point, plus −/×/+ controls and a
    tap-to-fit zoom label in a new timeline header row.
  - 24–190 px/s range (0.4×–3.3× the 58 px/s default); the ruler picks tick
    intervals from 0.5 s to 2 min and keeps tick counts bounded on long edits.
  - Zoom scroll is applied after the new content width renders, so the focal
    point stays under the fingers.
- **Richer transitions**:
  - New `ClipTransition` type (`none | fade | flash | slide | zoom`) stored as
    an optional field on a version-1 clip, so old documents remain valid.
  - **Transition** tool + sheet in the editor rail; each clip shows a badge when
    it has an entrance effect.
  - The preview stage approximates the 450 ms entrance: fade from black, white
    flash, 40% slide-in and 1.16→1 scale-in, using `clipTransitionProgress`.
  - `setClipTransition` and `TRANSITION_DURATION_MS` live in the shared engine so
    the Step 4 exporter can reuse the same definition.
- Gesture plumbing: `GestureHandlerRootView` wraps the app; timeline gestures
  use RNGH v3 `usePanGesture`/`usePinchGesture` with `runOnJS: true` and RN
  `Animated` (no Reanimated worklet dependency). Clips are memoised so scrubbing
  and playback do not re-render the whole track.
- Dependency/tooling alignment: Expo 58.1.3, expo-file-system 58.0.18, root
  TypeScript 6.0.3, and the deprecated `baseUrl` removed from the mobile
  tsconfig. Expo Doctor is back to 20/20.

### Verification

| Check | Result |
| ----- | ------ |
| `npm run typecheck` (both workspaces) | pass |
| `npx expo-doctor` | 20/20 checks pass |
| `npx expo export --platform android` | pass, 4.1 MB Hermes bundle (1559 modules) |
| Timeline helper assertions (throwaway Node) | pass |

### Manual smoke test (device / Expo Go)

1. Open a draft with three or more clips and press play once to warm thumbnails.
2. Hold a clip for a moment: it lifts, the insertion marker appears and the
   timeline stops scrolling. Drag across a neighbour and release: the order
   changes, and undo restores it.
3. Drag the same clip back to its original slot: no edit is recorded.
4. Pinch the timeline with two fingers around a clip: the content zooms under
   your fingers. Use −/×/+ next to the “TIMELINE” hint; tap the × label to fit.
5. Select a clip → **Transition** → pick Fade/Flash/Slide/Zoom: the clip gets a
   badge. Seek to the clip start and play: the entrance effect previews on the
   stage. Set it back to None.
6. Zoom fully out, reorder a clip, then zoom back in: the playhead and drop
   marker stay aligned with the tracks.
7. Let playback run to the end while zoomed in: the timeline still auto-follows
   the playhead.

### Notes / follow-ups

- Dragging does not auto-scroll the timeline near the viewport edges yet; zoom
  out or scroll first for very long edits. Text and music blocks are tap-to-edit
  only (no dragging) by design for this step.
- Transition previews use overlays and transforms; the Step 4 exporter will bake
  the same five effects into the rendered video.
- The drag spring is JS-driven (translateX is written from the gesture callbacks)
  and only affects the lifted clip, so it stays cheap on low-end devices.
- Haptics are best-effort; failures are ignored on devices without a vibrator.

### Next

Step 4 — native 1080p export: Media3 Transformer on Android and AVFoundation on
iOS, rendered from the shared timeline (including speed, filter, crop and
transition fields), with progress UI and save-to-gallery.

## 2026-12-13 — Phase 0 · Step 4 complete

### Delivered

- **Export plan contract** (`packages/shared/src/export.ts`): `buildExportPlan`
  turns a timeline + `mediaById` map into a fully-resolved, JSON-serialisable
  render plan — clip order, trim windows, speed, filter, crop, 450 ms transition
  windows, 1080p resolution per aspect ratio, and text overlays with sizes scaled
  to the output frame and the preview's fade/pop/typewriter timings. It also
  returns a list of `ExportPlanIssue`s (missing media, empty clips, etc.) so the
  UI can block export before rendering.
- **Local Expo module** (`apps/mobile/modules/reelix-export`):
  - `ExportPlan.kt` parses/validates the JSON plan.
  - `ReelixExporter.kt` builds one gapless `EditedMediaItemSequence` (video and
    stills), applies per-clip filters (`RgbFilter` grayscale, `RgbAdjustment`
    warm/cool, `HslAdjustment` vivid/fade), fit/fill `Presentation`, speed via
    `SpeedProvider`, and composition-level transition transforms/washes plus a
    `CanvasOverlay` text renderer (bundled Inter/Space Grotesk typefaces, shadow,
    alignment, vertical anchor).
  - `ReelixExportModule.kt` exposes `exportAsync`/`cancelAsync`, emits
    `onExportProgress`, and resolves with the `file://` URI, size and resolution.
  - TypeScript wrapper (`modules/reelix-export/index.ts`) guards platforms with
    `requireOptionalNativeModule`, so iOS/web stay importable and show a clear
    "not available yet" message.
- **Export UI** (`ExportSheet.tsx` + `editor/export.ts`): idle summary → live
  progress bar (fed by `Transformer.getProgress`) → done/error. Done shows
  resolution, duration, file size and filename, with **Save to gallery** via
  `expo-media-library` (`Asset.create`), plus cancel and retry paths. Files are
  written to the app cache at `exports/reelix-<timestamp>.mp4`.
- **Dev client**: added `expo-dev-client` (custom native code can't run in Expo
  Go); `npm run android` now builds/installs the dev client.
- **Bug fix found during verification:** the SDK 58 media-library `Query`
  returns `duration` already in **milliseconds**, but `library.ts` multiplied by
  1000 — a 10 s clip read as 2 h 46 m. Removed the extra `*1000`.

### Verification

| Check | Result |
| ----- | ------ |
| `npm run typecheck` (all workspaces) | pass |
| Kotlin compile of `reelix-export` | pass |
| `:app:assembleDebug` (x86_64, dev client) | pass |
| End-to-end export on Pixel 6 emulator (Android 37) | pass |
| Save to gallery from the export sheet | pass |

### Manual smoke test (Android dev build)

1. Imported a 10 s video + a 720×1280 photo, applied a Slide transition, speed
   1.5×, a Mono filter and Fill crop to the video, and added a Pop-animated
   "Reelix" title, then tapped **Export**.
2. Progress advanced 0→99 % then completed; the MP4 rendered in the app cache.
3. The done state reported **1080 × 1920**, 0:10, **9.8 MB**, H.264 · MP4.
4. **Save to gallery** reported "Saved to your gallery"; the file appeared at
   `/sdcard/DCIM/project-<date>-<ts>.mp4` at the same 10,231,545 bytes.

### Export output checks (frame-level)

Pulled the exported MP4 and verified it against the source:

| Property | Expected | Measured |
| -------- | -------- | -------- |
| Container | MP4, H.264 + AAC | `isom` / `avc1` + `mp4a` |
| Frame size | 1080 × 1920 portrait | 1080 × 1920 (90° display matrix) |
| Duration | 10 s timeline | 9.67 s video / 9.73 s audio |
| Mono filter (clip 1) | grayscale | R=G=B on every sampled frame (0.2–6 s) |
| Image clip colour | untouched | colourful; SSIM 0.98 vs source JPEG |
| Fill crop | centre-crop, no bars | SSIM 0.68 vs centre-crop, 0.28 vs letterbox |
| 1.5× speed | 6 s output = 9 s source | best-matching source time is 9.0 s |
| Slide transition | right-shifted, dark at start | left 10 % black at 0–0.15 s, wash clears by 0.5 s |
| Pop title | white "Reelix", 0–3 s | static white mask (IoU 0.99 across 1–2.8 s), gone at 4 s |
| Audio | clip audio preserved | 9.73 s AAC track present |

### Notes / follow-ups

- Music is still silent in the render until the Step 5 audio engine lands.
- On Windows this build needed the SDK moved to `D:\Android\Sdk` (C: was full), a
  re-installed NDK 27.1 and a newer `ninja` (1.13.1) inside CMake 3.22.1 to cope
  with >260-char generated codegen paths. Gradle memory is tuned down in the
  git-ignored `android/gradle.properties` for this 8 GB machine.
- The API 37 emulator forces a 4 GB guest even when the AVD says 2048 MB. On this
  8 GB host it was only usable with `emulator -memory 2048 -qemu -m 2048`, which
  caps the guest at 2 GB (otherwise it thrashes and ANRs).
- The iOS AVFoundation renderer is the next platform task; the export plan is
  already platform-neutral.

### Next

Step 5 — licensed music playback and export: real audio engine for the music
track (preview + mixed into the 1080p render), export settings (resolution,
frame rate, quality) and the profile/settings screens.

## 2026-12-13 — Phase 0 · Step 5 complete

### Delivered

- **Music playback** (`apps/mobile/src/editor/useMusicPlayback.ts`): the
  soundtrack on the timeline plays during preview, synced to the wall-clock
  playhead via `expo-audio` (SDK 58's audio module). Library tracks use a
  bundled stand-in WAV (`apps/mobile/src/assets/audio/demo-music.wav`); device
  imports play their own URI. Volume + mute from the transport bar are applied
  to the soundtrack, and large playhead seeks are corrected by repositioning
  the track.
- **Music sheet** (`apps/mobile/src/components/editor/MusicSheet.tsx`): shows a
  "Playing in preview" chip when the timeline is playing and a Volume slider
  that commits to the timeline store.
- **Export settings** (`packages/shared/src/exportSettings.ts`,
  `apps/mobile/src/stores/exportSettingsStore.ts`): resolution (720p / 1080p /
  4K), frame rate (24 / 30 / 60 fps) and quality (draft / standard / high),
  persisted across sessions and threaded into the export plan through
  `buildExportPlan(timeline, mediaById, settings)`.
- **Export sheet**: settings gear on the idle state; summary shows the chosen
  resolution/frame rate/quality; note updated so music export is no longer
  advertised as ready.
- **Profile & settings screens** (`apps/mobile/src/screens/ProfileScreen.tsx`,
  `apps/mobile/src/screens/SettingsScreen.tsx`): Profile shows name/contact,
  guest badge and sign-out; Settings shows export defaults, version, terms,
  privacy and about. Reachable from the Home profile tab and registered in the
  navigator.
- `expo-audio` registered in `app.json` plugins and autolinked into the dev
  client APK. It replaced `expo-av`, whose native library failed to load against
  RN 0.88 (`jsi::Value::asObject` symbol mismatch) and crashed the app at
  startup. The plugin config disables recording permissions and background
  playback, which the editor preview does not need.

### Verified

- `npm run typecheck` passes in all workspaces.
- `:app:assembleDebug` x86_64 succeeds (low-memory gradle config in
  `android/gradle.properties`: `-Xmx1536m`, `parallel=false`, `workers.max=2`).
- App boots on the Pixel 6 emulator with `emulator -memory 2048 -qemu -m 2048`
  (API 37 forces 4 GB otherwise); drafts rehydrate from AsyncStorage.
- Music plays back with the preview: `dumpsys audio` shows the app's
  `AudioTrack` (expo-audio) reaching `event:started`, and the sheet's
  "● Playing in preview" chip stays visible while the transport runs.
- The music sheet no longer pauses preview on open, so the soundtrack is
  audible while the sheet is up. Dragging the volume slider moves the fill and
  thumb and the new level survives closing/reopening the sheet (committed to
  `useTimelineStore`).
- Mute preview flips to "Unmute preview" and sends mute to both the clip player
  and the soundtrack (`player.muted` + zero client volume on the AudioTrack).
  Unmuting restores the labels. Preview mixing uses
  `audioMixingMode = 'mixWithOthers'`; without it the video and music players
  kept stealing audio focus from each other and the music stopped.
- Export settings persist across a full app restart (set 4K / 60 fps / High,
  force-stop, relaunch → still shown) and the export sheet reflects them in its
  summary. Settings are reachable from Profile → App settings.
- Profile → Sign out shows the confirmation dialog; confirming returns to the
  login screen with "Not signed in" → "Continue as guest" restores Home and the
  drafts are still listed (they stay on the device).

### Notes / follow-ups

- The music sheet's volume row originally reused the track-row style, which
  stretched the current-soundtrack card until the library list disappeared. It
  now has a dedicated `sliderTrack` style and a fixed card layout; the pan
  responder reads width/location from refs so it no longer goes stale.
- Mixing the soundtrack into the exported MP4 (native render preserves each
  clip's own audio only) lands in a later step, as does the iOS AVFoundation
  renderer.
- 4K rendering is accepted by the plan but not yet validated on-device.

## 2026-12-14 � Phase 0 � Step 6 complete

### Delivered

- **Low-end layout pass (emulator, constrained):** ran the app on the Pixel 6
  AVD with a small-display override (720x1600px @ 320dpi, ~360x800dp) and the
  existing 2 GB guest-memory launch (-memory 2048 -qemu -m 2048). Walked Home,
  editor, music sheet, text sheet, and export/settings surfaces.
- **Keyboard overlap fix (real bug found in pass):**
  pps/mobile/src/components/editor/BottomSheet.tsx now uses
  KeyboardAvoidingView behavior="padding" on Android as well as iOS. Before
  the fix, opening the Music sheet search (or text input) with the IME up hid
  the field behind the keyboard; after the fix the sheet content stays above the
  IME. Unused Platform/ontFamily imports removed.
- **Test APK build:** release APK built with Gradle (:app:assembleRelease,
  -PreactNativeArchitectures=x86_64, debug signing for test distribution).
  Output: pps/mobile/android/app/build/outputs/apk/release/app-release.apk
  (42,714,786 bytes / ~40.7 MB, 2026-12-14 14:07:58).

### Verified

- 
pm run typecheck passes in all workspaces.
- Small-display emulator pass: Home/editor/music/text surfaces render; music
  search field remains visible above the Android IME after the BottomSheet fix.
- Release Gradle build: BUILD SUCCESSFUL (823 tasks).

### Notes / follow-ups

- The built release APK is **x86_64** (emulator ABI). For a real-device client
  review APK build with device ABIs, e.g.:
  cd apps/mobile/android; .\gradlew.bat :app:assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a
  (use the same GRADLE_USER_HOME/ANDROID_HOME D: paths on this machine).
- Release APK was not installed/launched on-device in this session; smoke it on
  a real low-end Android before sharing with the client.
- Still pending after Step 6: mix soundtrack into exported MP4; iOS AVFoundation
  renderer; validate 4K export on-device; replace bundled demo WAV with licensed
  assets (Phase 1); production signing/release pipeline.
