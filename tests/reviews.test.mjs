import test from 'node:test';
import assert from 'node:assert/strict';
import { displayName, itemsToRate, cleanReview, canReview, reviewOpensOn, summarize, mealScores, scoreboard, publicReview, orderToAsk, partKey, keyLabel, reviewAskList } from '../lib/reviews.js';
import { rateLine, reminderMessage } from '../lib/sms.js';
import { promoPayload, cleanOrderTokens, mergePhones, rowsForPhones } from '../lib/pushPayload.js';

const order = {
  id: 'o1', order_no: 1093, phone_digits: '9095550199', customer_name: 'maria del carmen lopez', status: 'new', cook_date: '2026-11-08',
  items: [
    { type: 'meal', protein: 'tritip', carb: 'cilantrorice', veg: 'broccoli', count: 4 },
    { type: 'meal', protein: 'chicken', flavor: 'teriyaki', carb: 'whiterice', veg: 'none', count: 4 },
    { type: 'lb', kind: 'protein', item: 'chicken', flavor: 'chipotle', lbs: 1 },
  ],
};

test('names show as first name + last initial', () => {
  assert.equal(displayName('maria del carmen lopez'), 'Maria L.');
  assert.equal(displayName('Isaac'), 'Isaac');
  assert.equal(displayName(''), 'Customer');
});

test('the parts to rate come from the order: proteins, then carbs, then veggies, once each', () => {
  assert.deepEqual(itemsToRate(order), ['p:tritip', 'p:chicken', 'c:cilantrorice', 'c:whiterice', 'v:broccoli']);
  assert.equal(keyLabel('p:tritip'), 'Smoked Tri-tip Steak');
  assert.equal(partKey('veg', 'broccoli'), 'v:broccoli');
});

test('review form opens the Tuesday after cook day, never on cancelled orders', () => {
  assert.equal(reviewOpensOn('2026-11-08'), '2026-11-10');
  assert.equal(canReview(order, '2026-11-09'), false);
  assert.equal(canReview(order, '2026-11-10'), true);
  assert.equal(canReview({ ...order, status: 'cancelled' }, '2026-11-12'), false);
});

test('cleanReview keeps only real stars, parts from this order, and a trimmed comment', () => {
  assert.deepEqual(cleanReview({ stars: 0 }, order), { error: 'stars_required' });
  const r = cleanReview({ stars: '5', meals: [{ key: 'p:tritip', stars: 5 }, { key: 'p:shrimp', stars: 1 }, { key: 'c:whiterice', stars: 9 }, { key: 'p:tritip', stars: 1 }], comment: '  so good  ', lang: 'es' }, order).review;
  assert.equal(r.stars, 5);
  assert.deepEqual(r.meals, [{ key: 'p:tritip', stars: 5 }]);
  assert.equal(r.comment, 'so good');
  assert.equal(r.display_name, 'Maria L.');
  assert.equal(r.lang, 'es');
  assert.equal(r.status, 'published');
});

test('scores: overall shows at 3 reviews, meals at 3 ratings, hidden reviews never count', () => {
  const rv = (stars, meals, status = 'published') => ({ stars, meals, status });
  const list = [rv(5, [{ key: 'p:tritip', stars: 5 }]), rv(4, [{ key: 'p:tritip', stars: 4 }, { key: 'c:whiterice', stars: 3 }]), rv(5, [{ key: 'p:tritip', stars: 5 }]), rv(1, [{ key: 'p:tritip', stars: 1 }], 'hidden')];
  const s = summarize(list);
  assert.deepEqual(s, { count: 3, avg: 4.7, dist: [2, 1, 0, 0, 0], show: true });
  assert.equal(summarize(list.slice(0, 2)).show, false);
  const m = mealScores(list);
  assert.deepEqual(m['p:tritip'], { avg: 4.7, count: 3, ready: true });
  assert.equal(m['c:whiterice'].ready, false);
  assert.equal(scoreboard(m)[0].label, 'Smoked Tri-tip Steak');
  assert.deepEqual(publicReview({ id: 'x', display_name: 'Maria L.', stars: 5, meals: [{ key: 'p:tritip', stars: 5 }, { key: 'c:whiterice', stars: 3 }], comment: 'yum', phone_digits: '9095550199' }).meals, ['p:tritip']);
  assert.equal('phone_digits' in publicReview({ phone_digits: '1' }), false);
});

