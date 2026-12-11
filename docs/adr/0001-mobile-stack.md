# ADR 0001 — Mobile stack: React Native (Expo, prebuild-capable)

- **Date:** 2026-12-11
- **Status:** Accepted
- **Context:** Reelix specification (Dec 2026)

## Context

The specification recommends Flutter for the mobile app, but explicitly allows
React Native as an alternative when the team is stronger in JavaScript. The
team (and this build) is TypeScript-first: React for the website, admin panel
and phase-2 web editor.

The product's hard engineering problem is not the UI, it is **video export**.
React Native has no maintained, production-grade video export library
(ffmpeg-kit was retired), so both stacks need native video engines:
Android Media3 Transformer and iOS AVFoundation.

## Decision

1. **React Native with Expo SDK 58**, using Expo prebuild so we can add local
   native modules for playback and export. Expo Go is supported for everything
   except custom native modules (i.e. through Step 1).
2. **Android first.** Export performance on low-end Android (3 GB RAM) is the
   biggest technical risk. We benchmark it in Step 4 before committing to the
   full demo scope, then ship iOS with the same timeline model and export API.
3. **Native video engines stay platform-native:** Media3 / ExoPlayer for
   preview and Media3 Transformer for export on Android; AVFoundation
   (`AVComposition`, `AVAssetExportSession`) on iOS.
4. **npm workspaces** (not yarn/pnpm): zero extra tooling, Expo-compatible.
5. **Timeline JSON is the contract** between the RN UI, preview player and
   native exporter. Lives in `packages/shared`.
6. **State:** Zustand with persisted stores; AsyncStorage today, MMKV when the
   project moves to a dev client. Autosave is debounced at the storage layer.
7. **Styling:** plain StyleSheet + shared design tokens. No UI kit; the editor
   UI needs full control of gestures and layout.

## Consequences

- One language (TypeScript) across mobile, web, admin and backend types.
- We own two small native modules (Android + iOS) instead of depending on a
  retired community exporter.
- Expo Go cannot load custom native modules; from Step 2 the team runs a
  development build (`npx expo run:android`).
- No Flutter/Dart expertise required.
