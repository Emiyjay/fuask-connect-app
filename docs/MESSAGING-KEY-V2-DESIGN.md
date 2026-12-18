# FUASK Connect Messaging Key Version 2 — Design and Migration Gates

Status: initial native v2 client and backend support are implemented on coordinated draft branches. The implementation is not approved for production: protocol context binding, key verification UX, cryptographic review, device recovery, and end-to-end staging tests remain outstanding.

## 0. Current implementation status

- Backend stores versioned nacl-box-v1 multi-device envelopes and validates the complete active device set against transactional revision fences.
- Native clients now create account-scoped SecureStore key pairs and stable per-account installation IDs, register device public keys, encrypt a separate envelope for every active sender and recipient device, and dispatch reads by message version.
- Legacy v1 message fields and the legacy public key are retained. Automatic migration of any existing app-wide key is blocked: a matching server public key cannot prove that the local private key was never shared across accounts. Accounts with a registered legacy public key require a separately verified migration/recovery flow. New device keys are created only when no legacy server key is registered.
- Revoked public keys can be retrieved for historical decryption, but revoked devices are excluded from new outgoing envelopes.
- Browser messaging remains deliberately disabled. No browser private key is written to Web Storage.
- This is an initial compatibility implementation, not a completed audited cryptographic protocol. It does not yet provide forward secrecy, post-quantum security, authenticated key verification, cryptographic context binding, or recovery for lost devices. Do not enable production v2 messaging until these gaps are resolved and independently reviewed.

## 1. Current implementation findings

- The active conversation flow imports `utils/e2e.ts` and uses TweetNaCl `nacl.box` (Curve25519/XSalsa20-Poly1305).
- `utils/e2e.ts` deliberately refuses browser key generation. Browser messaging therefore fails closed today.
- A second module, `utils/crypto.ts`, contains a legacy browser path that writes raw TweetNaCl secret-key material to `localStorage`. It must not be re-enabled or called by browser screens.
- Both clients currently publish one unversioned `User.publicKey` string. The server stores that string and does not authenticate key changes.
- Message records contain receiver and sender ciphertext/nonce fields but no protocol identifier or key version.
- The server accepts opaque ciphertext strings and does not decrypt message content. This is useful for a versioned envelope, but existing clients and history still require compatibility.
- Current key publication has no key-transparency, signed-prekey, device identity, or key-change verification. A compromised server or account could substitute a public key. E2E encryption alone does not prove the key belongs to the intended person.

## 2. Required target architecture

### 2.1 Separate identity from device keys

A user's account may have multiple devices. Do not overwrite one global public key when a second device is enrolled.

Proposed server record (illustrative schema; not yet implemented):

- `keyId`: random opaque identifier
- `userId`: owning account
- `deviceId`: random per-installation identifier
- `protocol`: explicit protocol identifier
- `publicKey`: canonical base64url public key bytes
- `fingerprint`: SHA-256 fingerprint of the canonical public-key record
- `status`: pending, active, revoked
- `createdAt`, `revokedAt`

The server must enforce uniqueness for active key IDs and must not silently replace an existing active key. Key rotation and revocation must be explicit, auditable actions.

### 2.2 Version message envelopes

Add a protocol identifier to every new message, for example `cryptoVersion: 2`. Keep version 1 records readable using the existing TweetNaCl decryption path.

Version 2 must specify, and test, all of the following before implementation:

- An audited, interoperable key-agreement/KEM primitive.
- A KDF with explicit context binding (protocol version, sender key ID, recipient key ID, message direction).
- Authenticated encryption with unique per-message nonces.
- Separate receiver and sender-history ciphertext envelopes, or a reviewed multi-recipient construction.
- Canonical encoding, strict length limits, algorithm identifiers and rejection of unknown versions.
- Replay and downgrade handling.
- Device-to-device delivery and key revocation semantics.

