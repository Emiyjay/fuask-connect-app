# FUASK Connect — Technology Modernisation Plan

**Status:** Readiness phase; no runtime dependency changes in this change.
**Baseline:** Expo SDK 54, React Native 0.81.5, React 19.1.0, Node.js 22 in CI.
**Target:** Expo SDK 58 stable, React Native 0.88, React 19.3.0, React Native Web 0.21.0.
**Decision:** Modernise the supported platform deliberately; do not perform blind lockfile rewrites or isolated vulnerability overrides.

## Why SDK 58

Expo SDK 58 was released on 15 October 2026 and targets React Native 0.88. Expo's SDK reference specifies React 19.3.0, React Native Web 0.21.0 and Node.js 22.13.x minimum. SDK 58 is the current stable target selected for this programme; pre-release SDKs are not production targets.

References:
- https://expo.dev/changelog/sdk-58
- https://docs.expo.dev/versions/v58.0.0/
- https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/

## Migration strategy

Expo recommends upgrading SDK versions incrementally, one at a time. Therefore, the migration path is:

`54 → 55 → 56 → 57 → 58`

Each step must be a separately validated checkpoint on this modernisation branch (or a clearly stacked PR), not a direct package.json edit that skips compatibility testing.

For each SDK checkpoint:

1. Read that SDK's release notes and breaking-change guide.
2. Upgrade the `expo` package to that SDK.
3. Run `npx expo install --fix` to align Expo-managed packages.
4. Regenerate and commit the lockfile using the repository's npm version/toolchain; never hand-edit lockfile resolutions.
5. Run `npx expo-doctor` and resolve compatibility/configuration findings.
6. Run `npm ci`, `npx tsc --noEmit`, `npm run lint`, and `npx expo export --platform web`.
7. Build an Android development client and test on a physical Android device. Verify auth/session persistence, OTP, navigation, file picking/upload, notifications, deep links and offline/error states.
8. Compare bundle/build output and run dependency/security audits. Record unresolved advisories rather than hiding them with overrides.

## SDK 55 checkpoint — first migration step

SDK 55 targets React Native 0.83 and React 19.2.0. The SDK 55 package release also changes Expo SDK package versioning: Expo SDK packages use major version 55 for their compatible SDK 55 release. Do not simply retain SDK 54 package versions or bulk-replace version strings; use the SDK 55 compatibility resolver and inspect its complete lockfile diff.

- SDK 55 runs only on React Native's New Architecture. This repository already declares `newArchEnabled: true`; verify the resolved native build actually uses it and test all native modules.
- SDK 55 supports Node.js `^20.19.4`, `^22.13.0`, `^24.3.0` and `^25.0.0`. CI is pinned to Node 22.13.0 for a reproducible supported baseline.
- Check the SDK 55 deprecations and breaking changes against the actual source tree before applying dependency changes.
- Do not assume Expo Go is an adequate production acceptance environment. Use a development build for native-module verification.

References:
- https://expo.dev/changelog/sdk-55
- https://docs.expo.dev/versions/v55.0.0/
- https://docs.expo.dev/guides/new-architecture/

## SDK 58-specific review

- React Native 0.87/0.88 makes the Strict TypeScript API the default. Search for deep imports from `react-native/Libraries/*`, deprecated `InteractionManager`, removed Touchable root exports, removed Modal `animated` prop and removed StatusBar props. Resolve these before treating the SDK 58 checkpoint as complete.
- Review every native module in `package.json` against the exact SDK checkpoint: Expo Router, image picker, document picker, video, secure store, splash screen, haptics, fonts, linking, system UI, Reanimated, Worklets, gesture handler, screens and safe-area context.
- Confirm the repository's native-project strategy. If native `android/` or `ios/` directories are committed, apply the SDK-specific native project diffs; if using Continuous Native Generation, verify prebuild output and development builds.
- Do not enable experimental SDK 58 transformer features as part of the baseline migration.

## Non-negotiable preservation requirements

- Preserve existing route structure, UI behaviour, backend API contracts, authentication/session storage, crypto behaviour, notification inbox, deep links and university academic workflows.
- Do not replace Express 5/Mongoose 9 backend architecture as part of the frontend SDK migration.
- Do not change production deployment configuration or secrets in this migration.
- No production rollout until Android physical-device acceptance, web acceptance, backend compatibility checks and rollback evidence are recorded.

## Release gates

| Gate | Required evidence | State |
|---|---|---|
| G0 — baseline | CI, Expo Doctor and web export on current main | Added as automated CI checks; run evidence pending |
| G1 — SDK 55 | Dependency alignment, Doctor, TS, lint, web export, Android dev build | Not started |
| G2 — SDK 56 | Same checks plus regression matrix | Not started |
| G3 — SDK 57 | Same checks plus regression matrix | Not started |
| G4 — SDK 58 | SDK 58 checks, strict API review, Android device acceptance | Not started |
| G5 — release | Security audit, performance comparison, staging sign-off, rollback plan | Blocked on G1–G4 |

## Explicit exclusions

This readiness change does not update application dependencies, lockfile versions, backend packages, database schemas, deployment settings or production code. It establishes reproducible validation before the actual staged migration begins.
