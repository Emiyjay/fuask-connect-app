const nacl = require('tweetnacl')
const { encodeBase64, decodeBase64, encodeUTF8, decodeUTF8 } = require('tweetnacl-util')

function encryptForDevice(plaintext, recipientPublicKey, senderSecretKey) {
  const nonce = nacl.randomBytes(nacl.box.nonceLength)
  const ciphertext = nacl.box(
    decodeUTF8(plaintext),
    nonce,
    decodeBase64(recipientPublicKey),
    decodeBase64(senderSecretKey)
  )
  return { nonce: encodeBase64(nonce), ciphertext: encodeBase64(ciphertext) }
}

function decryptMessage(ciphertextB64, nonceB64, theirPublicKeyB64, mySecretKeyB64) {
  try {
    const opened = nacl.box.open(
      decodeBase64(ciphertextB64),
      decodeBase64(nonceB64),
      decodeBase64(theirPublicKeyB64),
      decodeBase64(mySecretKeyB64)
    )
    return opened ? encodeUTF8(opened) : null
  } catch {
    return null
  }
}

function decryptV2Envelope(message, myDeviceId, myDeviceFingerprint, mySecretKey, senderDeviceKeys) {
  const envelope = message.envelopes?.find(item => item.deviceId === myDeviceId)
  if (!envelope || envelope.keyFingerprint !== myDeviceFingerprint) return null
  if (!/^[a-f0-9]{64}$/.test(message.senderKeyFingerprint)) return null
  const senderKey = senderDeviceKeys.find(key =>
    key.deviceId === message.senderDeviceId &&
    key.protocol === 'nacl-box-v1' &&
    key.fingerprint === message.senderKeyFingerprint
  )
  if (!senderKey) return null
  return decryptMessage(envelope.ciphertext, envelope.nonce, senderKey.publicKey, mySecretKey)
}

module.exports = { encryptForDevice, decryptMessage, decryptV2Envelope }
