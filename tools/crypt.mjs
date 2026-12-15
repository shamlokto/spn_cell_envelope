#!/usr/bin/env node
// Encrypt / decrypt the wiki's data payload.
//
//   node tools/crypt.mjs lock      data/core.json -> data/core.enc.json
//   node tools/crypt.mjs unlock    data/core.enc.json -> data/core.json
//
// The password comes from $WIKI_PASSWORD, or falls back to the project default.
// It is normalized the same way the browser normalizes it (trimmed, lowercased,
// all whitespace removed), so "The Fundamentals" and "thefundamentals" agree.
//
// The payload is a self-describing JSON envelope with base64 fields, rather than
// a raw binary blob: static hosts serve .json everywhere, where an unfamiliar
// extension can come back as 415 Unsupported Media Type. Base64 costs a third
// more bytes on a 56 kB file, which is not worth a portability problem.
//
//   { v, cipher, kdf, hash, iterations, compression, salt, iv, data }
//
// data = AES-256-GCM ciphertext || 16-byte auth tag, over gzip of the JSON.

import { gzipSync, gunzipSync } from 'node:zlib';
import { readFileSync, writeFileSync } from 'node:fs';
import { pbkdf2Sync, randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';

const ITERATIONS = 250000;
const DEFAULT_PASSWORD = 'the fundamentals';

const normalize = (s) => s.trim().toLowerCase().replace(/\s+/g, '');
const keyFrom = (password, salt) =>
  pbkdf2Sync(normalize(password), salt, ITERATIONS, 32, 'sha256');

function lock(inPath, outPath, password) {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyFrom(password, salt), iv);
  const body = Buffer.concat([
    cipher.update(gzipSync(readFileSync(inPath), { level: 9 })),
    cipher.final(),
    cipher.getAuthTag(),
  ]);
  const envelope = {
    v: 1,
    cipher: 'AES-256-GCM',
    kdf: 'PBKDF2',
    hash: 'SHA-256',
    iterations: ITERATIONS,
    compression: 'gzip',
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    data: body.toString('base64'),
  };
  writeFileSync(outPath, JSON.stringify(envelope));
  return body.toString('base64').length;
}

function unlock(inPath, outPath, password) {
  const env = JSON.parse(readFileSync(inPath, 'utf8'));
  if (env.v !== 1) throw new Error(`unknown envelope version ${env.v}`);
  const body = Buffer.from(env.data, 'base64');
  const decipher = createDecipheriv(
    'aes-256-gcm',
    pbkdf2Sync(normalize(password), Buffer.from(env.salt, 'base64'), env.iterations, 32, 'sha256'),
    Buffer.from(env.iv, 'base64'),
  );
  decipher.setAuthTag(body.subarray(body.length - 16));
  const json = gunzipSync(Buffer.concat([decipher.update(body.subarray(0, body.length - 16)), decipher.final()]));
  writeFileSync(outPath, json);
  return json.length;
}

const [mode] = process.argv.slice(2);
const password = process.env.WIKI_PASSWORD || DEFAULT_PASSWORD;

try {
  if (mode === 'lock') {
    const n = lock('data/core.json', 'data/core.enc.json', password);
    console.log(`locked   data/core.json -> data/core.enc.json  (${(n / 1024).toFixed(1)} kB)`);
  } else if (mode === 'unlock') {
    const n = unlock('data/core.enc.json', 'data/core.json', password);
    console.log(`unlocked data/core.enc.json -> data/core.json  (${(n / 1024).toFixed(1)} kB)`);
  } else {
    console.error('usage: node tools/crypt.mjs lock|unlock');
    process.exit(2);
  }
} catch (e) {
  console.error(`failed: ${e.message}`);
  if (mode === 'unlock') console.error('(a bad password fails here, as a tag mismatch)');
  process.exit(1);
}
