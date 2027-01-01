// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // SDK 58's React Compiler lint rules identify legacy patterns across the
    // existing application. Keep them visible as warnings during migration;
    // do not silently disable them or block unrelated compatibility checks.
    // Remediate component-by-component with behavioural tests before raising
    // these rules back to errors.
    rules: {
      'react-hooks/refs': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
  {
    ignores: ['dist/*'],
  },
]);
