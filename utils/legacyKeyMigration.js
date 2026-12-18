function getLegacyKeyMigrationAction(serverLegacyPublicKey) {
  return typeof serverLegacyPublicKey === 'string' && serverLegacyPublicKey.trim().length > 0
    ? 'require-recovery'
    : 'create-new'
}

module.exports = { getLegacyKeyMigrationAction }
