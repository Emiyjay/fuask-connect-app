
## SDK 58 CI findings — 27 December 2026

The first SDK 58 GitHub validation run confirmed:

- Locked dependency installation succeeded.
- `npx expo install --check` passed.
- Expo Doctor passed 20/20 checks.
- Static web export completed and generated 30 routes.
- TypeScript validation passed.
- The dependency audit workflow completed successfully; its full and production-only JSON reports are attached to the workflow run.
- ESLint reported 33 errors from two newly enforced React Compiler-oriented rules: `react-hooks/refs` and `react-hooks/set-state-in-effect`. These findings span existing components and screens; they are not TypeScript or bundle failures.

Temporary migration policy:
- Keep both rules enabled at warning severity in the SDK 58 candidate so every finding remains visible in CI output without blocking unrelated compatibility gates.
- Do not suppress either rule globally or use blanket inline disables.
- Remediate each affected component in focused changes, preserving loading, animation, refresh, cancellation and state-transition behaviour with tests.
- Raise both rules back to error after the tracked findings are resolved.
- This warning-level checkpoint is not a claim that all React Compiler findings are fixed or that the application is production-ready.

Remaining release gates: clean Frontend CI, Vercel Preview READY, review of the audit JSON/advisories, physical Android development-build acceptance and browser acceptance. PR #60 remains draft until these gates are satisfied.
