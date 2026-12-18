const test = require('node:test')
const assert = require('node:assert/strict')
const nacl = require('tweetnacl')
const { encodeBase64 } = require('tweetnacl-util')
const { encryptForDevice, decryptMessage, decryptV2Envelope } = require('./e2eCrypto')

function keyPair(seedByte) {
  return nacl.box.keyPair.fromSecretKey(new Uint8Array(32).fill(seedByte))
}

function fingerprint(byte) {
  return byte.toString(16).padStart(2, '0').repeat(32)
}

test('NaCl device envelopes encrypt and decrypt independently for sender and recipient devices', () => {
  const sender = keyPair(1)
  const senderOther = keyPair(2)
  const recipient = keyPair(3)
  const plaintext = 'FUASK Connect secure message — test vector 01'
  const senderEnvelope = encryptForDevice(plaintext, encodeBase64(sender.publicKey), encodeBase64(sender.secretKey))
  const recipientEnvelope = encryptForDevice(plaintext, encodeBase64(recipient.publicKey), encodeBase64(sender.secretKey))

  assert.equal(decryptMessage(senderEnvelope.ciphertext, senderEnvelope.nonce, encodeBase64(sender.publicKey), encodeBase64(sender.secretKey)), plaintext)
  assert.equal(decryptMessage(recipientEnvelope.ciphertext, recipientEnvelope.nonce, encodeBase64(sender.publicKey), encodeBase64(recipient.secretKey)), plaintext)
  assert.equal(decryptMessage(recipientEnvelope.ciphertext, recipientEnvelope.nonce, encodeBase64(senderOther.publicKey), encodeBase64(recipient.secretKey)), null)
})

test('v2 decrypt binds both the local recipient envelope and sender device fingerprint', () => {
  const sender = keyPair(4)
  const recipient = keyPair(5)
  const plaintext = 'Message bound to registered device identities'
  const encrypted = encryptForDevice(plaintext, encodeBase64(recipient.publicKey), encodeBase64(sender.secretKey))
  const message = {
    senderId: 'sender-account',
    senderDeviceId: 'sender_device_identifier',
    senderKeyFingerprint: fingerprint(4),
    envelopes: [{
      deviceId: 'recipient_device_identifier',
      keyFingerprint: fingerprint(5),
      nonce: encrypted.nonce,
      ciphertext: encrypted.ciphertext
    }]
  }
  const senderDirectory = [{
    deviceId: message.senderDeviceId,
    protocol: 'nacl-box-v1',
    publicKey: encodeBase64(sender.publicKey),
    fingerprint: fingerprint(4)
  }]

  assert.equal(decryptV2Envelope(message, 'recipient_device_identifier', fingerprint(5), encodeBase64(recipient.secretKey), senderDirectory), plaintext)
  assert.equal(decryptV2Envelope(message, 'recipient_device_identifier', fingerprint(9), encodeBase64(recipient.secretKey), senderDirectory), null)
  assert.equal(decryptV2Envelope({ ...message, senderKeyFingerprint: fingerprint(8) }, 'recipient_device_identifier', fingerprint(5), encodeBase64(recipient.secretKey), senderDirectory), null)
  assert.equal(decryptV2Envelope(message, 'unknown_device_identifier', fingerprint(5), encodeBase64(recipient.secretKey), senderDirectory), null)
  assert.equal(decryptV2Envelope(message, 'recipient_device_identifier', fingerprint(5), encodeBase64(recipient.secretKey), []), null)

  assert.equal(decryptV2Envelope(
    { ...message, senderDeviceId: 'different_sender_device' },
    'recipient_device_identifier',
    fingerprint(5),
    encodeBase64(recipient.secretKey),
    senderDirectory
  ), null)
  assert.equal(decryptV2Envelope(
    message,
    'recipient_device_identifier',
    fingerprint(5),
    encodeBase64(recipient.secretKey),
    [{ ...senderDirectory[0], protocol: 'unsupported-protocol' }]
  ), null)
  assert.equal(decryptV2Envelope(
    { ...message, senderKeyFingerprint: 'not-a-fingerprint' },
    'recipient_device_identifier',
    fingerprint(5),
    encodeBase64(recipient.secretKey),
    senderDirectory
  ), null)

  const tampered = { ...message, envelopes: [{ ...message.envelopes[0], ciphertext: encrypted.ciphertext.slice(0, -4) + 'AAAA' }] }
  assert.equal(decryptV2Envelope(tampered, 'recipient_device_identifier', fingerprint(5), encodeBase64(recipient.secretKey), senderDirectory), null)
})

test('legacy v1 box decryption remains compatible', () => {
  const sender = keyPair(6)
  const recipient = keyPair(7)
  const plaintext = 'Legacy message compatibility'
  const encrypted = encryptForDevice(plaintext, encodeBase64(recipient.publicKey), encodeBase64(sender.secretKey))
  assert.equal(decryptMessage(encrypted.ciphertext, encrypted.nonce, encodeBase64(sender.publicKey), encodeBase64(recipient.secretKey)), plaintext)
})
