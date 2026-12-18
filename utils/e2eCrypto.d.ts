import type { PublicDeviceKey } from './e2e'

export function encryptForDevice(plaintext: string, recipientPublicKey: string, senderSecretKey: string): { nonce: string; ciphertext: string }
export function decryptMessage(ciphertextB64: string, nonceB64: string, theirPublicKeyB64: string, mySecretKeyB64: string): string | null
export function decryptV2Envelope(
  message: {
    senderId: string
    senderDeviceId: string
    senderKeyFingerprint: string
    envelopes: Array<{ deviceId: string; keyFingerprint: string; nonce: string; ciphertext: string }>
  },
  myDeviceId: string,
  myDeviceFingerprint: string,
  mySecretKey: string,
  senderDeviceKeys: PublicDeviceKey[]
): string | null
