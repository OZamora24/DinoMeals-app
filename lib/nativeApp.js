// The App Store / Google Play app (mobile/ folder, Capacitor) loads dinomeals.app inside a native
// shell. Capacitor injects window.Capacitor into the page, so the website can use the phone's
// native features without any npm package here:
//   - native push notifications (Apple / Google), registered with /api/native-push
//   - Apple Pay / Google Pay: Stripe's pay page opens in the in-app browser (Safari / Chrome tab)
//   - haptic taps, the native share sheet, Android back button, status bar, splash screen
// Every function is a safe no-op on the normal website. Client code only.
import { readMyOrders } from './orderView';

const cap = () => (typeof window !== 'undefined' ? window.Capacitor : null);
export const isNativeApp = () => { try { return !!(cap() && cap().isNativePlatform && cap().isNativePlatform()); } catch { return false; } };
export const nativePlatform = () => (isNativeApp() ? cap().getPlatform() : 'web'); // 'ios' | 'android' | 'web'
const plugin = (name) => (isNativeApp() && cap().Plugins ? cap().Plugins[name] : null);

const TOKEN_KEY = 'dino_native_push';
const safe = (fn) => { try { return fn(); } catch { return null; } };

// Light tap feel on buttons that matter (add to box, place order, paid).
export function haptic(kind = 'light') {
  const h = plugin('Haptics');
  if (!h) return;
  const p = kind === 'success' ? h.notification({ type: 'SUCCESS' }) : h.impact({ style: kind === 'heavy' ? 'HEAVY' : 'LIGHT' });
  if (p && p.catch) p.catch(() => {});
}

// Native share sheet; falls back to the browser's share or does nothing.
export async function share({ title, text, url }) {
  const s = plugin('Share');
  try {
    if (s) { await s.share({ title, text, url, dialogTitle: title }); return true; }
    if (typeof navigator !== 'undefined' && navigator.share) { await navigator.share({ title, text, url }); return true; }
  } catch {}
  return false;
}

// Opens a page in the in-app browser (SFSafariViewController / Chrome Custom Tab). Used for the
// Stripe pay page so Apple Pay and Google Pay work, and for links to other sites.
export async function openInApp(url) {
  const b = plugin('Browser');
  if (!b) { window.location.href = url; return; }
  try { await b.open({ url, presentationStyle: 'popover', toolbarColor: '#121010' }); } catch { window.location.href = url; }
}

// ---- push notifications (native) ----
// Private codes of this phone's orders (🧾 My orders), so review reminders only go to customers.
const myOrderCodes = () => safe(() => readMyOrders().map((x) => x.token).slice(0, 10)) || [];

async function saveToken(token, lang) {
  try {
    await fetch('/api/native-push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, platform: nativePlatform(), lang, orders: myOrderCodes() }) });
    safe(() => localStorage.setItem(TOKEN_KEY, token));
  } catch {}
}

// 'on' | 'off' | 'blocked'
export async function nativePushState() {
  const p = plugin('PushNotifications');
  if (!p) return 'off';
  try {
    const { receive } = await p.checkPermissions();
    if (receive === 'denied') return 'blocked';
    return receive === 'granted' && safe(() => localStorage.getItem(TOKEN_KEY)) ? 'on' : 'off';
  } catch { return 'off'; }
}

let listening = false;
function listen(lang) {
  const p = plugin('PushNotifications');
  if (!p || listening) return;
  listening = true;
  p.addListener('registration', (t) => saveToken(t.value, lang));
  p.addListener('pushNotificationActionPerformed', (a) => {
    const url = a && a.notification && a.notification.data && a.notification.data.url;
    if (url && url.startsWith('/')) window.location.href = url; // only our own pages
  });
}

// From a tap. Returns { ok, reason }.
export async function enableNativePush(lang = 'en') {
  const p = plugin('PushNotifications');
  if (!p) return { ok: false, reason: 'unsupported' };
  try {
    let { receive } = await p.checkPermissions();
    if (receive === 'prompt' || receive === 'prompt-with-rationale') ({ receive } = await p.requestPermissions());
    if (receive !== 'granted') return { ok: false, reason: 'denied' };
    listen(lang);
    await p.register();
    return { ok: true };
  } catch { return { ok: false, reason: 'error' }; }
}

// After a new order: link it to this phone's notifications (same token, now with the order).
export async function relinkNativePush(lang = 'en') {
  const token = safe(() => localStorage.getItem(TOKEN_KEY));
  if (token) await saveToken(token, lang);
}

export async function disableNativePush() {
  const token = safe(() => localStorage.getItem(TOKEN_KEY));
  safe(() => localStorage.removeItem(TOKEN_KEY));
  try { if (token) await fetch('/api/native-push', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) }); } catch {}
  const p = plugin('PushNotifications');
  try { if (p) await p.unregister(); } catch {}
}

// ---- one-time setup when the app opens ----
let started = false;
export function initNativeApp({ lang = 'en' } = {}) {
  if (!isNativeApp() || started) return;
  started = true;
  document.documentElement.classList.add('native-app', `native-${nativePlatform()}`);
  const sb = plugin('StatusBar');
  if (sb) { sb.setStyle({ style: 'DARK' }).catch(() => {}); if (nativePlatform() === 'android') sb.setBackgroundColor({ color: '#121010' }).catch(() => {}); }
  const sp = plugin('SplashScreen');
  if (sp) setTimeout(() => sp.hide({ fadeOutDuration: 300 }).catch(() => {}), 250);

  // Android back button: go back a page, or close the app from the home page.
  const app = plugin('App');
  if (app) {
    app.addListener('backButton', ({ canGoBack }) => { if (canGoBack && window.location.pathname !== '/') window.history.back(); else app.exitApp(); });
    // Coming back from the Stripe page or the background: refresh an order page so "Paid" shows.
    app.addListener('resume', () => { if (window.location.pathname.startsWith('/o/')) window.location.reload(); });
  }
  const br = plugin('Browser');
  if (br) br.addListener('browserFinished', () => { if (window.location.pathname.startsWith('/o/')) window.location.reload(); });

  // Pay links and other sites open in the in-app browser.
  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    const url = new URL(a.href, window.location.href);
    const external = url.origin !== window.location.origin;
    const pay = url.pathname.startsWith('/pay/');
    if (/^(tel|sms|mailto):/.test(a.href)) return; // the phone handles these
    if (!external && !pay) return;
    e.preventDefault();
    if (pay) haptic('light');
    openInApp(url.href);
  }, true);

  // Already allowed notifications: re-register so the token stays fresh.
  nativePushState().then((s) => { if (s === 'on') { listen(lang); const p = plugin('PushNotifications'); if (p) p.register().catch(() => {}); } });
}
