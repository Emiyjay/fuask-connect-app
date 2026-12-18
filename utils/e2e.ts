import 'react-native-get-random-values'
import nacl from 'tweetnacl'
import { encodeBase64, decodeBase64, encodeUTF8, decodeUTF8 } from 'tweetnacl-util'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'
import { authStorage } from './authStorage'
import api from '../config/api'

const SECRET_KEY_STORE = 'e2e_secret_key'
const PUBLIC_KEY_STORE = 'e2e_public_key'
const DEVICE_ID_STORE = 'e2e_device_id'
const publicKeyCache: Record<string, string> = {}
const keyPairPromises: Record<string, Promise<{ secretKey: string; publicKey: string }>> = {}
const deviceIdPromises: Record<string, Promise<string>> = {}

function accountKey(userId: string, suffix: string) {
  if (!/^[a-fA-F0-9]{24}$/.test(userId)) {
    throw new Error('A valid authenticated account ID is required for device key storage.')
  }
  return `fuask_e2e_${userId.toLowerCase()}_${suffix}`
}

async function createOrLoadKeyPair(userId: string, token?: string | null) {
  if (Platform.OS === 'web') {
    throw new Error('End-to-end messaging is not enabled in this browser yet. Your private key has not been stored in browser storage.')
  }
  const secretStoreKey = accountKey(userId, 'secret_key')
  const publicStoreKey = accountKey(userId, 'public_key')
  const secretKey = await SecureStore.getItemAsync(secretStoreKey)
  const publicKey = await SecureStore.getItemAsync(publicStoreKey)
  if (secretKey && publicKey) return { secretKey, publicKey }
  if (secretKey || publicKey) {
    throw new Error('This account has incomplete secure messaging key storage. Existing key material was preserved; use verified recovery before continuing.')
  }

  // Migrate the old app-wide key only when the server confirms it belongs to
  // this account. Never reuse one account's private key for another login.
  let serverLegacyPublicKey: string | null = null
  try {
    const response = await api.get(`/messages/public-key/${encodeURIComponent(userId)}`, {
      headers: await authStorage.getAuthHeaders(token)
    })
    serverLegacyPublicKey = response.data?.data?.publicKey || null
  } catch (error: any) {
    if (error?.response?.status !== 404) throw error
  }

  const legacySecret = await SecureStore.getItemAsync(SECRET_KEY_STORE)
  const legacyPublic = await SecureStore.getItemAsync(PUBLIC_KEY_STORE)
  if (serverLegacyPublicKey) {
    if (!legacySecret || !legacyPublic || serverLegacyPublicKey !== legacyPublic) {
      throw new Error('This account has an existing server-registered messaging key, but its matching local private key could not be verified. Existing history and key material were preserved; restore the original device backup or complete verified recovery before creating a replacement key.')
    }
    await SecureStore.setItemAsync(secretStoreKey, legacySecret)
    await SecureStore.setItemAsync(publicStoreKey, legacyPublic)
    return { secretKey: legacySecret, publicKey: legacyPublic }
  }

  const pair = nacl.box.keyPair()
  const next = { secretKey: encodeBase64(pair.secretKey), publicKey: encodeBase64(pair.publicKey) }
  await SecureStore.setItemAsync(secretStoreKey, next.secretKey)
  await SecureStore.setItemAsync(publicStoreKey, next.publicKey)
  return next
}

export function getOrCreateKeyPair(userId: string, token?: string | null) {
  const key = userId.toLowerCase()
  if (!keyPairPromises[key]) {
    keyPairPromises[key] = createOrLoadKeyPair(userId, token).catch(error => {
      delete keyPairPromises[key]
      throw error
    })
  }
  return keyPairPromises[key]
}

async function createOrLoadDeviceId(userId: string) {
  if (Platform.OS === 'web') {
    throw new Error('Browser device identity is unavailable until the WebCrypto/IndexedDB adapter is approved.')
  }
  const storeKey = accountKey(userId, 'device_id')
  const existing = await SecureStore.getItemAsync(storeKey)
  if (existing && /^[A-Za-z0-9_-]{16,128}$/.test(existing)) return existing
  if (existing) {
    throw new Error('Stored device identity is invalid. It was preserved for recovery instead of being overwritten.')
  }
  const bytes = nacl.randomBytes(24)
  const deviceId = encodeBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
  await SecureStore.setItemAsync(storeKey, deviceId)
  return deviceId
}

export function getOrCreateDeviceId(userId: string) {
  const key = userId.toLowerCase()
  if (!deviceIdPromises[key]) {
    deviceIdPromises[key] = createOrLoadDeviceId(userId).catch(error => {
      delete deviceIdPromises[key]
      throw error
    })
  }
  return deviceIdPromises[key]
}

