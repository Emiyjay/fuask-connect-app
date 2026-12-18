# Browser Session and Messaging-Key Security Plan

Status: staged implementation in progress; browser auth transport is partially implemented on this branch. Messaging-key migration and full browser integration remain outstanding.

## Scope and verified findings

The current frontend has a native/web storage split in `utils/authStorage.ts`:

- iOS and Android use Expo SecureStore for the bearer token and cached profile.
- Web uses `localStorage` for both values.
- The browser bearer token is therefore readable by JavaScript executing in the application origin. A successful same-origin XSS can steal it and replay it until expiry or revocation. The backend cookie-session implementation is available in the separate draft backend PR #14; it has not been merged or deployed.

The inspected messaging implementations also persist raw TweetNaCl secret-key material:

- `utils/crypto.ts` uses `localStorage` on web.
- `utils/e2e.ts` uses Expo SecureStore directly and has no explicit web storage adapter.
- `app/messages/index.tsx` and `app/messages/[userId].tsx` read the token and profile directly through Expo SecureStore instead of the shared `authStorage` abstraction. This bypasses the storage abstraction and risks inconsistent or unsupported browser behavior.

The repository contains two messaging crypto modules (`utils/crypto.ts` and `utils/e2e.ts`). Their protocol and call sites must be reconciled before replacing either implementation.

## Target design

### 1. Browser authentication: HttpOnly cookie session

Implement a browser-only cookie session while retaining Bearer-token authentication for native iOS/Android clients.

Backend requirements:

- On successful browser login, issue the JWT in a host-only cookie scoped to the API host, with `HttpOnly`, `Secure`, and an explicitly chosen `SameSite` policy.
- Do not return the browser JWT in the JSON response. Keep the existing Bearer token response only for native clients.
- Logout must revoke the server-side session/token version as it does today and clear the cookie using matching cookie attributes.
- Add an explicit CSRF defence for cookie-authenticated state-changing requests (synchronizer token or rigorously implemented double-submit token). Validate `Origin` against an exact allowlist as a supplementary control, not as the sole CSRF defence.
- CORS must use exact allowed origins and credentials; never combine credentialed requests with wildcard origins.
- Ensure authentication middleware distinguishes cookie sessions from native Bearer tokens without weakening existing authorization checks.
- Keep token expiry, revocation, account status and `tokenVersion` checks identical across both transports.

Frontend requirements:

- Use Axios `withCredentials: true` for browser API requests.
- Do not store browser access tokens in `localStorage`, `sessionStorage`, IndexedDB, URL parameters, or JavaScript-readable cookies.
- Keep native SecureStore + Bearer-token behavior unchanged.
- Centralize authentication transport and remove direct SecureStore token reads from screens. Screens should call one auth/session API rather than know storage implementation details.
- Verify login, reload/session restoration, logout, 401/403 handling, network outage behavior, and CSRF rejection in browser E2E tests.

Security nuance: HttpOnly prevents JavaScript from reading the cookie value, but XSS can still issue authenticated requests from the compromised page. CSP, output encoding, dependency hygiene, and XSS prevention remain mandatory.

### 2. Browser message keys: non-extractable WebCrypto keys

Do not persist raw TweetNaCl secret-key strings in browser storage.

Proposed migration:

1. Define a versioned messaging key record and protocol identifier.
2. Evaluate WebCrypto support for the selected asymmetric primitive across the supported browser matrix. Prefer non-extractable `CryptoKey` objects stored in IndexedDB where the browser supports the required algorithm and structured cloning.
3. Verify that key generation uses `extractable: false`, and that private-key export is rejected in tests.
4. Define how WebCrypto keys interoperate with the existing TweetNaCl/X25519-based message format. Do not silently substitute an algorithm or reinterpret existing public keys.
5. If a browser cannot meet the supported key-storage/protocol requirements, disable browser E2E messaging with a clear explanation rather than falling back to raw private-key storage.
6. Provide an explicit, user-controlled key migration/recovery strategy. Do not silently replace an existing key pair: doing so may make historical messages undecryptable.
7. Keep native SecureStore key handling intact while a versioned protocol migration is introduced.

Security nuance: a non-extractable key reduces private-key export risk, but active same-origin XSS may still invoke cryptographic operations or read plaintext while the user is using the application. It is not an XSS cure.

### 3. Consolidate and test storage boundaries

- Reconcile `utils/crypto.ts` and `utils/e2e.ts`; identify all imports and choose one canonical protocol implementation.
- Remove screen-level direct reads of `token` and `user` from SecureStore.
- Keep profile display data separate from credentials. Treat cached profile data as untrusted and refresh authorization-relevant fields from the backend.
- Add tests proving browser auth never writes bearer tokens to Web Storage and native auth still uses SecureStore.
- Add tests proving browser messaging keys are non-extractable, unsupported browsers fail closed, and legacy key records are never overwritten without an approved migration.

## Release gates

- Backend cookie + CSRF tests, including cross-origin and missing/invalid CSRF-token cases.
- Browser E2E tests for session persistence and logout.
- Native regression tests for SecureStore and Bearer auth.
- Browser XSS threat review and CSP deployment validation.
- Messaging protocol compatibility tests with old and new clients.
- Key-loss, restore, multi-device and historical-message decryption tests.
- Independent review before merging; no production rollout until a staged migration plan is approved.

## Explicit non-goals

- Do not claim HttpOnly cookies eliminate XSS.
- Do not claim IndexedDB or non-extractable WebCrypto keys make a browser endpoint immune to compromise.
- Do not silently break existing web login or historical message decryption.
- Do not remove the current key pair or rotate production users' keys as part of a refactor.
- Do not deploy or modify production cookies, secrets, accounts, or keys without explicit approval.

## Current status

The findings above are based on source inspection of the current frontend default branch and backend authentication route/server middleware. No browser runtime test, penetration test, production configuration inspection, or live session test was performed as part of this review.
