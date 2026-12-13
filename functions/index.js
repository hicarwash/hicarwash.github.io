// Push-уведомление клиенту, когда администратор меняет статус заявки.
// Требует тариф Blaze (оплата по факту; при небольшом объёме обычно укладывается в бесплатный лимит).
const { onDocumentUpdated } = require('firebase-functions/v2/firestore');
const { initializeApp } = require('firebase-admin/app');
const { getMessaging } = require('firebase-admin/messaging');
initializeApp();

const TXT = {
  ko: { title: '하이카출장세차', confirmed: '예약이 확정되었습니다', progress: '세차를 시작했습니다', done: '세차가 완료되었습니다', cancelled: '예약이 취소되었습니다' },
  ru: { title: 'Hi car wash', confirmed: 'Запись подтверждена', progress: 'Мастер начал мойку', done: 'Мойка завершена', cancelled: 'Запись отменена' },
  en: { title: 'Hi car wash', confirmed: 'Your booking is confirmed', progress: 'Washing has started', done: 'Your car is ready', cancelled: 'Booking cancelled' }
};

exports.notifyCustomer = onDocumentUpdated({ document: 'bookings/{id}', region: 'asia-northeast3' }, async (event) => {
  const before = event.data.before.data(), after = event.data.after.data();
  if (!after || before.status === after.status || !after.pushToken) return;
  const t = TXT[after.lang] || TXT.ko;
  const body = t[after.status];
  if (!body) return;
  const extra = after.status === 'confirmed' && after.schedule ? ` · ${after.schedule}` : '';
  try {
    await getMessaging().send({
      token: after.pushToken,
      notification: { title: t.title, body: body + extra },
      android: { priority: 'high', notification: { color: '#1747ff' } },
      data: { bookingId: event.params.id, status: after.status }
    });
  } catch (e) { console.warn('push failed', e.message); }
});
