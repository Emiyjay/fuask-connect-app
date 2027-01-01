# FUASK Connect Campus Social Platform — Product & Engineering Plan

Status: active product plan — core connections and rich-media messaging delivered; feed and multi-device work remain planned.
Last reviewed: 2027-01-01

## Product direction

Evolve the existing Community and Messages experiences into a verified campus social network. Students discover people across FUASK, send explicit connection requests, and can start private conversations only after the recipient accepts. Academic affiliation remains visible context and an optional filter, not the primary discovery boundary.

## Delivery status — 2027-01-01

### Delivered and deployed
- Dedicated Connection model with unique unordered pair identity, request/accept/decline/cancel/remove lifecycle and block-aware authorization.
- Verified-student discovery, incoming/outgoing requests, accepted connections and relationship status screens in Community.
- New private conversations require an accepted connection. Existing conversations created before this feature remain usable during rollout; a declined or removed connection does not receive this legacy fallback, and either-side blocks always deny access.
- Shared backend authorization is applied to message read/send and media access, not only the UI.
- NaCl public keys are validated as canonical Base64-encoded 32-byte keys. Silent replacement of an established key is rejected.
- Client-encrypted image, document and voice-note attachments; server stores ciphertext and minimal metadata.
- Rate-limited Tenor GIF search with provider-host restrictions.
- Account deletion removes connection and encrypted-media records with the rest of the user's data.
- Backend assignment-group permissions, OTP resend limits and public-key integrity controls were hardened alongside the social release.

### Remaining / not yet delivered
- Community feed and opted-in campus-community post aggregation.
- Sticker catalog and sticker rendering.
- Discoverability and incoming-request privacy preferences.
- Multi-device key registry, device revocation, recovery and historical-message key migration.
- A formal key recovery/replacement flow. Until then, established public keys cannot be silently changed.
- Native Android EAS build validation and release; EAS profiles and Android application identity are configured, but a signed native build still requires an authenticated Expo account.
- Web messaging private keys currently use browser local storage. This remains a security limitation; a hardened encrypted-key storage/recovery design is required before treating web sessions as equivalent to native SecureStore.

## Navigation and information architecture

Keep the five primary destinations but make Community the social hub:

- Home — campus and personal dashboard.
- Study — learning resources and academic support.
- Community — social feed, Discover people, Connection requests, Clubs & societies.
- Market — campus marketplace.
- Profile — identity, privacy, settings and account controls.

Inside Community, provide clear destinations:
- Feed: posts from accepted connections and opted-in campus communities.
- Discover: verified student cards with name, avatar, programme/faculty, level and mutual connections where available.
- Requests: incoming and outgoing connection requests with accept, decline, cancel and block/report actions.
- Connections: accepted contacts.
- Clubs: preserve current club discovery and membership.

Messages remains reachable from Community and the side menu. The conversation list must show accepted connections only. Remove the current free-form new-message directory search from the conversation composer; discovery and connection requests become the entry point to a new conversation. Do not remove department/faculty information from student profiles. Keep it as optional filters and context, not a standalone people-search destination.

## Connection lifecycle and privacy

Use a dedicated Connection model rather than repurposing the existing one-way Follow model:
- pending request from requester to recipient;
- accepted, declined, cancelled, or blocked terminal/active states;
- unique unordered user pair and normalized pair key to prevent duplicate/reversed requests;
- requester cannot request self; active blocks prevent requests and conversations;
- only the recipient can accept/decline; only requester can cancel;
- rate-limit requests and prevent enumeration of private student details;
- only active, verified student accounts are discoverable;
- enforce accepted-connection authorization on the backend for conversation creation and every message send/read, not only in the UI;
- provide privacy controls for discoverability and incoming requests.

A follow can remain a separate optional social subscription if the product later needs it. It must not grant private messaging access.

## Messaging roadmap

