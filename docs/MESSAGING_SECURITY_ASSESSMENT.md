# FUASK Connect Messaging Security Assessment

**Assessment date:** 26 December 2026  
**Scope:** Current frontend messaging client, backend message routes and message storage model.  
**Status:** Source review only. No runtime code, cryptographic protocol, database, or production configuration changed.

## Executive assessment

The current client encrypts message bodies before submitting them to the backend using TweetNaCl `nacl.box`. The backend stores ciphertext and nonce fields, and the sender receives a second ciphertext copy so the sender can read their own history.

This is meaningful client-side encryption, but the implementation should not make an unconditional end-to-end-encryption security guarantee yet. The current public-key directory is controlled by the backend, public keys can be overwritten without an authenticated rotation ceremony, and the protocol uses long-lived static Curve25519 key pairs without a ratcheting or forward-secrecy mechanism.

The browser path is not implemented by the active messaging client: the messaging screens and `utils/e2e.ts` directly call Expo SecureStore. A separate `utils/crypto.ts` browser-storage implementation is not imported by these screens. Do not work around this by placing private keys in ordinary `localStorage`.

## Source observations

### Frontend

- `utils/e2e.ts` creates one NaCl box key pair and stores its public and secret key strings in Expo SecureStore.
- `ensureKeysRegistered()` uploads the public key on conversation-list load and before sending.
- `getTheirPublicKey()` fetches the recipient public key from `GET /messages/public-key/:userId` and caches it in process memory.
- `encryptForBoth()` encrypts the same plaintext separately for the recipient and the sender's own public key.
- `decryptMessage()` uses the sender's public key and local secret key.
- `app/messages/index.tsx` and `app/messages/[userId].tsx` directly read token and user identity from SecureStore instead of the shared `authStorage` abstraction.
- The conversation screen currently labels a conversation “End-to-end encrypted” whenever a recipient public key is returned. That state does not establish that the key belongs to the intended person.
- A separate `utils/crypto.ts` file is not imported by the active messaging screens; its existence does not establish a working browser messaging path.

### Backend

- `PUT /messages/public-key` accepts a non-empty string and overwrites the authenticated user's `publicKey` field. There is no key version, proof-of-possession, signature, rotation confirmation or immutable first-registration rule in this handler.
- `GET /messages/public-key/:userId` returns the stored public key and display name without a signed key binding or fingerprint verification.
- `POST /messages` persists ciphertext, nonce, sender ciphertext and sender nonce. It does not receive message plaintext in the normal send path.
- The message schema stores a single ciphertext/nonce pair for the recipient and an optional sender copy. It does not represent multiple recipient devices or key versions.

## Security properties and limitations

| Property | Current assessment |
|---|---|
| Client-side message-body encryption | Implemented in the reviewed send path using NaCl box. |
| Server-side plaintext access | Normal send path submits ciphertext, not plaintext. Reporting deliberately allows a recipient to disclose selected content. |
| Public-key authenticity | Not established. The server-provided key is not independently verified by the user. |
| Protection from a malicious/compromised key directory | Not established; key substitution is possible in the current trust model. |
| Forward secrecy / post-compromise security | Not provided by the reviewed static-key NaCl box design. |
| Multi-device support | Not modelled; one account-level public key and local secret-key pair are assumed. |
| Browser key persistence | Not implemented by the active messaging code; direct SecureStore use remains. |
| Key backup and recovery | No documented, tested recovery or account/device migration flow found in the reviewed code. |
| Metadata privacy | Not provided; server necessarily handles account identifiers, message timing, routing and read state. |
| Push privacy | Push body contains sender name and a generic new-message notice, not message content. |

## Recommended target architecture

Do not invent a bespoke cryptographic protocol. Select and independently review a maintained, audited messaging protocol/library that supports the required platforms and has a documented threat model. Evaluate Signal-protocol-compatible options and their current maintenance, licensing, platform support and security review before selection.

The target design should include:

1. **Device identity:** each registered device has its own cryptographic identity and device record; private keys never leave the device in plaintext.
2. **Authenticated key directory:** signed key bundles, versioned device keys, proof of possession, authenticated key changes and an auditable key-transparency or equivalent verification approach.
3. **User verification:** safety numbers or key fingerprints with an understandable out-of-band verification flow. A changed identity key must trigger a clear warning and must not be silently trusted.
4. **Modern session protocol:** asynchronous session establishment and ratcheting that provides forward secrecy and post-compromise recovery, rather than relying only on a static long-term box key.
5. **Multi-device delivery:** per-device recipient envelopes and explicit device revocation; do not overwrite one account key when a user adds a device.
6. **Recovery policy:** explain the trade-off between account recovery and end-to-end confidentiality. Never silently escrow user private keys on the application server.
7. **Platform-specific secure storage:** use an appropriate native key store on Android/iOS and a reviewed browser design (for example, WebCrypto with non-extractable keys where feasible, with explicit limits). Do not use plain localStorage for private key material.
8. **Honest UI:** distinguish “encrypted in transit/client-encrypted” from “verified end-to-end encrypted”. Show key verification state and device identity state separately.
9. **Metadata and abuse controls:** document that end-to-end encryption does not hide account identities, routing, timestamps, read state, or voluntarily disclosed reports. Keep push notifications content-free.
10. **Migration:** preserve access to legacy message history where possible, clearly label legacy protection, and avoid silently re-encrypting or deleting historical messages.

## Safe implementation sequence

- **Stage 0 — contain overclaims:** revise About and conversation security copy so it does not imply independently verified recipient identity, browser support, forward secrecy or protection from a compromised key directory.
- **Stage 1 — platform truth:** explicitly gate the current SecureStore-dependent messaging path on supported native platforms until a reviewed browser key-storage implementation exists. Use shared auth storage only for authentication/session data; do not confuse it with private-key storage.
- **Stage 2 — protocol selection:** compare maintained audited protocol libraries and obtain an independent security review before choosing.
- **Stage 3 — versioned device/key directory:** design additive backend models and APIs for device registration, key versions, signed bundles, rotation, revocation and transparency. Preserve existing keys/messages during migration.
- **Stage 4 — staged client rollout:** implement protocol support behind a feature flag, with interoperability, downgrade, replay, key-change, device-loss and recovery tests.
- **Stage 5 — verification and release:** conduct independent review, penetration testing and real-device/browser tests; publish a precise security statement with residual limitations.

## Required acceptance tests

- A server-side key replacement or replay is detected and visibly warned about.
- A recipient identity-key change cannot be silently accepted.
- A device can be added and revoked without overwriting another device's key.
- A user can recover or migrate devices only through the explicitly documented recovery policy.
- Browser messaging cannot claim availability unless secure key persistence and key verification pass real browser tests.
- Private keys never appear in API payloads, server logs, analytics, crash reports or ordinary localStorage.
- Historical messages remain readable or receive a clear, tested migration/compatibility state.
- Tests cover key rotation, stale keys, missing keys, revoked devices, offline delivery, replay, downgrade, account logout and device loss.
- The security UI never labels a key as verified merely because the API returned it.

## Release decision

**Do not expand the current messaging security claim or enable a browser messaging path based on the existing implementation.** Keep the current code unchanged until the protocol, device model, migration and recovery policy are agreed and independently reviewed. This assessment is not a claim that the current encryption is useless; it identifies the trust and lifecycle gaps that prevent a stronger guarantee.
