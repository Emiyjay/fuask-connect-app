import 'react-native-get-random-values'
import nacl from 'tweetnacl'
import { encodeBase64, decodeBase64, encodeUTF8, decodeUTF8 } from 'tweetnacl-util'
import { getItemAsync, setItemAsync } from './storage'
import api from '../config/api'

const SECRET_KEY_STORE = 'e2e_secret_key'
const PUBLIC_KEY_STORE = 'e2e_public_key'
const publicKeyCache = new Map<string, string>()

type KeyPair = { secretKey: string; publicKey: string }

let keyPairPromise: Promise<KeyPair> | null = null

async function loadOrCreateKeyPair(): Promise<KeyPair> {
  const storedSecretKey = await getItemAsync(SECRET_KEY_STORE)

  if (storedSecretKey) {
    try {
      const secretBytes = decodeBase64(storedSecretKey)
      if (secretBytes.length === nacl.box.secretKeyLength) {
        // Derive the public key from the private key so a stale or partially
        // written public-key value can never be paired with the wrong secret.
        const pair = nacl.box.keyPair.fromSecretKey(secretBytes)
        const publicKey = encodeBase64(pair.publicKey)
        const storedPublicKey = await getItemAsync(PUBLIC_KEY_STORE)
        if (storedPublicKey !== publicKey) {
          await setItemAsync(PUBLIC_KEY_STORE, publicKey)
        }
        return { secretKey: storedSecretKey, publicKey }
      }
    } catch {
      // Invalid or corrupt stored key material is replaced below.
    }
  }

  const pair = nacl.box.keyPair()
  const next = {
    secretKey: encodeBase64(pair.secretKey),
    publicKey: encodeBase64(pair.publicKey)
  }

  // Write the secret first. If the second write fails, the next call can
  // derive and repair the public key from this secret.
  await setItemAsync(SECRET_KEY_STORE, next.secretKey)
  await setItemAsync(PUBLIC_KEY_STORE, next.publicKey)
  return next
}

export function getOrCreateKeyPair(): Promise<KeyPair> {
  if (!keyPairPromise) {
    keyPairPromise = loadOrCreateKeyPair().catch(error => {
      keyPairPromise = null
      throw error
    })
  }
  return keyPairPromise
}

export async function ensureKeysRegistered(token: string) {
  const { publicKey } = await getOrCreateKeyPair()
  await api.put('/messages/public-key', { publicKey }, { headers: { Authorization: `Bearer ${token}` } })
}

export async function getTheirPublicKey(userId: string, token: string) {
  const cached = publicKeyCache.get(userId)
  if (cached) return cached

  const res = await api.get(`/messages/public-key/${encodeURIComponent(userId)}`, {
    headers: { Authorization: `Bearer ${token}` }
  })
  const key = res.data?.data?.publicKey
  if (typeof key !== 'string') return null

  try {
    if (decodeBase64(key).length !== nacl.box.publicKeyLength) return null
  } catch {
    return null
  }

  publicKeyCache.set(userId, key)
  return key
}

export function encryptForBoth(plaintext: string, theirPublicKeyB64: string, myPublicKeyB64: string, mySecretKeyB64: string) {
  const messageBytes = decodeUTF8(plaintext)
  const receiverNonce = nacl.randomBytes(nacl.box.nonceLength)
  const senderNonce = nacl.randomBytes(nacl.box.nonceLength)
  const ciphertext = nacl.box(messageBytes, receiverNonce, decodeBase64(theirPublicKeyB64), decodeBase64(mySecretKeyB64))
  const senderCiphertext = nacl.box(messageBytes, senderNonce, decodeBase64(myPublicKeyB64), decodeBase64(mySecretKeyB64))
  return {
    ciphertext: encodeBase64(ciphertext),
    nonce: encodeBase64(receiverNonce),
    senderCiphertext: encodeBase64(senderCiphertext),
    senderNonce: encodeBase64(senderNonce)
  }
}

export function decryptMessage(ciphertextB64: string, nonceB64: string, theirPublicKeyB64: string, mySecretKeyB64: string) {
  try {
    const opened = nacl.box.open(decodeBase64(ciphertextB64), decodeBase64(nonceB64), decodeBase64(theirPublicKeyB64), decodeBase64(mySecretKeyB64))
    return opened ? encodeUTF8(opened) : null
  } catch {
    return null
  }
}
