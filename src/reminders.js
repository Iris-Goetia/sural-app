import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { parseReminderTime } from './reminder-time.js';

const DAILY_REMINDER_ID = 70101;

export async function configureDailyStudyReminder({ enabled, time = '19:00' }) {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('Өдөр тутмын сануулга iOS эсвэл Android апп дээр ажиллана.');
  }

  if (!enabled) {
    await LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] });
    return false;
  }

  const { hour, minute } = parseReminderTime(time);
  const current = await LocalNotifications.checkPermissions();
  const permission = current.display === 'granted'
    ? current
    : await LocalNotifications.requestPermissions();

  if (permission.display !== 'granted') {
    throw new Error('Мэдэгдлийн зөвшөөрөл олгогдоогүй байна. Утасны Settings хэсгээс Sural-д мэдэгдэл зөвшөөрнө үү.');
  }

  await LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] });
  await LocalNotifications.schedule({
    notifications: [{
      id: DAILY_REMINDER_ID,
      title: 'Sural · Давтах цаг',
      body: 'Өнөөдрийн жижиг алхмаа хийе. Хэдхэн минутын давтлага ч ахиц авчирна.',
      schedule: { on: { hour, minute } },
      extra: { destination: 'cards' },
    }],
  });

  return true;
}

export async function registerDailyReminderOpenHandler(onOpen) {
  if (!Capacitor.isNativePlatform() || typeof onOpen !== 'function') return null;
  return LocalNotifications.addListener('localNotificationActionPerformed', event => {
    if (event.notification?.id === DAILY_REMINDER_ID) onOpen();
  });
}
