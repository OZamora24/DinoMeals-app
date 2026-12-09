import { rateLimit } from '../../lib/rateLimit';
import { addNativePush, removeNativePush, linkedPhones } from '../../lib/db';
import { cleanToken, cleanPlatform } from '../../lib/nativePush';

// Public: the App Store / Google Play app turns notifications on or off for this phone.
//   POST   { token, platform: 'ios' | 'android', lang, orders }   saves the phone's notification token;
//          `orders` = private codes of the orders saved on it, so review reminders only go to customers
//   DELETE { token }                                       removes it
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!['POST', 'DELETE'].includes(req.method)) return res.status(405).end();
    if (!rateLimit(req, 'npush', 12, 10 * 60 * 1000)) return res.status(429).json({ error: 'Too many requests. Try again in a few minutes.' });
    const token = cleanToken(req.body && req.body.token);
    if (!token) return res.status(400).json({ error: 'bad_token' });
    if (req.method === 'DELETE') { await removeNativePush(token); return res.status(200).json({ ok: true }); }
    const platform = cleanPlatform(req.body && req.body.platform);
    if (!platform) return res.status(400).json({ error: 'bad_platform' });
    const phones = await linkedPhones('native_push', 'token', token, req.body && req.body.orders);
    await addNativePush(token, platform, req.body && req.body.lang, phones);
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('native-push', e && e.message);
    return res.status(500).json({ error: 'Server error' });
  }
}
