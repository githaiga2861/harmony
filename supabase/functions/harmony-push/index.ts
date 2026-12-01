// Harmony Living House: instant phone alerts (iPhone + Android) for new website tour requests.
// Supabase Edge Function "harmony-push". No external libraries:
// Web Push (RFC 8030/8291, aes128gcm) and VAPID (RFC 8292) with WebCrypto.
//
// Secrets to set in Supabase → Edge Functions → Secrets:
//   HARMONY_VAPID_PUBLIC   (base64url, 65-byte uncompressed P-256 public key)
//   HARMONY_VAPID_PRIVATE  (base64url, 32-byte private key "d")
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided automatically.
//
// Called by: (1) the harmony_inquiry_alert trigger on website_inquiries with {"id": "<request id>"}
//            (2) the Office app "Send test" button with {"test": true, "pass": "<website PIN>"}

const enc = new TextEncoder();

export function b64uToBytes(s) {
  s = String(s).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
export function bytesToB64u(b) {
  let s = '';
  const a = new Uint8Array(b);
  for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function concat(...parts) {
  const len = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(len);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}

// RFC 8291 message encryption → aes128gcm body
export async function encryptPayload(sub, payloadText, opts = {}) {
  const uaPublic = b64uToBytes(sub.keys.p256dh);
  const authSecret = b64uToBytes(sub.keys.auth);
  const asKeys = opts.asKeys || await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', asKeys.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, asKeys.privateKey, 256));
  const prkKey = await hmac(authSecret, shared);
  const ikm = await hmac(prkKey, concat(enc.encode('WebPush: info\0'), uaPublic, asPublic, new Uint8Array([1])));
  const salt = opts.salt || crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, concat(enc.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, concat(enc.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const plain = concat(enc.encode(payloadText), new Uint8Array([2]));
  const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, plain));
  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  return concat(salt, rs, new Uint8Array([asPublic.length]), asPublic, cipher);
}

// RFC 8292 VAPID header
export async function vapidAuth(endpoint, publicB64u, privateB64u, subject) {
  const pub = b64uToBytes(publicB64u);
  const jwk = { kty: 'EC', crv: 'P-256', x: bytesToB64u(pub.slice(1, 33)), y: bytesToB64u(pub.slice(33, 65)), d: privateB64u, ext: true };
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const aud = new URL(endpoint).origin;
  const header = bytesToB64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = bytesToB64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(header + '.' + claims)));
  return 'vapid t=' + header + '.' + claims + '.' + bytesToB64u(sig) + ', k=' + publicB64u;
}

export async function sendPush(sub, payload, vapid) {
  const body = await encryptPayload(sub, JSON.stringify(payload));
  const res = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Encoding': 'aes128gcm',
      'TTL': String(7 * 24 * 3600),
      'Urgency': 'high',
      'Topic': (payload.tag || 'harmony').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32),
      'Authorization': await vapidAuth(sub.endpoint, vapid.publicKey, vapid.privateKey, vapid.subject),
    },
    body,
  });
  const text = res.ok ? '' : await res.text().catch(() => '');
  return { status: res.status, text };
}

// ── HTTP handler (Supabase / Deno) ──────────────────────────────────
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

export async function handle(req) {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const env = (k) => Deno.env.get(k) || '';
  const SB = env('SUPABASE_URL'), KEY = env('SUPABASE_SERVICE_ROLE_KEY');
  const vapid = { publicKey: env('HARMONY_VAPID_PUBLIC'), privateKey: env('HARMONY_VAPID_PRIVATE'), subject: 'mailto:hello@harmonylivinghouse.com' };
  if (!vapid.publicKey || !vapid.privateKey) return json({ error: 'VAPID secrets missing' }, 500);
  const rest = (path, init = {}) => fetch(SB + '/rest/v1/' + path, {
    ...init, headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  const body = await req.json().catch(() => ({}));
  let payload;

  if (body.test) {
    const r = await rest('rpc/web_admin_check', { method: 'POST', body: JSON.stringify({ p_pin: String(body.pass || '') }) });
    const v = await r.json().catch(() => null);
    if (!(v === true || v === 'ok' || v === 't')) return json({ error: 'wrong password' }, 401);
    payload = { title: 'Harmony: notifications are on', body: 'You will be alerted here the moment a family sends a tour request.', url: '/office/', tag: 'harmony-test' };
  } else {
    const id = String(body.id || '');
    if (!/^[A-Za-z0-9-]{1,64}$/.test(id)) return json({ error: 'bad id' }, 400);
    const r = await rest('website_inquiries?select=id,name,interest,inquiring_for,preferred_time,created_at&id=eq.' + encodeURIComponent(id));
    const row = (await r.json().catch(() => []))[0];
    if (!row) return json({ skipped: 'not found' });
    if (Date.now() - new Date(row.created_at).getTime() > 15 * 60 * 1000) return json({ skipped: 'too old' });
    // Announce each request once: the insert fails if it was already logged
    const lg = await rest('harmony_push_log', { method: 'POST', body: JSON.stringify({ inquiry_id: id }), headers: { Prefer: 'return=minimal' } });
    if (!lg.ok) return json({ skipped: 'already notified' });
    const bits = [row.interest, row.inquiring_for ? 'for ' + String(row.inquiring_for).toLowerCase() : '', row.preferred_time ? 'tour: ' + row.preferred_time : ''].filter(Boolean);
    payload = { title: 'New tour request: ' + row.name, body: bits.length ? bits.join(' · ') : 'Tap to view the details and contact them.', url: '/office/#req-' + id, tag: 'harmony-' + id.slice(0, 20) };
  }

  const sr = await rest('harmony_push_subs?select=endpoint,sub');
  const subs = await sr.json().catch(() => []);
  let sent = 0, removed = 0, failed = 0;
  const errors = [];
  await Promise.all((Array.isArray(subs) ? subs : []).map(async (s) => {
    let host = '';
    try { host = new URL(s.endpoint).host; } catch (_) {}
    try {
      const r = await sendPush(s.sub, payload, vapid);
      const status = r.status;
      if (status >= 200 && status < 300) sent++;
      else if (status === 404 || status === 410) { removed++; await rest('harmony_push_subs?endpoint=eq.' + encodeURIComponent(s.endpoint), { method: 'DELETE' }); }
      else { failed++; errors.push({ host, status, reason: String(r.text || '').slice(0, 200) }); }
    } catch (e) { failed++; errors.push({ host, status: 0, reason: String(e && e.message || e).slice(0, 200) }); }
  }));
  return json({ sent, removed, failed, devices: Array.isArray(subs) ? subs.length : 0, errors });
}

if (typeof Deno !== 'undefined' && Deno.serve) Deno.serve(handle);
