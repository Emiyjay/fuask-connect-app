# FUASK Connect Messaging Device and Key Management Design

**Status:** Proposed architecture for review; not implementation-ready.  
**Date:** 26 December 2026  
**Related:** `docs/MESSAGING_SECURITY_ASSESSMENT.md`

## 1. Decision boundary

This document defines product and server responsibilities for a safer multi-device messaging system. It does not select a cryptographic library, specify a new cryptographic protocol, or author custom cryptographic primitives. Protocol selection must follow a separate comparison of maintained, audited implementations and an independent security review.

The existing account-level static NaCl key pair is a legacy compatibility mechanism. It must not be silently reinterpreted as a verified device identity.

## 2. Security objectives

- A user's account identity is distinct from each device's cryptographic identity.
- A server response alone cannot prove that a device key belongs to the intended person.
- Key replacement, device addition and device revocation are explicit, authenticated and auditable.
- Message encryption keys are scoped to devices and protocol sessions, not one mutable account-level public-key field.
- A compromised application server should not be able to silently substitute a recipient key without detection under the selected protocol's trust model.
- Private identity/session keys are not uploaded in plaintext or written to ordinary browser localStorage.
- Device loss and account recovery have an explicit, user-understandable security trade-off.
- Existing messages remain available where technically possible, with their legacy protection clearly represented.

## 3. Trust boundaries

| Component | May be trusted for | Must not be assumed to provide |
|---|---|---|
| Authentication service | Account login, session validity, account-level authorization | Proof that a messaging identity key is authentic |
| Device directory | Publishing device metadata and signed public bundles; availability | Authenticity solely because it serves a key |
| Client device | Local key use while uncompromised | Protection after device malware or OS compromise |
| Push service | Wake-up/routing notification | Message confidentiality if content is included |
| Database/backup | Durable ciphertext and public metadata | Plaintext recovery without an explicit user-controlled recovery design |
| User verification | Out-of-band comparison of identity/fingerprint information | Automatic verification merely because both users are logged in |

The precise guarantees depend on the selected protocol, implementation, device platform and threat model. Do not claim protection against a compromised endpoint.

## 4. Proposed domain model

These are logical entities, not final MongoDB schemas. Field names and indexes require protocol selection and implementation review.

### 4.1 MessagingDevice

One record per registered device.

- `deviceId`: opaque stable identifier, not a secret.
- `userId`: owning account.
- `platform`: Android, iOS or Web.
- `deviceLabel`: user-editable descriptive label; avoid collecting unnecessary device fingerprint data.
- `protocolVersion`: negotiated protocol suite/version.
- `identityPublicKey`: public identity material required by the selected protocol.
- `identityKeyFingerprint`: stable display/verification representation derived according to the selected protocol.
- `signedPreKey` and signature, plus one-time prekeys if required by the selected protocol.
- `status`: pending, active, revoked or expired.
- `createdAt`, `lastSeenAt`, `revokedAt`.
- `keyVersion`: monotonically increasing version for that device identity.

Never store device private keys in this record.

### 4.2 AccountMessagingIdentity

Account-level metadata that binds a person/account to a set of devices.

- `userId`
- `identityEpoch`: increments on account-level identity reset or recovery event.
- `activeDeviceCount`
- `directoryVersion`
- `recoveryState`
- `updatedAt`

This record does not replace device-level cryptographic identity. Any account-level signature or device authorization mechanism must be selected with the protocol.

### 4.3 DeviceKeyEvent

Append-only audit history for security-sensitive transitions.

- `eventId`
- `userId`, `deviceId`
- `eventType`: registered, verified, rotated, revoked, expired, recovery-reset or suspicious-change.
- `oldKeyVersion`, `newKeyVersion`
- `actorDeviceId` or approved recovery actor
- `createdAt`
- `reason` and review metadata where appropriate

Do not put private keys, session secrets, plaintext messages or recovery secrets in audit events.

### 4.4 ConversationDeviceEnvelope

Logical delivery record for a device-specific encrypted payload.

- `messageId`
- `recipientUserId`, `recipientDeviceId`
- `protocolVersion`, `sessionReference`
- encrypted payload and protocol-required public header fields
- delivery/read timestamps and state

Exact envelope format is owned by the chosen protocol. The server should not invent or transform cryptographic message formats.

## 5. Device lifecycle

1. **Registration:** after account authentication, the client creates keys locally using the selected protocol library and platform secure storage.
2. **Proof:** the client proves possession of the private identity key using the protocol's supported mechanism. Server-side authentication alone is not sufficient.
3. **Authorization:** a new device is approved by an already trusted device, a separately verified account recovery process, or an explicitly documented first-device enrollment policy.
4. **Publication:** the server stores only public identity material and signed public bundles; private material remains on-device.
5. **Use:** sender clients fetch recipient device bundles, verify their signatures and identity continuity, then establish protocol sessions.
6. **Verification:** users can compare a safety number/fingerprint through an out-of-band channel. Verification status is attached to the identity/key epoch and invalidated on relevant key changes.
7. **Rotation:** keys rotate according to the protocol's lifecycle. The server retains version history and records the event; clients detect unexpected identity changes.
8. **Revocation:** a user or authorised recovery flow revokes a lost device. New messages must no longer target it. Previously downloaded plaintext cannot be remotely erased.
9. **Expiry:** stale prekeys and device records follow protocol-defined expiry and replenishment rules.
10. **Recovery:** identity reset is a high-risk event, visibly announced to contacts, with a clear distinction between restoring account access and restoring old encrypted history.

