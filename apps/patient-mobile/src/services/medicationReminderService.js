import AsyncStorage from '@react-native-async-storage/async-storage';

const REMINDER_KEY = 'carepulse_medication_reminders';

function normalizeReminder(item = {}) {
  const id = String(item.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  const medicineName = String(item.medicineName || '').trim();
  const dosage = String(item.dosage || '').trim();
  const schedule = String(item.schedule || '').trim();
  const startDate = String(item.startDate || new Date().toISOString().slice(0, 10));
  const active = item.active !== false;

  return {
    id,
    medicineName,
    dosage,
    schedule,
    startDate,
    active,
    createdAt: item.createdAt || new Date().toISOString(),
    lastTakenAt: item.lastTakenAt || null,
  };
}

async function readAllRaw() {
  const raw = await AsyncStorage.getItem(REMINDER_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

async function writeAll(list) {
  await AsyncStorage.setItem(REMINDER_KEY, JSON.stringify(list));
}

export async function listMedicationReminders() {
  const items = await readAllRaw();
  return items.map((item) => normalizeReminder(item));
}

export async function addMedicationReminder(payload) {
  const current = await listMedicationReminders();
  const next = [normalizeReminder(payload), ...current];
  await writeAll(next);
  return next;
}

export async function toggleMedicationReminder(reminderId) {
  const current = await listMedicationReminders();
  const next = current.map((item) =>
    item.id === reminderId ? { ...item, active: !item.active } : item
  );
  await writeAll(next);
  return next;
}

export async function removeMedicationReminder(reminderId) {
  const current = await listMedicationReminders();
  const next = current.filter((item) => item.id !== reminderId);
  await writeAll(next);
  return next;
}

export async function markMedicationTaken(reminderId) {
  const current = await listMedicationReminders();
  const next = current.map((item) =>
    item.id === reminderId ? { ...item, lastTakenAt: new Date().toISOString() } : item
  );
  await writeAll(next);
  return next;
}

function parseHourFromTimeToken(token) {
  const raw = String(token || '').trim().toLowerCase();
  const match = raw.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!match) return null;

  let hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  const meridiem = match[3];

  if (Number.isNaN(hour) || Number.isNaN(minute)) return null;

  if (meridiem === 'pm' && hour < 12) hour += 12;
  if (meridiem === 'am' && hour === 12) hour = 0;
  if (hour < 0 || hour > 23) return null;

  return { hour, minute };
}

function scheduleMatchesCurrentHour(schedule, now) {
  const parts = String(schedule || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (parts.length === 0) return false;

  return parts.some((part) => {
    const parsed = parseHourFromTimeToken(part);
    if (!parsed) return false;
    return parsed.hour === now.getHours();
  });
}

export async function getDueMedicationReminders(now = new Date()) {
  const reminders = await listMedicationReminders();
  return reminders.filter((item) => {
    if (!item.active) return false;
    if (!item.schedule) return false;

    const lastTaken = item.lastTakenAt ? new Date(item.lastTakenAt) : null;
    const alreadyTakenThisHour =
      lastTaken &&
      lastTaken.getFullYear() === now.getFullYear() &&
      lastTaken.getMonth() === now.getMonth() &&
      lastTaken.getDate() === now.getDate() &&
      lastTaken.getHours() === now.getHours();

    if (alreadyTakenThisHour) return false;

    return scheduleMatchesCurrentHour(item.schedule, now);
  });
}
