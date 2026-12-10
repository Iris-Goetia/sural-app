export function parseReminderTime(value) {
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):([0-5]\d)$/.test(value)) {
    throw new TypeError('Сануулах цагийг HH:MM хэлбэрээр сонгоно уу.');
  }
  const [hour, minute] = value.split(':').map(Number);
  return { hour, minute };
}
