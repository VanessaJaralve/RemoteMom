export type TimeFallback = 'morning' | 'evening';

export type DueDateStatus = 'unscheduled' | 'overdue' | 'today' | 'future';

const FALLBACK_SORT_MINUTES: Record<TimeFallback, number> = {
  morning: 8 * 60,
  evening: 17 * 60 + 30
};

export function parseTimeToMinutes(time: string) {
  const match = time.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);

  if (!match) {
    return null;
  }

  const [, hourText, minuteText, meridiemText] = match;
  const hour = Number(hourText);
  const minutes = Number(minuteText ?? '0');
  const meridiem = meridiemText.toUpperCase();

  if (hour < 1 || hour > 12 || minutes < 0 || minutes > 59) {
    return null;
  }

  const normalizedHour = hour === 12 ? 0 : hour;

  return normalizedHour * 60 + minutes + (meridiem === 'PM' ? 12 * 60 : 0);
}

export function getSortMinutes(time: string, fallback: TimeFallback) {
  return parseTimeToMinutes(time) ?? FALLBACK_SORT_MINUTES[fallback];
}

export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function parseDateOnlyKey(value: string) {
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!match) {
    return null;
  }

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return getLocalDateKey(date);
}

const MONTH_INDEX_BY_NAME: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11
};

export function classifyDueDate(dueDate?: string, today = new Date()): DueDateStatus {
  const normalizedDueDate = dueDate?.trim().toLowerCase();

  if (!normalizedDueDate) {
    return 'unscheduled';
  }

  if (['today', 'tonight'].includes(normalizedDueDate)) {
    return 'today';
  }

  if (['tomorrow', 'next week', 'next month', 'later'].includes(normalizedDueDate)) {
    return 'future';
  }

  const monthOnlyMatch = normalizedDueDate.match(
    /^(?:in\s+|by\s+|for\s+)?([a-z]+)(?:\s+(\d{4}))?$/
  );

  if (monthOnlyMatch && monthOnlyMatch[1] in MONTH_INDEX_BY_NAME) {
    const monthIndex = MONTH_INDEX_BY_NAME[monthOnlyMatch[1]];
    const explicitYear = monthOnlyMatch[2] ? Number(monthOnlyMatch[2]) : null;

    if (explicitYear !== null) {
      const currentYear = today.getFullYear();
      const currentMonth = today.getMonth();
      if (explicitYear < currentYear || (explicitYear === currentYear && monthIndex < currentMonth)) {
        return 'overdue';
      }
    }

    // A month with no exact date is upcoming/planned rather than urgent today.
    return 'future';
  }

  const dueDateKey = parseDateOnlyKey(normalizedDueDate);

  if (!dueDateKey) {
    return 'today';
  }

  const todayKey = getLocalDateKey(today);

  if (dueDateKey < todayKey) {
    return 'overdue';
  }

  if (dueDateKey > todayKey) {
    return 'future';
  }

  return 'today';
}