Do not reuse a nonce with the same AES-GCM key. Do not invent cryptographic primitives or use unaudited home-grown hybrid encryption.

### 2.3 Browser private-key custody

For browsers that pass the supported capability matrix:

- Use WebCrypto-generated non-extractable private `CryptoKey` objects where the selected algorithm supports this.
- Persist the `CryptoKey` in IndexedDB using structured cloning; verify this on every supported browser/version.
- Verify private-key export fails in automated tests.
- Do not put raw private keys, wrapped private-key plaintext, access tokens, or recoverable secrets in localStorage/sessionStorage.
- Treat IndexedDB as same-origin application storage, not a defence against active XSS. A malicious script may still invoke the key while the application is running.
- If secure key generation, persistence, or decryption is unsupported, keep browser E2E messaging disabled. Never silently fall back to localStorage.

Native iOS/Android must retain the existing SecureStore path until a separately tested native migration is approved.

### 2.4 Quantum-resistance requirement

The current TweetNaCl `nacl.box` protocol is based on classical elliptic-curve cryptography and is not post-quantum secure.

A future post-quantum release must use a standardized, independently audited implementation (for example NIST ML-KEM-768 under FIPS 203) and a reviewed hybrid transition. Browser availability, native availability, package provenance, side-channel posture, key lifecycle, and protocol interoperability must be evaluated before adoption.

Do not label version 2 quantum-resistant unless the deployed protocol actually uses a standardized post-quantum mechanism. Do not implement ML-KEM or hybrid composition from scratch.

## 3. Migration strategy

1. **Inventory only:** identify every consumer of `utils/crypto.ts` and `utils/e2e.ts`; do not delete or rotate keys based on incomplete search results.
2. **Server compatibility:** add versioned device-key records and versioned message metadata while preserving legacy `publicKey` and v1 ciphertext reads.
3. **Dual-read, explicit-write:** clients decrypt v1 and v2 according to the stored message version; new writes use v2 only after both parties have compatible active device keys.
4. **No silent key replacement:** if a device has a legacy key, retain it for historical decryption. New device enrollment must not overwrite it.
5. **Recovery model:** define user-controlled encrypted export/recovery or accept documented loss of old history on device loss. Never transmit plaintext private keys to the server.
6. **Key verification:** provide a stable fingerprint/safety-number comparison and visible key-change warnings before claiming protection against server-side key substitution.
7. **Rollout:** test on staging with two accounts and multiple devices, verify v1 history, v2 send/receive, sender history, revoked devices, offline/retry behavior, backup/restore, and downgrade rejection.
8. **Release:** independent cryptographic review, browser XSS review, native regression suite, and explicit owner approval before production rollout.

## 4. Security and product claims

- HttpOnly session cookies reduce token extraction but do not stop active same-origin XSS.
- Non-extractable WebCrypto keys reduce key export but do not stop malicious same-origin code from invoking cryptographic operations or reading plaintext.
- IndexedDB is persistence, not a hardware security boundary.
- Public-key directory lookup without authenticated key verification remains vulnerable to key substitution.
- Current E2E encryption does not hide message metadata (participants, timestamps, read state, traffic patterns, and push-notification activity).
- No claim of unhackability, forward secrecy, post-quantum security, or independently verified identity is permitted until the relevant property is implemented and tested.

## 5. Implementation gates

- [ ] Complete call-site inventory and remove/retire unsafe legacy browser storage only after confirming no consumer.
- [ ] Agree and document protocol specification and threat model.
- [ ] Implement server multi-device key records, versioned message envelopes, strict validation and indexes.
- [ ] Implement browser IndexedDB/WebCrypto adapter with non-extractability and capability tests.
- [ ] Implement native compatibility and device-key lifecycle.
- [ ] Add key verification and key-change warnings.
- [ ] Add integration tests for mixed v1/v2 conversations and two-device scenarios.
- [ ] Complete independent cryptographic review and staged rollout approval.