### Phase 1 — safe text conversations — delivered with rollout compatibility
- Gate new conversations and message access on accepted connection state. Existing pre-feature conversations are grandfathered temporarily; explicit removed/declined states and blocks deny access.
- Harden NaCl input boundaries: canonical Base64, exact 32-byte public/secret keys, exact 24-byte nonce, authenticated ciphertext minimum length, and strict size caps.
- Add robust error states for unavailable or mismatched keys, blocked users and revoked connections.
- Preserve current ciphertext-only server storage and explicit user-disclosed abuse reporting.

### Phase 2 — rich media — partially delivered
- Voice notes: record, preview, cancel, upload and playback with duration and size caps. Delivered.
- Attachments: image and document selection, upload progress, retry, preview and download. Image/document flows delivered.
- Stickers: curated first-party pack catalog with versioned IDs. Not yet delivered.
- GIFs: provider search and selection with attribution and safe-content controls. Tenor search and provider-host restrictions delivered; curated safe-content policy remains to be finalized.
- Encrypt media on-device before upload; store only ciphertext and minimal metadata. Use authenticated, short-lived access URLs and enforce participant authorization. Never treat an unencrypted Cloudinary URL as end-to-end encrypted.
- Define media encryption envelopes and per-device key delivery before enabling multiple devices.

### Phase 3 — multi-device security — not yet delivered
- Device registry and authenticated device registration with proof of private-key possession.
- Multiple public keys per account; encrypted message envelope for every authorized device.
- Device revocation, new-device recovery and historical-message/key backup strategy.
- Key identity verification and protocol versioning.
- Backward-compatible migration for existing one-key conversations.

## UI behaviour and accessibility

All visible navigation controls must have real destinations and actions. Include loading, empty, error, retry, disabled and success states; accessible labels; responsive layouts; and theme support. Avoid inert buttons or fake sample data in production screens. Provide confirmation for destructive actions and clear feedback for request state changes.

## Backend API proposal

- GET /connections/discover — paginated verified student discovery with optional filters.
- POST /connections/requests/:userId — create request.
- GET /connections/requests — incoming and outgoing pending requests.
- POST /connections/requests/:requestId/accept — recipient accepts.
- POST /connections/requests/:requestId/decline — recipient declines.
- DELETE /connections/requests/:requestId — requester cancels.
- GET /connections — accepted connections.
- DELETE /connections/:userId — remove connection.
- GET /connections/status/:userId — relationship status for UI.
- Existing message routes must call one shared authorization policy that checks accepted connection and block state.

Endpoints must validate ObjectIds, active/verified status, pagination bounds, pair uniqueness, ownership and authorization. Add audit events for state transitions without logging message plaintext or secrets.

## Implementation order

1. Continue backend authorization and privacy regression tests; keep legacy-conversation behavior documented until a migration plan is approved.
2. Complete the Community feed and discoverability/request privacy preferences.
3. Add sticker packs and finalize GIF content policy.
4. Design and threat-model multi-device keys, recovery and revocation before implementing them.
5. Replace browser-local messaging-key storage with a reviewed secure web key-storage and recovery design.
6. Complete a signed Android EAS preview build and device testing after Expo account authentication.

## Acceptance criteria

- New conversations require an accepted connection. Any temporary grandfathering for existing conversations is explicit, tested, and disabled by block, decline or removal states.
- Duplicate and reversed connection requests cannot create duplicate active relationships.
- Accept/decline/cancel operations enforce actor ownership.
- Search results expose only approved public profile fields and support pagination/rate limits.
- Every navigation item resolves to a real screen; every action is backed by an API or is clearly disabled with an explanation.
- Media remains encrypted end-to-end before upload; server-side storage never receives plaintext media. Verified by route/model tests and encrypted payload handling.
- Existing message history is not silently invalidated by key changes or migration; key replacement remains blocked until an explicit recovery process exists.
- Tests cover authorization, race conditions, block states, request transitions, malformed payloads, upload limits and key failures.
