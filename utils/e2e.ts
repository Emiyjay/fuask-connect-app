import 'react-native-get-random-values'
import nacl from 'tweetnacl'
import { encodeBase64, decodeBase64, encodeUTF8, decodeUTF8 } from 'tweetnacl-util'
import { getItemAsync, setItemAsync } from './storage'
import api from '../config/api'

const LEGACY_SECRET_KEY_STORE = 'e2e_secret_key'
const LEGACY_PUBLIC_KEY_STORE = 'e2e_public_key'

type KeyPair = { secretKey: string; publicKey: string }

const keyPairPromises = new Map<string, Promise<KeyPair>>()

export class MessagingKeyMismatchError extends Error {
  constructor() {
    super('This account already has a different messaging key registered. Key recovery is required before continuing.')
    this.name = 'MessagingKeyMismatchError'
  }
}

async function getRegisteredOwnPublicKey(userId: string, token: string): Promise<string | null> {
  try {
    const response = await api.get(`/messages/public-key/${encodeURIComponent(userId)}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    const key = response.data?.data?.publicKey
    return typeof key === 'string' && decodeBase64(key).length === nacl.box.publicKeyLength ? key : null
  } catch (error: any) {
    if (error?.response?.status === 404) return null
    throw error
  }
}

function deriveKeyPair(secretKeyB64: string): KeyPair | null {
  try {
    const secretBytes = decodeBase64(secretKeyB64)
    if (secretBytes.length !== nacl.box.secretKeyLength) return null
    const pair = nacl.box.keyPair.fromSecretKey(secretBytes)
    return { secretKey: secretKeyB64, publicKey: encodeBase64(pair.publicKey) }
  } catch {
    return null
  }
}

async function loadOrCreateKeyPair(userId: string, token: string): Promise<KeyPair> {
  const secretStore = `e2e_secret_key:${userId}`
  const publicStore = `e2e_public_key:${userId}`
  const registeredPublicKey = await getRegisteredOwnPublicKey(userId, token)
  const storedSecret = await getItemAsync(secretStore)

  if (storedSecret) {
    const pair = deriveKeyPair(storedSecret)
    if (!pair) throw new Error('Stored messaging key is invalid. Recovery is required.')
    if (registeredPublicKey && registeredPublicKey !== pair.publicKey) {
      throw new MessagingKeyMismatchError()
    }
    await setItemAsync(publicStore, pair.publicKey)
    return pair
  }

  // Migrate the legacy device-wide key only when the backend proves that it
  // belongs to this account. Never assign an unowned legacy key to a new user.
  const legacySecret = await getItemAsync(LEGACY_SECRET_KEY_STORE)
  if (legacySecret && registeredPublicKey) {
    const legacyPair = deriveKeyPair(legacySecret)
    if (legacyPair?.publicKey === registeredPublicKey) {
      await setItemAsync(secretStore, legacyPair.secretKey)
      await setItemAsync(publicStore, legacyPair.publicKey)
      return legacyPair
    }
  }

  // An existing server key with no matching local private key must not be
  // overwritten: doing so would make previously encrypted messages unreadable.
  if (registeredPublicKey) throw new MessagingKeyMismatchError()

  const generated = nacl.box.keyPair()
  const next = {
    secretKey: encodeBase64(generated.secretKey),
    publicKey: encodeBase64(generated.publicKey)
  }
  await setItemAsync(secretStore, next.secretKey)
  await setItemAsync(publicStore, next.publicKey)
  return next
}

export function getOrCreateKeyPair(userId: string, token: string): Promise<KeyPair> {
  if (!userId || !token) return Promise.reject(new Error('Authenticated user and token are required for messaging keys.'))
  const existing = keyPairPromises.get(userId)
  if (existing) return existing
  const pending = loadOrCreateKeyPair(userId, token).catch(error => {
    keyPairPromises.delete(userId)
    throw error
  })
  keyPairPromises.set(userId, pending)
  return pending
}

export async function ensureKeysRegistered(token: string, userId: string) {
  const { publicKey } = await getOrCreateKeyPair(userId, token)
  const registeredPublicKey = await getRegisteredOwnPublicKey(userId, token)
  if (registeredPublicKey && registeredPublicKey !== publicKey) {
    throw new MessagingKeyMismatchError()
  }
  if (!registeredPublicKey) {
    await api.put('/messages/public-key', { publicKey }, { headers: { Authorization: `Bearer ${token}` } })
  }
}

export async function getTheirPublicKey(userId: string, token: string) {
  // Do not cache public keys indefinitely: users may rotate or replace their
  // messaging key, and stale keys would make new messages undecryptable.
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

  return key
}

export function encryptForBoth(plaintext: string, theirPublicKeyB64: string, myPublicKeyB64: string, mySecretKeyB64: string) {
  if (typeof plaintext !== 'string' || !plaintext.length) {
    throw new Error('Message text must be a non-empty string')
  }

  let theirPublicKey: Uint8Array
  let myPublicKey: Uint8Array
  let mySecretKey: Uint8Array
  try {
    theirPublicKey = decodeBase64(theirPublicKeyB64)
    myPublicKey = decodeBase64(myPublicKeyB64)
    mySecretKey = decodeBase64(mySecretKeyB64)
  } catch {
    throw new Error('Invalid messaging key encoding')
  }

  if (theirPublicKey.length !== nacl.box.publicKeyLength ||
      myPublicKey.length !== nacl.box.publicKeyLength ||
      mySecretKey.length !== nacl.box.secretKeyLength) {
    throw new Error('Invalid messaging key length')
  }

  // The sender envelope must use the public key derived from this secret key.
  // Otherwise the sender cannot open their own copy of the message.
  const derivedMyPublicKey = nacl.box.keyPair.fromSecretKey(mySecretKey).publicKey
  if (derivedMyPublicKey.some((byte, index) => byte !== myPublicKey[index])) {
    throw new Error('Sender public and secret messaging keys do not match')
  }

  const messageBytes = decodeUTF8(plaintext)
  const receiverNonce = nacl.randomBytes(nacl.box.nonceLength)
  const senderNonce = nacl.randomBytes(nacl.box.nonceLength)
  const ciphertext = nacl.box(messageBytes, receiverNonce, theirPublicKey, mySecretKey)
  const senderCiphertext = nacl.box(messageBytes, senderNonce, myPublicKey, mySecretKey)
  return {
    ciphertext: encodeBase64(ciphertext),
    nonce: encodeBase64(receiverNonce),
    senderCiphertext: encodeBase64(senderCiphertext),
    senderNonce: encodeBase64(senderNonce)
  }
}

export function decryptMessage(ciphertextB64: string, nonceB64: string, theirPublicKeyB64: string, mySecretKeyB64: string) {
  try {
    const ciphertext = decodeBase64(ciphertextB64)
    const nonce = decodeBase64(nonceB64)
    const theirPublicKey = decodeBase64(theirPublicKeyB64)
    const mySecretKey = decodeBase64(mySecretKeyB64)
    if (nonce.length !== nacl.box.nonceLength ||
        theirPublicKey.length !== nacl.box.publicKeyLength ||
        mySecretKey.length !== nacl.box.secretKeyLength ||
        ciphertext.length < nacl.box.overheadLength) return null
    const opened = nacl.box.open(ciphertext, nonce, theirPublicKey, mySecretKey)
    return opened ? encodeUTF8(opened) : null
  } catch {
    return null
  }
}

export function encryptBytesForBoth(bytes: Uint8Array, theirPublicKeyB64: string, myPublicKeyB64: string, mySecretKeyB64: string) {
  const theirPublicKey = decodeBase64(theirPublicKeyB64)
  const myPublicKey = decodeBase64(myPublicKeyB64)
  const mySecretKey = decodeBase64(mySecretKeyB64)
  if (theirPublicKey.length !== nacl.box.publicKeyLength ||
      myPublicKey.length !== nacl.box.publicKeyLength ||
      mySecretKey.length !== nacl.box.secretKeyLength ||
      !(bytes instanceof Uint8Array) || bytes.length < 1) {
    throw new Error('Invalid encryption input')
  }

  const derivedMyPublicKey = nacl.box.keyPair.fromSecretKey(mySecretKey).publicKey
  if (derivedMyPublicKey.some((byte, index) => byte !== myPublicKey[index])) {
    throw new Error('Sender public and secret messaging keys do not match')
  }

  const nonce = nacl.randomBytes(nacl.box.nonceLength)
  const senderNonce = nacl.randomBytes(nacl.box.nonceLength)
  return {
    ciphertext: encodeBase64(nacl.box(bytes, nonce, theirPublicKey, mySecretKey)),
    nonce: encodeBase64(nonce),
    senderCiphertext: encodeBase64(nacl.box(bytes, senderNonce, myPublicKey, mySecretKey)),
    senderNonce: encodeBase64(senderNonce)
  }
}

export function decryptBytes(ciphertextB64: string, nonceB64: string, theirPublicKeyB64: string, mySecretKeyB64: string): Uint8Array | null {
  try {
    const ciphertext = decodeBase64(ciphertextB64)
    const nonce = decodeBase64(nonceB64)
    const theirPublicKey = decodeBase64(theirPublicKeyB64)
    const mySecretKey = decodeBase64(mySecretKeyB64)
    if (nonce.length !== nacl.box.nonceLength ||
        theirPublicKey.length !== nacl.box.publicKeyLength ||
        mySecretKey.length !== nacl.box.secretKeyLength ||
        ciphertext.length < nacl.box.overheadLength) return null
    return nacl.box.open(ciphertext, nonce, theirPublicKey, mySecretKey)
  } catch {
    return null
  }
}
