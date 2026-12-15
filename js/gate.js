// Password gate for the wiki's data payload.
//
// The point of this gate is to keep the curated tables out of the hands of
// anyone who wanders in, because some of what they assert has not been
// verified. It is not protecting secrets: every structure here comes from the
// AlphaFold DB and every interaction call traces to a published paper or to
// this lab's own published screens.
//
// It is still real encryption rather than a password compared in JavaScript.
// On a static host there is no server to check a password, so a string compare
// would leave data/core.enc.json readable by anyone who opened it directly, and the
// gate would stop nobody. Here the payload itself is AES-256-GCM ciphertext:
// without the password the file is noise. See tools/crypt.mjs for the writer.

const PAYLOAD = 'data/core.enc.json.json';
const REMEMBER = 'spn-cell-envelope-key';

const normalize = (s) => s.trim().toLowerCase().replace(/\s+/g, '');
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function decrypt(env, password) {
  const base = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(normalize(password)), 'PBKDF2', false, ['deriveKey'],
  );
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: b64(env.salt), iterations: env.iterations, hash: env.hash },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt'],
  );
  // A wrong password fails here: the GCM tag will not check out.
  const gz = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: b64(env.iv) }, key, b64(env.data),
  );
  const stream = new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'));
  return JSON.parse(await new Response(stream).text());
}

// Resolves with the parsed data once the right password has been given.
export async function unlockCore() {
  const gate = document.getElementById('gate');
  const form = document.getElementById('gateform');
  const input = document.getElementById('gatepw');
  const note = document.getElementById('gatenote');

  // Show the gate before anything that can fail, so its messages are on screen
  // rather than behind a page that never loaded.
  gate.hidden = false;
  // Framed pages refuse focus without a user gesture; it is only a convenience.
  if (window.top === window.self) { try { input.focus(); } catch (e) { /* ignore */ } }

  if (!window.isSecureContext || !crypto.subtle) {
    note.textContent = 'This page needs a secure context (https, or localhost) to decrypt its data.';
    throw new Error('insecure context');
  }
  if (typeof DecompressionStream === 'undefined') {
    note.textContent = 'This browser is too old to unpack the data (no DecompressionStream).';
    throw new Error('no DecompressionStream');
  }

  const res = await fetch(PAYLOAD);
  if (!res.ok) {
    note.textContent = `Could not load ${PAYLOAD} (${res.status}).`;
    throw new Error(`payload ${res.status}`);
  }
  const env = await res.json();
  if (env.v !== 1) {
    note.textContent = `This page cannot read payload version ${env.v}.`;
    throw new Error(`envelope v${env.v}`);
  }

  // A password already given this session: try it before asking again.
  const saved = sessionStorage.getItem(REMEMBER);
  if (saved) {
    try {
      const db = await decrypt(env, saved);
      gate.hidden = true;
      return db;
    } catch (e) {
      sessionStorage.removeItem(REMEMBER);
    }
  }

  return new Promise((resolve) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pw = input.value;
      if (!pw) return;
      note.textContent = 'checking…';
      form.classList.add('busy');
      try {
        const db = await decrypt(env, pw);
        try { sessionStorage.setItem(REMEMBER, pw); } catch (err) { /* private mode */ }
        gate.hidden = true;
        resolve(db);
      } catch (err) {
        note.textContent = 'Not that one.';
        form.classList.remove('busy');
        input.select();
      }
    });
  });
}
