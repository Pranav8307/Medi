const DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const TIME_FORMATTER = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

export function formatDateWithDay(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return DATE_FORMATTER.format(date);
}

export function formatTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Invalid time';
  return TIME_FORMATTER.format(date);
}

export function formatDateTimeWithDay(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return `${formatDateWithDay(date)} • ${formatTime(date)}`;
}

export function getStartOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
}

export function getFutureDateOptions(days = 30, { includeToday = false } = {}) {
  const start = getStartOfToday();
  const offset = includeToday ? 0 : 1;

  return Array.from({ length: days }).map((_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + offset + index);
    return {
      label: formatDateWithDay(date),
      value: date.toISOString(),
      date,
    };
  });
}

export function combineDateAndTime(dateIsoString, timeString) {
  const date = new Date(dateIsoString);
  if (Number.isNaN(date.getTime())) return null;

  const raw = String(timeString || '').trim();
  if (!raw) return null;

  // Supports both 24h ("21:30") and 12h ("09:30 PM") formats.
  let hours = NaN;
  let minutes = NaN;

  const ampmMatch = raw.match(/^(\d{1,2}):([0-5]\d)\s*(AM|PM)$/i);
  if (ampmMatch) {
    hours = Number(ampmMatch[1]);
    minutes = Number(ampmMatch[2]);
    const period = ampmMatch[3].toUpperCase();
    if (period === 'AM') {
      if (hours === 12) hours = 0;
    } else if (hours !== 12) {
      hours += 12;
    }
  } else {
    const [hoursPart, minutesPart] = raw.split(':');
    hours = Number(hoursPart);
    minutes = Number(minutesPart);
  }

  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;

  const combined = new Date(date);
  combined.setHours(hours, minutes, 0, 0);
  return combined;
}

export function isFutureDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  return date.getTime() > Date.now();
}
