import 'react-native-get-random-values'
import { Platform } from 'react-native'
import nacl from 'tweetnacl'
import { encodeBase64, decodeBase64, encodeUTF8, decodeUTF8 } from 'tweetnacl-util'
import * as SecureStore from 'expo-secure-store'
import api from '../config/api'

const SECRET_KEY_STORE = 'e2e_secret_key'
const PUBLIC_KEY_STORE = 'e2e_public_key'

// Browser messaging remains disabled until the reviewed WebCrypto/IndexedDB
// adapter is implemented. Never persist raw private keys in Web Storage.
async function getStoredKey(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    throw new Error('Browser end-to-end messaging is not enabled. No browser private key was read or created.')
  }
  return SecureStore.getItemAsync(key)
}

async function setStoredKey(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    throw new Error('Browser end-to-end messaging is not enabled. Private keys cannot be stored in browser Web Storage.')
  }
  await SecureStore.setItemAsync(key, value)
}

export async function getOrCreateKeyPair(): Promise<{ publicKey: string; secretKey: string }> {
  const existingSecret = await getStoredKey(SECRET_KEY_STORE)
  const existingPublic = await getStoredKey(PUBLIC_KEY_STORE)

  if (existingSecret && existingPublic) {
    return { publicKey: existingPublic, secretKey: existingSecret }
  }

  // Do not silently replace a partially present key pair. It may be needed
  // to decrypt historical messages and must be handled by an explicit recovery flow.
  if (existingSecret || existingPublic) {
    throw new Error('The stored messaging key pair is incomplete. Key recovery is required; existing key material was not changed.')
  }

  const keyPair = nacl.box.keyPair()
  const publicKey = encodeBase64(keyPair.publicKey)
  const secretKey = encodeBase64(keyPair.secretKey)

  await setStoredKey(SECRET_KEY_STORE, secretKey)
  await setStoredKey(PUBLIC_KEY_STORE, publicKey)

  return { publicKey, secretKey }
}

export async function ensureKeysRegistered(token: string) {
  const { publicKey } = await getOrCreateKeyPair()
  try {
    await api.put('/messages/public-key', { publicKey }, { headers: { Authorization: `Bearer ${token}` } })
  } catch {
    // Non-fatal — registration failure is surfaced by subsequent key lookup/send.
  }
}

const publicKeyCache: Record<string, string> = {}

export async function getTheirPublicKey(userId: string, token: string): Promise<string | null> {
  if (publicKeyCache[userId]) return publicKeyCache[userId]
  try {
    const res = await api.get(`/messages/public-key/${userId}`, { headers: { Authorization: `Bearer ${token}` } })
    const key = res.data?.data?.publicKey || res.data?.publicKey
    if (key) publicKeyCache[userId] = key
    return key || null
  } catch {
    return null
  }
}

export function encryptMessage(plaintext: string, theirPublicKeyB64: string, mySecretKeyB64: string) {
  const nonce = nacl.randomBytes(nacl.box.nonceLength)
  const encrypted = nacl.box(decodeUTF8(plaintext), nonce, decodeBase64(theirPublicKeyB64), decodeBase64(mySecretKeyB64))
  return { ciphertext: encodeBase64(encrypted), nonce: encodeBase64(nonce) }
}

export function decryptMessage(ciphertextB64: string, nonceB64: string, theirPublicKeyB64: string, mySecretKeyB64: string): string | null {
  try {
    const decrypted = nacl.box.open(
      decodeBase64(ciphertextB64),
      decodeBase64(nonceB64),
      decodeBase64(theirPublicKeyB64),
      decodeBase64(mySecretKeyB64)
    )
    return decrypted ? encodeUTF8(decrypted) : null
  } catch {
    return null
  }
}
