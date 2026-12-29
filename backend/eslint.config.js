const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
    js.configs.recommended,
    {
        files: ['**/*.js'],
        languageOptions: { sourceType: 'commonjs', globals: globals.node },
        // Express recognises error handlers by their four arguments
        rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^(req|res|next)$' }] }
    },
    { files: ['tests/**/*.js'], languageOptions: { globals: globals.jest } }
];
