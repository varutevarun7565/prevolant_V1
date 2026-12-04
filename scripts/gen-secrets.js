'use strict';
const crypto = require('node:crypto');
const fs = require('node:fs');

const secrets = `ADMIN_PATH=/portal-${crypto.randomBytes(18).toString('base64url')}
SESSION_SECRET=${crypto.randomBytes(48).toString('base64url')}
DATA_ENCRYPTION_KEYS=1:${crypto.randomBytes(32).toString('base64')}
DATA_KEY_CURRENT=1`;

if (process.argv.includes('--local')) {
  const env = `NODE_ENV=development
PORT=3000
SITE_URL=http://localhost:3000
DB_PATH=./data/prevolant.db
UPLOAD_DIR=./data/uploads
TRUST_PROXY=0
${secrets}
`;
  try {
    fs.writeFileSync('.env', env, { flag: 'wx', mode: 0o600 });
    console.log('Created .env with local SQLite storage and fresh secrets.');
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    console.error('.env already exists. Use your existing settings or move a copy to a safe location before generating new local settings.');
    process.exitCode = 1;
  }
} else {
  console.log('# Paste these into your host environment settings and keep them private.\n' + secrets);
}
