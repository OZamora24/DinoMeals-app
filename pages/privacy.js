import LegalPage from '../components/LegalPage';
import { LEGAL } from '../lib/legal';

const L = LEGAL;
const tel = <a href={`tel:${L.phone.replace(/\D/g, '')}`}>{L.phone}</a>;

const content = {
  en: {
    title: 'Privacy Policy',
    updated: 'December 10, 2026',
    intro: `${L.brand} is a meal-prep business operated by ${L.company} (owner: ${L.owner}) in ${L.city}. This policy explains what we collect when you order at ${L.site.replace('https://', '')} or in the DinoMeals app (Google Play and the App Store) and how we use it.`,
    sections: [
      { h: 'What we collect', p: [[
        'Your name, phone number and (optional) email.',
        'Your order: meals, notes, allergy/diet notes, pickup or delivery choice, and delivery address if you choose delivery.',
        'How you plan to pay (card, Zelle, Venmo, Cash App or cash) and whether the order is paid. We never see or store card numbers — card, Apple Pay and Google Pay payments are handled on Stripe’s secure payment page.',
        'Whether you agreed to receive order text messages, and when.',
        'Reviews you choose to leave (star rating and comment), shown with your first name and last initial.',
        'If you turn on notifications: a notification ID for your phone or browser, and which of your orders it belongs to (see below).',
        'Error reports when the site or app crashes (page, browser/phone type and the error), used only to fix bugs.',
      ]] },
      { h: 'How we use it', p: [[
        'To cook, label and hand off or deliver your order.',
        'To contact you about your order (call, text or Instagram DM).',
        'To let you reload "your usual" order with your phone number.',
        'To keep simple sales records for the business.',
      ]] },
      { h: 'Text messages (SMS)', p: [
        `If you check the box "Text me updates about this order" at checkout, ${L.brand} will send you up to 3 text messages per order: an order confirmation, a payment-received notice, and an order-ready / out-for-delivery notice. Apart from the optional weekly reminder below, we don't send promotional texts. Checking the box is optional and is not required to place an order.`,
        `If you check the separate box "Text me a weekly reminder before the order cutoff," ${L.brand} will also send you one reminder text per week (Thursdays) before orders close. This box is optional and separate from the order-update box.`,
        'Message frequency: up to 3 texts per order, plus 1 per week if you chose the weekly reminder. Message and data rates may apply. Reply STOP at any time to opt out, or HELP for help. You can also contact us at the number below.',
        <b key="b">We do not sell or share your SMS opt-in data or personal information with third parties for marketing purposes. No mobile information will be shared with third parties or affiliates for marketing or promotional purposes. Text messaging opt-in data and consent are not shared with or sold to any third parties.</b>,
        'Information sharing to subcontractors in support services, such as customer service and the text-message provider that delivers our texts, is permitted. All other use case categories exclude text messaging originator opt-in data and consent; this information will not be shared with any third parties.',
      ] },
      { h: 'Notifications and the DinoMeals app', p: [
        'The DinoMeals app for Android and iPhone shows this same website, so it collects the same information described above. It has no ads, no advertising ID and no tracking across other apps or websites, and it does not use your location, contacts, camera or photos.',
        'Notifications are off until you tap the 🔔 bell and allow them. We then save a notification ID for that phone or browser (from Google Firebase Cloud Messaging, Apple, or your browser), your language, and the phone number on the orders saved on that device, so the review reminder only goes to customers who actually ordered. We use notifications for order reminders, review requests, specials and promos.',
        'To stop notifications, tap the 🔔 bell again or turn them off in your phone settings. Uninstalling the app also stops them, and the ID is deleted when it no longer works.',
      ] },
      { h: 'Who else sees your information', p: [
        'We do not sell, rent or trade your personal information. It is stored with the service providers that run this website and its database (Vercel and Supabase); if you pay by card, Stripe processes the payment; if you turn on notifications, Google Firebase Cloud Messaging and Apple deliver them; and if you opted in to texts, Twilio delivers them — only so they can provide those services to us.',
      ] },
      { h: 'How long we keep it', p: [
        'Order records are kept as business records. You can ask us to delete your information at any time, unless we need to keep it for an unpaid order or the law requires it.',
      ] },
      { h: 'Your choices', p: [
        'Reply STOP to any text to stop texts. Tap the 🔔 bell to turn notifications off. To see, correct or delete your information (including deleting it without deleting anything else), call or text us or email us at the address below. We handle requests within 30 days.',
      ] },
      { h: 'Contact', p: [<>{L.company} (dba {L.brand}) · {L.owner} · {L.city} · {tel} · <a href={`mailto:${L.email}`}>{L.email}</a> · Instagram {L.instagram}</>] },
    ],
  },
  es: {
    title: 'Política de Privacidad',
    updated: '10 de diciembre de 2026',
    intro: `${L.brand} es un negocio de meal prep operado por ${L.company} (dueño: ${L.owner}) en ${L.city}. Esta política explica qué datos recopilamos cuando ordenas en ${L.site.replace('https://', '')} o en la app de DinoMeals (Google Play y App Store) y cómo los usamos.`,
    sections: [
      { h: 'Qué recopilamos', p: [[
        'Tu nombre, número de teléfono y correo (opcional).',
        'Tu orden: comidas, notas, alergias/dieta, recoger o entrega, y la dirección si escoges entrega.',
        'Cómo vas a pagar (tarjeta, Zelle, Venmo, Cash App o efectivo) y si la orden está pagada. Nunca vemos ni guardamos números de tarjeta: los pagos con tarjeta, Apple Pay y Google Pay se hacen en la página segura de Stripe.',
        'Si aceptaste recibir mensajes de texto sobre tu orden, y cuándo.',
        'Las reseñas que decidas dejar (estrellas y comentario), mostradas con tu nombre y la inicial de tu apellido.',
        'Si activas las notificaciones: un ID de notificaciones de tu teléfono o navegador, y a cuáles de tus órdenes pertenece (ver abajo).',
        'Reportes de error cuando el sitio o la app falla (página, tipo de navegador/teléfono y el error), solo para arreglarlo.',
      ]] },
      { h: 'Cómo lo usamos', p: [[
        'Para cocinar, etiquetar y entregar tu orden.',
        'Para contactarte sobre tu orden (llamada, texto o DM de Instagram).',
        'Para que puedas cargar "tu orden de siempre" con tu número.',
        'Para llevar registros de ventas del negocio.',
      ]] },
      { h: 'Mensajes de texto (SMS)', p: [
        `Si marcas la casilla "Mándenme mensajes de texto sobre esta orden" al pagar, ${L.brand} te enviará hasta 3 mensajes por orden: confirmación, pago recibido y orden lista / en camino. Aparte del recordatorio semanal opcional, no mandamos publicidad. La casilla es opcional y no es necesaria para ordenar.`,
        `Si marcas la casilla aparte "Mándenme un recordatorio semanal antes del cierre de órdenes", ${L.brand} también te mandará un recordatorio por semana (los jueves) antes de que cierren las órdenes. Esa casilla es opcional y separada.`,
        'Frecuencia: hasta 3 mensajes por orden, más 1 por semana si escogiste el recordatorio. Pueden aplicar tarifas de mensajes y datos. Responde STOP para no recibir más o HELP para ayuda.',
        <b key="b">No vendemos ni compartimos tus datos de aceptación de SMS ni tu información personal con terceros para fines de mercadeo. No compartiremos tu información móvil con terceros ni afiliados para fines de mercadeo o promoción. Los datos y el consentimiento para mensajes de texto no se comparten ni se venden a terceros.</b>,
        'Se permite compartir información con proveedores que nos dan servicio, como el proveedor que entrega nuestros mensajes de texto. Fuera de eso, esta información no se comparte con terceros.',
      ] },
      { h: 'Notificaciones y la app de DinoMeals', p: [
        'La app de DinoMeals para Android y iPhone muestra este mismo sitio, así que recopila la misma información de arriba. No tiene anuncios, no usa ID de publicidad, no te rastrea en otras apps o sitios y no usa tu ubicación, contactos, cámara ni fotos.',
        'Las notificaciones están apagadas hasta que tocas la campana 🔔 y las permites. Entonces guardamos un ID de notificaciones de ese teléfono o navegador (de Google Firebase Cloud Messaging, Apple o tu navegador), tu idioma y el número de teléfono de las órdenes guardadas en ese aparato, para que el recordatorio de reseñas solo llegue a clientes que sí ordenaron. Usamos las notificaciones para recordatorios, reseñas, especiales y promociones.',
        'Para dejar de recibirlas, toca la campana 🔔 otra vez o apágalas en los ajustes de tu teléfono. Al desinstalar la app también se detienen, y el ID se borra cuando deja de funcionar.',
      ] },
      { h: 'Quién más ve tu información', p: [
        'No vendemos, rentamos ni intercambiamos tu información. Se guarda con los proveedores que operan este sitio y su base de datos (Vercel y Supabase); si pagas con tarjeta, Stripe procesa el pago; si activas notificaciones, Google Firebase Cloud Messaging y Apple las entregan; y si aceptaste mensajes, Twilio los entrega. Solo para darnos esos servicios.',
      ] },
      { h: 'Cuánto tiempo la guardamos', p: [
        'Guardamos las órdenes como registros del negocio. Puedes pedirnos borrar tu información en cualquier momento, salvo que haya una orden sin pagar o la ley lo requiera.',
      ] },
      { h: 'Tus opciones', p: ['Responde STOP a cualquier mensaje para dejar de recibirlos. Toca la campana 🔔 para apagar las notificaciones. Para ver, corregir o borrar tu información (también puedes borrarla sin borrar nada más), llámanos, mándanos texto o escríbenos al correo de abajo. Respondemos en 30 días.'] },
      { h: 'Contacto', p: [<>{L.company} (dba {L.brand}) · {L.owner} · {L.city} · {tel} · <a href={`mailto:${L.email}`}>{L.email}</a> · Instagram {L.instagram}</>] },
    ],
  },
};

export default function Privacy() {
  return <LegalPage content={content} />;
}