export async function ensureKeysRegistered(token: string | null | undefined, userId: string) {
  if (Platform.OS === 'web') {
    throw new Error('Browser device registration is disabled until secure browser key storage is implemented.')
  }
  const { publicKey } = await getOrCreateKeyPair(userId, token)
  const deviceId = await getOrCreateDeviceId(userId)
  const headers = await authStorage.getAuthHeaders(token)

  // Preserve the legacy v1 key without overwriting it. A 409 means this
  // installation has a different key from the account's historical v1 key;
  // v2 device registration can proceed without destroying that history.
  try {
    await api.put('/messages/public-key', { publicKey }, { headers })
  } catch (error: any) {
    if (error?.response?.status !== 409) throw error
  }
  const registered = await api.get('/messages/device-keys', { headers })
  const existing = (registered.data?.data || []).find((key: PublicDeviceKey) => key.deviceId === deviceId)
  if (existing) {
    if (existing.status !== 'active') {
      throw new Error('This device key has been revoked and cannot be reactivated. Register a new installation through the verified recovery process.')
    }
    if (existing.publicKey !== publicKey) {
      throw new Error('The server has a different key for this device identity. Key replacement is blocked pending verified recovery.')
    }
  } else {
    await api.post('/messages/device-keys', {
      deviceId,
      protocol: 'nacl-box-v1',
      publicKey,
      label: Platform.OS === 'ios' ? 'iOS device' : 'Android device'
    }, { headers })
  }
  return { deviceId, publicKey }
}

export type PublicDeviceKey = {
  deviceId: string
  protocol: 'nacl-box-v1'
  publicKey: string
  fingerprint: string
  status?: 'active' | 'revoked'
}

export type DeviceKeySet = {
  revision: number
  data: PublicDeviceKey[]
}

export async function getDeviceKeySet(userId: string | null, token?: string | null, includeRevoked = false): Promise<DeviceKeySet> {
  const path = userId
    ? `/messages/device-keys/user/${encodeURIComponent(userId)}${includeRevoked ? '?includeRevoked=true' : ''}`
    : '/messages/device-keys'
  const response = await api.get(path, { headers: await authStorage.getAuthHeaders(token) })
  const revision = response.data?.revision
  const data = response.data?.data
  if (!Number.isSafeInteger(revision) || revision < 0 || !Array.isArray(data)) {
    throw new Error('The server returned an invalid device-key set.')
  }
  return { revision, data }
}

function encryptForDevice(plaintext: string, recipientPublicKey: string, senderSecretKey: string) {
  const nonce = nacl.randomBytes(nacl.box.nonceLength)
  const ciphertext = nacl.box(
    decodeUTF8(plaintext),
    nonce,
    decodeBase64(recipientPublicKey),
    decodeBase64(senderSecretKey)
  )
  return { nonce: encodeBase64(nonce), ciphertext: encodeBase64(ciphertext) }
}

export async function createV2MessagePayload(
  receiverId: string,
  plaintext: string,
  token: string | null | undefined,
  senderUserId: string
) {
  if (Platform.OS === 'web') {
    throw new Error('Browser v2 messaging is disabled until its WebCrypto/IndexedDB adapter is implemented.')
  }
  const identity = await ensureKeysRegistered(token, senderUserId)
  const pair = await getOrCreateKeyPair(senderUserId, token)
  const [senderSet, recipientSet] = await Promise.all([
    getDeviceKeySet(null, token),
    getDeviceKeySet(receiverId, token)
  ])
  if (!senderSet.data.length || !recipientSet.data.length) {
    throw new Error('Both accounts need an active registered device before secure messaging can begin.')
  }
  const activeSenderKeys = senderSet.data.filter(key => key.status === 'active')
  const senderDevice = activeSenderKeys.find(key => key.deviceId === identity.deviceId)
  if (!senderDevice || senderDevice.publicKey !== pair.publicKey) {
    throw new Error('This installation is not an active registered messaging device.')
  }
  const keys = [...activeSenderKeys, ...recipientSet.data]
  if (keys.length > 20) {
    throw new Error('This conversation has more than 20 active devices. Contact support before sending.')
  }
  const seen = new Set<string>()
  const envelopes = keys.map(key => {
    if (seen.has(key.deviceId)) throw new Error('A device identifier collision was detected. Sending was stopped.')
    seen.add(key.deviceId)
    const encrypted = encryptForDevice(plaintext, key.publicKey, pair.secretKey)
    return {
      deviceId: key.deviceId,
      keyFingerprint: key.fingerprint,
      nonce: encrypted.nonce,
      ciphertext: encrypted.ciphertext
    }
  })
  return {
    encryptionVersion: 2,
    protocol: 'nacl-box-v1',
    receiverId,
    senderDeviceId: identity.deviceId,
    senderKeyFingerprint: senderDevice.fingerprint,
    senderDeviceKeySetVersion: senderSet.revision,
    recipientDeviceKeySetVersion: recipientSet.revision,
    envelopes
  }
}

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
) {
  const envelope = message.envelopes?.find(item => item.deviceId === myDeviceId)
  if (!envelope || envelope.keyFingerprint !== myDeviceFingerprint) return null
  if (!/^[a-f0-9]{64}$/.test(message.senderKeyFingerprint)) return null

  // Envelope fingerprint identifies the recipient key; the message-level
  // sender fingerprint independently identifies the sender's encryption key.
  const senderKey = senderDeviceKeys.find(key =>
    key.deviceId === message.senderDeviceId &&
    key.protocol === 'nacl-box-v1' &&
    key.fingerprint === message.senderKeyFingerprint
  )
  if (!senderKey) return null
  return decryptMessage(envelope.ciphertext, envelope.nonce, senderKey.publicKey, mySecretKey)
}

export async function getTheirPublicKey(userId: string, token?: string | null) {
  if (publicKeyCache[userId]) return publicKeyCache[userId]
  const res = await api.get(`/messages/public-key/${userId}`, { headers: await authStorage.getAuthHeaders(token) })
  const key = res.data?.data?.publicKey
  if (key) publicKeyCache[userId] = key
  return key || null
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
