# FUASK Connect Campus Social Platform — Product & Engineering Plan

Status: proposed implementation baseline
Branch: feature/campus-social-platform-v1
Depends on: security/frontend-platform-storage-2026-12-31 (PR #66)

## Product direction

Evolve the existing Community and Messages experiences into a verified campus social network. Students discover people across FUASK, send explicit connection requests, and can start private conversations only after the recipient accepts. Academic affiliation remains visible context and an optional filter, not the primary discovery boundary.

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

### Phase 1 — safe text conversations
- Gate new conversations and message access on accepted connection state.
- Harden NaCl input boundaries: canonical Base64, exact 32-byte public/secret keys, exact 24-byte nonce, authenticated ciphertext minimum length, and strict size caps.
- Add robust error states for unavailable or mismatched keys, blocked users and revoked connections.
- Preserve current ciphertext-only server storage and explicit user-disclosed abuse reporting.

### Phase 2 — rich media
- Voice notes: record, preview, cancel, upload and playback with duration and size caps.
- Attachments: image and document selection, upload progress, retry, preview and download.
- Stickers: curated first-party pack catalog with versioned IDs.
- GIFs: provider search and selection with attribution and safe-content controls.
- Encrypt media on-device before upload; store only ciphertext and minimal metadata. Use authenticated, short-lived access URLs and enforce participant authorization. Never treat an unencrypted Cloudinary URL as end-to-end encrypted.
- Define media encryption envelopes and per-device key delivery before enabling multiple devices.

### Phase 3 — multi-device security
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

1. Audit existing social, message-directory, post, group and notification routes; map current API contracts.
2. Add backend Connection model, routes, indexes, rate limits and route tests.
3. Enforce accepted-connection policy on message read/send and remove unrestricted message-directory search from the composer.
4. Build Community navigation and functional Discover / Requests / Connections screens against the new API.
5. Add connection-aware message list and conversation entry.
6. Add encrypted rich-media protocol and UI in separate, tested increments.
7. Complete device registry and recovery design before multi-device rollout.

## Acceptance criteria

- No user can send or read a private conversation without an accepted connection (unless an explicitly documented administrator/reporting exception applies).
- Duplicate and reversed connection requests cannot create duplicate active relationships.
- Accept/decline/cancel operations enforce actor ownership.
- Search results expose only approved public profile fields and support pagination/rate limits.
- Every navigation item resolves to a real screen; every action is backed by an API or is clearly disabled with an explanation.
- Media remains encrypted end-to-end before upload; server-side storage never receives plaintext media.
- Existing message history is not silently invalidated by key changes or migration.
- Tests cover authorization, race conditions, block states, request transitions, malformed payloads, upload limits and key failures.
