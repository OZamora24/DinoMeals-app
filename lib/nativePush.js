// Native app notifications (App Store / Google Play app) through Firebase Cloud Messaging.
// One Firebase project sends to both Android and iPhone (Firebase forwards to Apple with the APNs
// key uploaded in Firebase). Server only.
//   Vercel env: FCM_SERVICE_ACCOUNT = the Firebase service-account JSON (pasted whole).
// No Firebase package: we sign the Google OAuth token ourselves (RS256) and call FCM HTTP v1.
import crypto from 'crypto';
import { promoPayload } from './pushPayload.js';

export const TOKEN_RE = /^[A-Za-z0-9_:\-.]{20,4096}$/;
export const cleanToken = (t) => (typeof t === 'string' && TOKEN_RE.test(t.trim()) ? t.trim() : null);
export const cleanPlatform = (p) => (p === 'ios' || p === 'android' ? p : null);

export function serviceAccount(env = process.env) {
  try {
    const sa = JSON.parse(env.FCM_SERVICE_ACCOUNT || '');
    return sa && sa.client_email && sa.private_key && sa.project_id ? sa : null;
  } catch { return null; }
}
export const nativePushConfigured = (env = process.env) => !!serviceAccount(env);

const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

// Signed JWT asking Google for an FCM access token.
export function oauthAssertion(sa, now = Math.floor(Date.now() / 1000)) {
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64url(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = crypto.createSign('RSA-SHA256').update(`${head}.${claim}`).sign(sa.private_key);
  return `${head}.${claim}.${b64url(sig)}`;
}

let cached = null; // { token, exp }
async function accessToken(sa, fetchImpl) {
  if (cached && cached.exp > Date.now() + 60000) return cached.token;
  const r = await fetchImpl('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: oauthAssertion(sa) }).toString(),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error(`google oauth ${r.status}`);
  cached = { token: j.access_token, exp: Date.now() + (Number(j.expires_in) || 3600) * 1000 };
  return cached.token;
}

// One FCM message. data.url is the page to open when tapped.
export function fcmMessage(token, p) {
  return {
    message: {
      token,
      notification: { title: p.title, body: p.body },
      data: { url: p.url || '/', tag: p.tag || '', kind: p.kind || '' },
      android: { notification: { color: '#e2372d', tag: p.tag || undefined } },
      apns: { payload: { aps: { sound: 'default' } } },
    },
  };
}

// FCM says the phone uninstalled / the token is no longer valid.
// A raw Apple (APNs) token is 64+ hex chars; FCM rejects it with INVALID_ARGUMENT, but the phone is not gone, so keep it.
const looksLikeApnsToken = (t) => typeof t === 'string' && /^[0-9a-f]{64,}$/i.test(t);
export const isDeadToken = (status, body, token) => status === 404 || /UNREGISTERED/.test(body || '') || (status === 400 && /INVALID_ARGUMENT/.test(body || '') && !looksLikeApnsToken(token));

// Sends one promo to every app phone. rows: [{ token, lang }]. Returns { sent, failed, dead: [token] }.
export async function sendNativePromo(rows, popup, { env = process.env, fetchImpl = fetch } = {}) {
  const sa = serviceAccount(env);
  if (!sa || !rows.length) return { sent: 0, failed: 0, dead: [], skipped: sa ? undefined : 'not_configured' };
  const at = await accessToken(sa, fetchImpl);
  const url = `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`;
  const bodies = { en: promoPayload(popup, 'en'), es: promoPayload(popup, 'es') };
  let sent = 0, failed = 0; const dead = [];
  for (let i = 0; i < rows.length; i += 40) {
    const chunk = rows.slice(i, i + 40);
    const res = await Promise.allSettled(chunk.map(async (row) => {
      const r = await fetchImpl(url, { method: 'POST', headers: { Authorization: `Bearer ${at}`, 'Content-Type': 'application/json' }, body: JSON.stringify(fcmMessage(row.token, bodies[row.lang === 'es' ? 'es' : 'en'])) });
      if (!r.ok) { const t = await r.text().catch(() => ''); const e = new Error(`fcm ${r.status}`); e.status = r.status; e.body = t; throw e; }
    }));
    res.forEach((x, j) => {
      if (x.status === 'fulfilled') sent += 1;
      else { failed += 1; if (isDeadToken(x.reason.status, x.reason.body, chunk[j].token)) dead.push(chunk[j].token); }
    });
  }
  return { sent, failed, dead };
}
export const _resetTokenCache = () => { cached = null; };
