const test = require('node:test')
const assert = require('node:assert/strict')
const { getLegacyKeyMigrationAction } = require('./legacyKeyMigration')

test('legacy account key requires verified recovery and is never silently copied', () => {
  for (const value of ['registered-public-key', '  registered-public-key  ']) {
    assert.equal(getLegacyKeyMigrationAction(value), 'require-recovery')
  }
})

test('new account without a legacy server key may create a new device key', () => {
  for (const value of [null, undefined, '']) {
    assert.equal(getLegacyKeyMigrationAction(value), 'create-new')
  }
})
