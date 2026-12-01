import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import { cleanToken, cleanPlatform, serviceAccount, oauthAssertion, fcmMessage, isDeadToken, sendNativePromo, _resetTokenCache } from '../lib/nativePush.js';

const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const SA = { project_id: 'dinomeals-test', client_email: 'push@dinomeals-test.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
const ENV = { FCM_SERVICE_ACCOUNT: JSON.stringify(SA) };

test('tokens and platforms are checked', () => {
  assert.equal(cleanToken('abc'), null);
  assert.equal(cleanToken('dK3_x:APA91b' + 'x'.repeat(40)), 'dK3_x:APA91b' + 'x'.repeat(40));
  assert.equal(cleanToken('bad token with spaces and more text here'), null);
  assert.equal(cleanPlatform('ios'), 'ios'); assert.equal(cleanPlatform('web'), null);
  assert.equal(serviceAccount({}), null); assert.equal(serviceAccount(ENV).project_id, 'dinomeals-test');
});

test('Google sign-in assertion is a valid RS256 JWT', () => {
  const jwt = oauthAssertion(SA, 1800000000); const [h, c, s] = jwt.split('.');
  assert.ok(crypto.createVerify('RSA-SHA256').update(`${h}.${c}`).verify(publicKey, Buffer.from(s, 'base64url')));
  const claim = JSON.parse(Buffer.from(c, 'base64url').toString());
  assert.equal(claim.scope, 'https://www.googleapis.com/auth/firebase.messaging'); assert.equal(claim.exp - claim.iat, 3600);
});

test('message shape and dead tokens', () => {
  const m = fcmMessage('tok', { title: 'Hi', body: 'Yo', url: '/order', tag: 'promo-1', kind: 'promo' });
  assert.equal(m.message.token, 'tok'); assert.equal(m.message.data.url, '/order'); assert.equal(m.message.notification.title, 'Hi');
  assert.ok(isDeadToken(404, '')); assert.ok(isDeadToken(400, '{"status":"INVALID_ARGUMENT"}')); assert.ok(!isDeadToken(500, ''));
});

test('sends to every phone in its language and reports dead ones', async () => {
  _resetTokenCache();
  const calls = [];
  const fetchImpl = async (url, opt) => {
    calls.push({ url, opt });
    if (url.includes('oauth2')) return { ok: true, status: 200, json: async () => ({ access_token: 'at', expires_in: 3600 }) };
    const body = JSON.parse(opt.body);
    if (body.message.token === 'gone-token-xxxxxxxxxxxxxxxx') return { ok: false, status: 404, text: async () => 'UNREGISTERED' };
    return { ok: true, status: 200, text: async () => '' };
  };
  const rows = [{ token: 'aaaa-token-xxxxxxxxxxxxxxxx', lang: 'en' }, { token: 'bbbb-token-xxxxxxxxxxxxxxxx', lang: 'es' }, { token: 'gone-token-xxxxxxxxxxxxxxxx', lang: 'en' }];
  const r = await sendNativePromo(rows, { id: 'p1', title: 'Order by Friday', title_es: 'Ordena antes del viernes', body: 'Spots left', body_es: 'Quedan lugares' }, { env: ENV, fetchImpl });
  assert.deepEqual(r, { sent: 2, failed: 1, dead: ['gone-token-xxxxxxxxxxxxxxxx'] });
  const sends = calls.filter((c) => c.url.includes('fcm.googleapis.com/v1/projects/dinomeals-test/messages:send'));
  assert.equal(sends.length, 3); assert.equal(sends[0].opt.headers.Authorization, 'Bearer at');
  assert.equal(JSON.parse(sends[1].opt.body).message.notification.title, 'Ordena antes del viernes');
  assert.deepEqual(await sendNativePromo(rows, { id: 'p' }, { env: {}, fetchImpl }), { sent: 0, failed: 0, dead: [], skipped: 'not_configured' });
});