## 6. Key-change and verification states

The client must not collapse these states into a single “encrypted” label:

- **Unverified:** cryptographic session may exist, but the user has not independently verified the identity.
- **Verified:** the user completed the supported fingerprint/safety-number verification for the current identity epoch.
- **Changed:** the identity key differs from the previously trusted value. Show a blocking warning and require explicit re-verification or a carefully designed recovery path.
- **Revoked:** device must not receive new messages.
- **Unavailable:** no usable verified public bundle is available; explain the limitation rather than silently downgrading.
- **Legacy:** message or conversation uses the previous static-key system and has not been migrated to the new protocol.

A server response, TLS connection, successful login or display-name match must never automatically change Unverified to Verified.

## 7. Multi-device delivery

- A user may have multiple active devices, each with independent cryptographic identity.
- A sender establishes/uses a protocol session for every recipient device that should receive the message.
- If the sender should read their own sent history on other devices, sender-device envelopes must be explicitly designed by the selected protocol.
- Device addition and removal must update the recipient device set and session state.
- The server may queue opaque encrypted envelopes for offline devices.
- The server must not decrypt, re-encrypt or copy one device's ciphertext as if it were valid for another device.
- Device-count changes should be visible to users and included in the security model.

## 8. Recovery policy options

These options require a product/security decision; do not implement an undocumented hybrid.

| Option | Benefit | Cost / limitation |
|---|---|---|
| No key escrow; new identity after device loss | Strong separation from server-held recovery secrets | Old encrypted history may be unrecoverable; contacts must re-verify |
| User-controlled encrypted recovery key/backup | Can restore history on a replacement device | User must protect recovery material; loss means permanent history loss |
| Trusted-device transfer | Convenient for users with another active device | Requires a secure, authenticated transfer protocol and clear lost-device handling |

The backend must not silently escrow private keys or recovery secrets. Account password reset and email OTP do not, by themselves, recover messaging keys.

## 9. API capability groups

Names are illustrative; do not implement these endpoints until protocol selection is complete.

- Device enrollment: create pending device, prove possession, approve device.
- Device directory: list active devices, retrieve signed bundles, replenish public prekeys.
- Device lifecycle: rename, rotate, revoke, expire.
- Verification: retrieve identity fingerprint, record local verification state where appropriate, publish signed identity-change events.
- Message delivery: submit and retrieve opaque per-device envelopes, acknowledge delivery/read state.
- Recovery: initiate recovery, enforce waiting/approval rules, rotate identity epoch and notify contacts.

Authorization rules:
- A user may list their own devices.
- A device may mutate only its own key material, subject to protocol-defined authorisation.
- Cross-account device revocation requires a verified recovery/administrative path.
- Staff/admin roles must not gain access to message plaintext or private keys.
- Every privileged transition must be rate-limited, audited and protected against replay.

## 10. Legacy migration

1. Keep legacy key records and messages intact during the transition.
2. Mark existing conversations/messages as Legacy; do not label them Verified.
3. Register new device identities separately from the legacy account key.
4. New protocol sessions begin only after device enrollment and recipient bundle verification.
5. Do not automatically convert old ciphertext or claim that it gains new protocol guarantees.
6. Provide a tested legacy-history read path while old keys remain available.
7. If a user loses a legacy private key, explain that old history may no longer be decryptable; do not pretend the server can restore it.
8. Remove legacy writes only after compatibility, adoption, backup and rollback criteria are met and an explicit release decision is approved.

## 11. Operational and privacy controls

- Never log private keys, prekey private material, session secrets, plaintext or recovery secrets.
- Redact public-key bundles from general analytics and support logs where not needed.
- Rate-limit enrollment, key lookup, prekey replenishment, rotation and recovery.
- Use idempotency and replay protection for device/key lifecycle commands.
- Alert on unexpected key changes, repeated failed enrollment, unusual device churn and recovery abuse.
- Keep push payloads content-free.
- Define retention for revoked device metadata and security audit events.
- Provide users with a device list, last-used information, revoke action and explanation of consequences.
- Test backup/restore and incident response without exposing real user keys.

## 12. Acceptance criteria before implementation

- Protocol selected from maintained, audited candidates with a documented threat model and independent review.
- Android, iOS and Web platform support and secure storage assumptions verified against the actual library.
- Account-to-device authorization and first-device enrollment policy approved.
- Key-change detection and user verification UX reviewed.
- Device addition, revocation, recovery and multi-device delivery threat-modelled.
- Legacy history compatibility and rollback strategy tested.
- API authorisation, rate limits, audit, replay/idempotency and abuse cases specified.
- Security copy accurately distinguishes encrypted, unverified, verified, legacy and changed states.
- No production data migration or rollout until a staged test environment passes protocol interoperability and security review.

## 13. Open decisions

1. Which maintained protocol implementation supports all target platforms and is actively maintained?
2. Is first-device registration based on a verified institutional account claim, trusted-device approval, or a combination?
3. Which recovery model is acceptable: no escrow, user-controlled encrypted backup, trusted-device transfer, or explicitly selected alternatives?
4. What is the minimum supported browser/device baseline?
5. How long must legacy encrypted history remain readable?
6. Which identity changes require contact re-verification and what notifications are sent?
7. Who owns security review, incident response and key-directory transparency operations?

**Implementation gate:** No custom cryptographic protocol, private-key server storage, silent trust-on-first-use promotion, or browser localStorage workaround. Resolve the open decisions and obtain independent protocol review first.
