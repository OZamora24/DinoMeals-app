// Tuesday 6 PM Pacific: "🦖 How were your meals this week? Tap to rate" — only to customers who
// picked up an order this past Sunday (not to every phone with notifications on). A phone is linked
// to a customer when it turns notifications on or places an order (it sends the private codes of
// its own orders; see /api/customer-push and /api/native-push). Same rule as Thursday's text: the
// first order ever always gets asked, then at most once every 4 weeks, never for a reviewed order
// (lib/reviews.js reviewAskList). The tap opens /rate, which finds that phone's latest order.
// Vercel Cron (vercel.json) runs in UTC, so there are two schedules; this only sends when it's
// really Tuesday 6 PM in Los Angeles, and never twice for the same week.
import { getSettings, saveSettings, listOrders, recentOrders, reviewedOrderIds, updateOrder } from '../../../lib/db';
import { laNow, dateKey, addDays } from '../../../lib/menu';
import { sendPromoToCustomers, pushConfigured } from '../../../lib/push';
import { reviewAskList } from '../../../lib/reviews';

export const ASK_DAY = 2; // Tuesday
export const ASK_HOUR = 18; // 6 PM Pacific

export const REVIEW_PUSH = {
  id: 'review-ask',
  title: '🦖 DinoMeals',
  body: 'How were your meals this week? Tap to rate them, it takes 10 seconds ⭐',
  title_es: '🦖 DinoMeals',
  body_es: '¿Qué tal tus comidas esta semana? Toca para calificarlas, toma 10 segundos ⭐',
  url: '/rate',
};

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: 'unauthorized' });
  const now = laNow();
  const force = req.query.force === '1';
  if (!force && !(now.getDay() === ASK_DAY && now.getHours() === ASK_HOUR)) return res.status(200).json({ skipped: 'not Tuesday 6 PM in Los Angeles' });
  if (!pushConfigured()) return res.status(200).json({ skipped: 'push not configured' });
  const today = dateKey(now);
  const sunday = addDays(today, -now.getDay()); // this past Sunday
  const s = await getSettings({ fresh: true });
  if (!force && s.last_review_ask === sunday) return res.status(200).json({ skipped: 'already sent', week: sunday });
  const week = (await listOrders({ cookDate: sunday })).filter((o) => o.status !== 'cancelled');
  if (!week.length) return res.status(200).json({ skipped: 'no orders this week', week: sunday });
  const phones = [...new Set(week.map((o) => o.phone_digits).filter(Boolean))];
  const [all, reviewed] = await Promise.all([recentOrders(120), reviewedOrderIds(phones).catch(() => new Set())]);
  const ask = reviewAskList(week, all, reviewed, today, new Date().toISOString());
  await saveSettings({ last_review_ask: sunday });
  if (!ask.length) return res.status(200).json({ week: sunday, sent: 0, skipped: 'nobody to ask this week' });
  const r = await sendPromoToCustomers(REVIEW_PUSH, { phones: new Set(ask.map((a) => a.phone)) });
  // Counts as this customer's ask, so Thursday's text doesn't ask again (and the 4-week gap starts).
  // Only customers with a linked phone: the others still get the line in Thursday's text.
  const reached = new Set(r.reached || []);
  if (r.sent > 0 && reached.size) {
    const at = new Date().toISOString();
    await Promise.all(ask.filter((a) => reached.has(a.phone)).map((a) => updateOrder(a.order.id, { review_asked_at: at }).catch((e) => console.error('review asked', e?.message))));
  }
  return res.status(200).json({ week: sunday, customers: ask.length, linked: reached.size, sent: r.sent, failed: r.failed });
}