test('Thursday ask: first order always (once), then at most every 4 weeks, never reviewed orders', () => {
  const o = (id, cook, extra = {}) => ({ id, cook_date: cook, status: 'done', view_token: `t${id}`, ...extra });
  // first-ever order, picked up Sun Nov 8 -> asked Thu Nov 12
  assert.equal(orderToAsk([o('a', '2026-11-08')], new Set(), '2026-11-12', '2026-11-13T00:00:00Z').id, 'a');
  // already asked once -> not again
  assert.equal(orderToAsk([o('a', '2026-11-08', { review_asked_at: '2026-11-13T00:00:00Z' })], new Set(), '2026-11-12'), null);
  // regular asked 2 weeks ago -> skip; 5 weeks ago -> ask newest open order
  const reg = [o('x', '2026-10-04', { review_asked_at: '2026-10-29T00:00:00Z' }), o('y', '2026-11-08')];
  assert.equal(orderToAsk(reg, new Set(['x']), '2026-11-12', '2026-11-13T00:00:00Z'), null);
  assert.equal(orderToAsk(reg, new Set(['x']), '2026-11-12', '2026-12-05T00:00:00Z').id, 'y');
  // already reviewed / too old / form not open yet
  assert.equal(orderToAsk([o('a', '2026-11-08')], new Set(['a']), '2026-11-12'), null);
  assert.equal(orderToAsk([o('a', '2026-10-04')], new Set(), '2026-11-12'), null);
  assert.equal(orderToAsk([o('a', '2026-11-15')], new Set(), '2026-11-12'), null);
});

test('the rate line rides in the Thursday reminder; the Tuesday push opens /rate', () => {
  assert.equal(rateLine('ab12', 'en'), "⭐ Rate last week's meals: https://dinomeals.app/o/ab12");
  assert.match(reminderMessage('es', { cutoff_day: 5, cutoff_hour: 10 }, rateLine('ab12', 'es')), /Califica tus comidas: https:\/\/dinomeals\.app\/o\/ab12 Ordena/);
  const p = promoPayload({ id: 'review-ask', title: 'T', body: 'B', url: '/rate' });
  assert.equal(p.url, '/rate');
  assert.equal(p.id, '');
  assert.equal(promoPayload({ id: 'x1', title: 'T', body: 'B' }).url, '/?promo=x1');
  assert.equal(promoPayload({ id: 'x1', title: 'T', body: 'B', url: 'https://evil.example' }).url, '/?promo=x1');
});

test('Tuesday review push: only customers who picked up this Sunday, same 4-week rule', () => {
  const o = (id, phone, cook, extra = {}) => ({ id, phone_digits: phone, cook_date: cook, status: 'done', ...extra });
  const week = [
    o('new1', '9095550001', '2026-12-06'), // first order ever -> ask
    o('reg1', '9095550002', '2026-12-06'), // regular, asked 2 weeks ago -> skip
    o('rev1', '9095550003', '2026-12-06'), // already reviewed -> skip
    o('can1', '9095550004', '2026-12-06', { status: 'cancelled' }), // cancelled -> never
    o('old1', '9095550005', '2026-12-06'), // regular, last asked 6 weeks ago -> ask
  ];
  const all = [
    ...week,
    o('reg0', '9095550002', '2026-11-22', { review_asked_at: '2026-11-24T02:00:00Z' }),
    o('old0', '9095550005', '2026-10-25', { review_asked_at: '2026-10-27T02:00:00Z' }),
    o('x', '9095559999', '2026-11-29'), // ordered last week, not this week -> not asked
  ];
  const list = reviewAskList(week, all, new Set(['rev1']), '2026-12-08', '2026-12-09T02:00:00Z');
  assert.deepEqual(list.map((a) => [a.phone, a.order.id]), [['9095550001', 'new1'], ['9095550005', 'old1']]);
  assert.deepEqual(reviewAskList([], all, new Set(), '2026-12-08'), []);
});

test('notifications are linked to customers by their own order codes; review push skips unlinked phones', () => {
  assert.deepEqual(cleanOrderTokens(['abc123', 'abc123', 'bad code', 5, 'Zz99yy88']), ['abc123', 'Zz99yy88']);
  assert.equal(cleanOrderTokens(Array.from({ length: 30 }, (_, i) => `tok${100 + i}`)).length, 10);
  const orders = [
    { phone_digits: '9095550001', status: 'new', created_at: '2026-12-01' },
    { phone_digits: '9095550002', status: 'cancelled', created_at: '2026-12-02' },
    { phone_digits: '123', status: 'new', created_at: '2026-12-03' },
  ];
  assert.deepEqual(mergePhones(['9095550009'], orders), ['9095550001', '9095550009']);
  const rows = [{ endpoint: 'a', phones: ['9095550001'] }, { endpoint: 'b', phones: [] }, { endpoint: 'c' }, { endpoint: 'd', phones: ['9095550005', '9095550001'] }];
  assert.deepEqual(rowsForPhones(rows, new Set(['9095550001'])).map((r) => r.endpoint), ['a', 'd']);
  assert.deepEqual(rowsForPhones(rows, ['9095557777']), []);
  assert.equal(rowsForPhones(rows).length, 4); // promos: everyone
});
