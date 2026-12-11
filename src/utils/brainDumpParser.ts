import type { Child } from '../models/Child';
import type { TaskLifeArea } from '../models/Task';

export type BrainDumpTaskDraft = {
  id: string;
  kind: 'task';
  title: string;
  lifeArea: TaskLifeArea;
  dueDate?: string;
  assignedTo?: string;
  selected: boolean;
};

export type BrainDumpGroceryDraft = {
  id: string;
  kind: 'grocery';
  itemName: string;
  category: string;
  isRecurring: boolean;
  selected: boolean;
};

export type BrainDumpScheduleDraft = {
  id: string;
  kind: 'schedule';
  title: string;
  childId?: string;
  childName?: string;
  startTime: string;
  endTime: string;
  recurring: boolean;
  recurrenceRule: string | null;
  notes?: string;
  selected: boolean;
};

export type BrainDumpMedicineDraft = {
  id: string;
  kind: 'medicine';
  personName: string;
  childId?: string;
  medicineName: string;
  dosage: string;
  times: string[];
  refillReminderThreshold: number;
  selected: boolean;
};

export type BrainDumpItemDraft =
  | BrainDumpTaskDraft
  | BrainDumpGroceryDraft
  | BrainDumpScheduleDraft
  | BrainDumpMedicineDraft;

export type BrainDumpResult = {
  items: BrainDumpItemDraft[];
};

const GROCERY_CATEGORY_KEYWORDS: Array<{ category: string; keywords: string[] }> = [
  {
    category: 'dairy',
    keywords: ['milk', 'cheese', 'yogurt', 'butter', 'cream', 'eggs', 'egg']
  },
  {
    category: 'produce',
    keywords: [
      'apple',
      'apples',
      'banana',
      'bananas',
      'berries',
      'spinach',
      'lettuce',
      'tomato',
      'tomatoes',
      'avocado',
      'carrots',
      'grapes',
      'fruit',
      'veggies',
      'vegetables',
      'broccoli',
      'oranges'
    ]
  },
  {
    category: 'bakery',
    keywords: ['bread', 'bagels', 'muffins', 'rolls', 'tortillas', 'buns']
  },
  {
    category: 'frozen',
    keywords: ['ice cream', 'frozen', 'nuggets', 'waffles', 'peas']
  },
  {
    category: 'household',
    keywords: [
      'diaper',
      'diapers',
      'wipes',
      'paper towels',
      'toilet paper',
      'detergent',
      'soap',
      'shampoo',
      'trash bags',
      'dish soap',
      'tissues'
    ]
  }
];

const WORK_KEYWORDS = [
  'client',
  'zoom',
  'meeting',
  'call',
  'slides',
  'deck',
  'email',
  'invoice',
  'report',
  'proposal',
  'slack',
  'standup',
  'presentation',
  'project',
  'deadline',
  'boss',
  'team',
  'work',
  'freelance',
  'resume',
  'apply',
  'application',
  'submit',
  'blog',
  'post'
];

const HOUSEHOLD_KEYWORDS = [
  'laundry',
  'dishes',
  'clean',
  'vacuum',
  'trash',
  'bill',
  'bills',
  'rent',
  'mortgage',
  'plumber',
  'dinner',
  'lunch',
  'cook',
  'mail',
  'package',
  'groceries',
  'costco',
  'target',
  'errand',
  'taxes',
  'utilities'
];

const KID_TASK_KEYWORDS = [
  'school',
  'teacher',
  'permission slip',
  'homework',
  'cleats',
  'backpack',
  'lunchbox',
  'pediatrician',
  'daycare',
  'tuition',
  'camp',
  'uniform',
  'recital',
  'diaper bag',
  'enrollment',
  'vaccine',
  'checkup',
  'birthday',
  'baby',
  'toddler',
  'kids',
  'child'
];

const SCHEDULE_KEYWORDS = [
  'practice',
  'lesson',
  'lessons',
  'pickup',
  'pick up',
  'drop-off',
  'drop off',
  'dropoff',
  'piano',
  'soccer',
  'swim',
  'swimming',
  'ballet',
  'dance',
  'gymnastics',
  'karate',
  'tutoring',
  'playdate',
  'nap',
  'bedtime',
  'storytime',
  'school',
  'assembly'
];

const MEDICINE_KEYWORDS = [
  'vitamin',
  'vitamins',
  'syrup',
  'antibiotic',
  'medicine',
  'meds',
  'inhaler',
  'drops',
  'tablet',
  'tablets',
  'probiotic',
  'allergy',
  'tylenol',
  'ibuprofen',
  'dose'
];

function capitalizeFirst(text: string) {
  const trimmed = text.trim();
  if (!trimmed) {
    return '';
  }

  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function guessGroceryCategory(itemName: string): string {
  const normalized = itemName.toLowerCase();

  for (const group of GROCERY_CATEGORY_KEYWORDS) {
    if (group.keywords.some((keyword) => normalized.includes(keyword))) {
      return group.category;
    }
  }

  return 'pantry';
}

function formatTime12Hour(hour: number, minutes: number, meridiem: string) {
  const normalizedMeridiem = meridiem.toUpperCase();
  const paddedMinutes = String(minutes).padStart(2, '0');
  return `${hour}:${paddedMinutes} ${normalizedMeridiem}`;
}

function addOneHour(hour: number, minutes: number, meridiem: string) {
  const normalizedMeridiem = meridiem.toUpperCase();
  let totalMinutes = (hour === 12 ? 0 : hour) * 60 + minutes + (normalizedMeridiem === 'PM' ? 720 : 0);
  totalMinutes = (totalMinutes + 60) % (24 * 60);
  const nextMeridiem = totalMinutes >= 720 ? 'PM' : 'AM';
  const rawHour = Math.floor(totalMinutes / 60) % 12;
  const nextHour = rawHour === 0 ? 12 : rawHour;
  const nextMinutes = totalMinutes % 60;

  return formatTime12Hour(nextHour, nextMinutes, nextMeridiem);
}

function extractTimeRange(text: string): {
  startTime: string;
  endTime: string;
  matchedText: string;
} | null {
  const rangeMatch = text.match(
    /\b(?:from\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:-|to)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i
  );

  if (rangeMatch) {
    const startHour = Number(rangeMatch[1]);
    const startMinutes = Number(rangeMatch[2] ?? '0');
    const endHour = Number(rangeMatch[4]);
    const endMinutes = Number(rangeMatch[5] ?? '0');
    const endMeridiem = rangeMatch[6].toUpperCase();
    const startMeridiem = (rangeMatch[3] ?? endMeridiem).toUpperCase();

    if (
      startHour >= 1 &&
      startHour <= 12 &&
      endHour >= 1 &&
      endHour <= 12 &&
      startMinutes <= 59 &&
      endMinutes <= 59
    ) {
      return {
        startTime: formatTime12Hour(startHour, startMinutes, startMeridiem),
        endTime: formatTime12Hour(endHour, endMinutes, endMeridiem),
        matchedText: rangeMatch[0]
      };
    }
  }

  const singleMatch = text.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);

  if (singleMatch) {
    const hour = Number(singleMatch[1]);
    const minutes = Number(singleMatch[2] ?? '0');
    const meridiem = singleMatch[3].toUpperCase();

    if (hour >= 1 && hour <= 12 && minutes <= 59) {
      return {
        startTime: formatTime12Hour(hour, minutes, meridiem),
        endTime: addOneHour(hour, minutes, meridiem),
        matchedText: singleMatch[0]
      };
    }
  }

  return null;
}

function extractRecurrence(text: string): { recurring: boolean; recurrenceRule: string | null } {
  const everyMatch = text.match(
    /\b(every\s+(?:weekday|day|morning|evening|night|monday|tuesday|wednesday|thursday|friday|saturday|sunday)s?)\b/i
  );

  if (everyMatch) {
    return { recurring: true, recurrenceRule: everyMatch[1].toLowerCase() };
  }

  if (/\b(daily|weekdays|weekly)\b/i.test(text)) {
    const match = text.match(/\b(daily|weekdays|weekly)\b/i);
    return { recurring: true, recurrenceRule: match ? match[1].toLowerCase() : 'recurring' };
  }

  return { recurring: false, recurrenceRule: null };
}

function matchChildInText(text: string, children: Child[]): Child | undefined {
  const normalized = text.toLowerCase();

  for (const child of children) {
    const name = child.name.trim();
    if (!name || name.toLowerCase() === 'child') {
      continue;
    }

    const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escapedName}(?:'s)?\\b`, 'i').test(normalized)) {
      return child;
    }
  }

  return undefined;
}

const CANONICAL_MONTH_NAMES: Record<string, string> = {
  jan: 'January',
  january: 'January',
  feb: 'February',
  february: 'February',
  mar: 'March',
  march: 'March',
  apr: 'April',
  april: 'April',
  may: 'May',
  jun: 'June',
  june: 'June',
  jul: 'July',
  july: 'July',
  aug: 'August',
  august: 'August',
  sep: 'September',
  sept: 'September',
  september: 'September',
  oct: 'October',
  october: 'October',
  nov: 'November',
  november: 'November',
  dec: 'December',
  december: 'December'
};

const MONTH_NUMBER_BY_NAME: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12
};

function formatDateKey(year: number, month: number, day: number): string | null {
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function inferYearForMonthDay(month: number, day: number, now = new Date()) {
  const currentYear = now.getFullYear();
  const candidate = new Date(currentYear, month - 1, day);
  const startOfToday = new Date(currentYear, now.getMonth(), now.getDate());
  return candidate < startOfToday ? currentYear + 1 : currentYear;
}

function stripMatchedDate(text: string, matched: string) {
  return text
    .replace(matched, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[,\s-]+|[,\s-]+$/g, '')
    .trim();
}

function extractDueDate(text: string, now = new Date()): { dueDate?: string; cleanedText: string } {
  // 1. ISO date: YYYY-MM-DD (e.g., 2026-12-19)
  const isoMatch = text.match(/\b(?:on\s+|by\s+|for\s+)?(\d{4})-(\d{2})-(\d{2})\b/i);
  if (isoMatch) {
    const formatted = formatDateKey(
      Number(isoMatch[1]),
      Number(isoMatch[2]),
      Number(isoMatch[3])
    );
    if (formatted) {
      return { dueDate: formatted, cleanedText: stripMatchedDate(text, isoMatch[0]) };
    }
  }

  // 2. Month Day[, YYYY] (e.g., Dec 19 2026, December 19, 2026, on Jan 5th)
  const monthDayMatch = text.match(
    /\b(?:(?:on|by|for)\s+)?(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b/i
  );
  if (monthDayMatch) {
    const month = MONTH_NUMBER_BY_NAME[monthDayMatch[1].toLowerCase()];
    const day = Number(monthDayMatch[2]);
    const year = monthDayMatch[3]
      ? Number(monthDayMatch[3])
      : inferYearForMonthDay(month, day, now);
    const formatted = formatDateKey(year, month, day);
    if (formatted) {
      return { dueDate: formatted, cleanedText: stripMatchedDate(text, monthDayMatch[0]) };
    }
  }

  // 3. Day Month [YYYY] (e.g., 19 Dec 2026, 19 December)
  const dayMonthMatch = text.match(
    /\b(?:(?:on|by|for)\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)\.?(?:,?\s+(\d{4}))?\b/i
  );
  if (dayMonthMatch) {
    const day = Number(dayMonthMatch[1]);
    const month = MONTH_NUMBER_BY_NAME[dayMonthMatch[2].toLowerCase()];
    const year = dayMonthMatch[3]
      ? Number(dayMonthMatch[3])
      : inferYearForMonthDay(month, day, now);
    const formatted = formatDateKey(year, month, day);
    if (formatted) {
      return { dueDate: formatted, cleanedText: stripMatchedDate(text, dayMonthMatch[0]) };
    }
  }

  // 4. Numeric slash date: MM/DD[/YYYY] (e.g., 12/19/2026)
  const slashMatch = text.match(/\b(?:(?:on|by|for)\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/i);
  if (slashMatch) {
    const month = Number(slashMatch[1]);
    const day = Number(slashMatch[2]);
    let year = slashMatch[3] ? Number(slashMatch[3]) : inferYearForMonthDay(month, day, now);
    if (year < 100) {
      year += 2000;
    }
    const formatted = formatDateKey(year, month, day);
    if (formatted) {
      return { dueDate: formatted, cleanedText: stripMatchedDate(text, slashMatch[0]) };
    }
  }

  // 5. Month only (e.g., in January, December 2026)
  const monthMatch = text.match(
    /\b(?:(?:in|by|for|this|next)\s+)?(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)\.?(?:\s+(\d{4}))?\b/i
  );

  if (monthMatch) {
    const canonicalMonth = CANONICAL_MONTH_NAMES[monthMatch[1].toLowerCase()];
    const yearSuffix = monthMatch[2] ? ` ${monthMatch[2]}` : '';
    return {
      dueDate: `${canonicalMonth}${yearSuffix}`,
      cleanedText: stripMatchedDate(text, monthMatch[0])
    };
  }

  const patterns: Array<{ regex: RegExp; label: string }> = [
    { regex: /\btonight\b/i, label: 'Tonight' },
    { regex: /\btoday\b/i, label: 'Today' },
    { regex: /\btomorrow\b/i, label: 'Tomorrow' },
    { regex: /\bnext\s+month\b/i, label: 'Next month' },
    { regex: /\bnext\s+week\b/i, label: 'Next week' },
    { regex: /\b(?:on\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i, label: '' }
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern.regex);
    if (match) {
      const label = pattern.label || capitalizeFirst(match[1]);
      return { dueDate: label, cleanedText: stripMatchedDate(text, match[0]) };
    }
  }

  return { cleanedText: text };
}

function splitIntoClauses(rawText: string): string[] {
  const cleaned = rawText
    .replace(/\r\n/g, '\n')
    .replace(/[•\-*]\s+/g, '\n')
    .trim();

  if (!cleaned) {
    return [];
  }

  const primaryParts = cleaned
    .split(/(?:\n+|;\s*|\.\s+)/)
    .map((part) => part.trim())
    .filter(Boolean);

  const clauses: string[] = [];

  for (const part of primaryParts) {
    // Split on ", and " or ", " followed by a new action/trigger verb, child name, or timed clause.
    const subParts = part.split(
      /,\s+(?:and\s+)?(?=(?:remind|ask|tell|have|buy|get|pick\s+up|need|we(?:'re| are)\s+out\s+of|out\s+of|add|schedule|give|take|call|email|send|book|pay|pack|finish|prep|review|submit|clean|do|make|check|[A-Z][a-z]+\s+has\b|[^,]*\b\d{1,2}(?::\d{2})?\s*(?:am|pm)\b))/i
    );

    for (const subPart of subParts) {
      const andSplit = subPart.split(
        /\s+and\s+(?=(?:remind|ask|tell|have|buy|pick\s+up|we(?:'re| are)\s+out\s+of|out\s+of|add|schedule|give|take|call|email|send|book|pay|pack|finish|prep|review|submit|[A-Z][a-z]+\s+has\b))/i
      );

      for (const piece of andSplit) {
        const trimmed = piece.replace(/^and\s+/i, '').trim();
        if (trimmed) {
          clauses.push(trimmed);
        }
      }
    }
  }

  return clauses;
}

function tryParseGroceryClause(clause: string, nextId: () => string): BrainDumpGroceryDraft[] | null {
  const groceryPrefixMatch = clause.match(
    /^(?:(?:we(?:'re|\s+are)\s+out\s+of)|(?:out\s+of)|(?:need\s+to\s+buy)|(?:buy)|(?:grab)|(?:pick\s+up)|(?:get\s+more)|(?:add))\s+(.+?)(?:\s+(?:at|from|to)\s+(?:the\s+)?(?:grocery|groceries|store|shopping\s+list|costco|target|walmart|supermarket))?$/i
  );

  if (!groceryPrefixMatch) {
    return null;
  }

  const rawItemsText = groceryPrefixMatch[1]
    .replace(/\s+(?:to\s+the\s+grocery\s+list|to\s+groceries|to\s+shopping|from\s+the\s+store)$/i, '')
    .trim();

  // Avoid stealing schedule pickups like "pick up Emma at 3pm"
  if (/\b\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/i.test(rawItemsText)) {
    return null;
  }

  // Avoid stealing task phrases starting with "pick up" when clearly not a grocery item
  if (/^pick\s+up\b/i.test(clause) && /\b(from\s+school|from\s+daycare|from\s+practice|cleats|folder)\b/i.test(clause)) {
    return null;
  }

  const itemNames = rawItemsText
    .split(/(?:,\s*and\s+|,\s*|\s+and\s+)/i)
    .map((item) => item.replace(/^(?:some|more|a|an)\s+/i, '').trim())
    .filter((item) => item.length > 0 && item.length <= 45);

  if (itemNames.length === 0) {
    return null;
  }

  const isRecurring = /\b(weekly|every\s+week|recurring|always|staple)\b/i.test(clause);

  return itemNames.map((itemName) => ({
    id: nextId(),
    kind: 'grocery',
    itemName: capitalizeFirst(itemName),
    category: guessGroceryCategory(itemName),
    isRecurring,
    selected: true
  }));
}

function tryParseMedicineClause(
  clause: string,
  children: Child[],
  nextId: () => string
): BrainDumpMedicineDraft | null {
  const normalized = clause.toLowerCase();
  const hasMedicineKeyword = MEDICINE_KEYWORDS.some((keyword) => normalized.includes(keyword));
  const hasGiveOrTake = /^(?:give|take|remember\s+to\s+(?:give|take))\b/i.test(clause);

  if (!hasMedicineKeyword || !hasGiveOrTake) {
    return null;
  }

  const matchedChild = matchChildInText(clause, children);
  const timeRange = extractTimeRange(clause);
  const dosageMatch = clause.match(
    /\b(\d+(?:\.\d+)?\s*(?:ml|mg|mcg|drops?|tablets?|pills?|gumm(?:y|ies)|packets?|puffs?|tsp|tbsp))\b/i
  );

  let personName = 'Mom';
  let childId: string | undefined;

  if (matchedChild) {
    personName = matchedChild.name;
    childId = matchedChild.id;
  } else if (/\b(?:child|kid|kids|baby|toddler|son|daughter)\b/i.test(clause) || /^give\b/i.test(clause)) {
    personName = children[0]?.name ?? 'Child';
    childId = children[0]?.id;
  }

  let medicineName = clause
    .replace(/^(?:remember\s+to\s+)?(?:give|take)\s+/i, '')
    .replace(new RegExp(`^${personName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:'s)?\\s+`, 'i'), '')
    .replace(/^(?:the\s+)?(?:child|kid|baby|my)\s+/i, '');

  if (dosageMatch) {
    medicineName = medicineName.replace(dosageMatch[0], ' ');
  }

  if (timeRange) {
    medicineName = medicineName.replace(timeRange.matchedText, ' ');
  }

  medicineName = medicineName
    .replace(/\b(every\s+day|daily|tonight|today|morning|evening)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    id: nextId(),
    kind: 'medicine',
    personName,
    childId,
    medicineName: capitalizeFirst(medicineName || 'Medicine routine'),
    dosage: dosageMatch ? dosageMatch[1].trim() : 'Confirm dosage',
    times: [timeRange ? timeRange.startTime : '8:00 AM'],
    refillReminderThreshold: 3,
    selected: true
  };
}

function tryParseScheduleClause(
  clause: string,
  children: Child[],
  nextId: () => string
): BrainDumpScheduleDraft | null {
  const timeRange = extractTimeRange(clause);

  if (!timeRange) {
    return null;
  }

  const normalized = clause.toLowerCase();
  const matchedChild = matchChildInText(clause, children);
  const hasScheduleKeyword = SCHEDULE_KEYWORDS.some((keyword) => normalized.includes(keyword));
  const startsWithDelegation = /^(?:remind|ask|tell|have)\s+[a-z]+\s+to\b/i.test(clause);

  if (startsWithDelegation || (!matchedChild && !hasScheduleKeyword)) {
    return null;
  }

  const { recurring, recurrenceRule } = extractRecurrence(clause);
  const targetChild = matchedChild ?? children[0];

  let title = clause
    .replace(timeRange.matchedText, ' ')
    .replace(/\b(every\s+(?:weekday|day|morning|evening|night|monday|tuesday|wednesday|thursday|friday|saturday|sunday)s?|daily|weekdays|weekly)\b/gi, ' ')
    .replace(/^schedule\s+/i, '');

  if (matchedChild) {
    const escapedName = matchedChild.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    title = title.replace(new RegExp(`\\b${escapedName}(?:'s)?\\s+(?:has\\s+)?`, 'i'), '');
  }

  title = title.replace(/\s+/g, ' ').replace(/^[,\s-]+|[,\s-]+$/g, '').trim();

  return {
    id: nextId(),
    kind: 'schedule',
    title: capitalizeFirst(title || 'Kid activity'),
    childId: targetChild?.id,
    childName: targetChild?.name,
    startTime: timeRange.startTime,
    endTime: timeRange.endTime,
    recurring,
    recurrenceRule,
    selected: true
  };
}

function parseTaskClause(
  clause: string,
  children: Child[],
  nextId: () => string
): BrainDumpTaskDraft {
  let workingText = clause.trim();
  let assignedTo: string | undefined;

  const delegateMatch = workingText.match(
    /^(?:remind|ask|tell|have)\s+([A-Za-z][A-Za-z'-]*)\s+to\s+(.+)$/i
  );

  if (delegateMatch) {
    const candidateAssignee = delegateMatch[1].trim();
    if (candidateAssignee.toLowerCase() !== 'me') {
      assignedTo = capitalizeFirst(candidateAssignee);
    }
    workingText = delegateMatch[2].trim();
  } else {
    const prefixAssigneeMatch = workingText.match(/^for\s+([A-Za-z][A-Za-z'-]*)\s*:\s*(.+)$/i);
    if (prefixAssigneeMatch) {
      assignedTo = capitalizeFirst(prefixAssigneeMatch[1].trim());
      workingText = prefixAssigneeMatch[2].trim();
    }
  }

  const { dueDate, cleanedText } = extractDueDate(workingText);
  const normalized = clause.toLowerCase();
  const matchedChild = matchChildInText(clause, children);

  let lifeArea: TaskLifeArea = 'household';
  if (WORK_KEYWORDS.some((keyword) => normalized.includes(keyword))) {
    lifeArea = 'work';
  } else if (
    matchedChild ||
    KID_TASK_KEYWORDS.some((keyword) => normalized.includes(keyword))
  ) {
    lifeArea = 'kid';
  } else if (/\b(workout|stretch|walk|dentist|doctor|therapy|journal|self|rest)\b/i.test(normalized)) {
    lifeArea = 'self';
  } else if (HOUSEHOLD_KEYWORDS.some((keyword) => normalized.includes(keyword))) {
    lifeArea = 'household';
  }

  return {
    id: nextId(),
    kind: 'task',
    title: capitalizeFirst(cleanedText || workingText),
    lifeArea,
    dueDate,
    assignedTo,
    selected: true
  };
}

export function parseBrainDumpText(rawText: string, children: Child[] = []): BrainDumpResult {
  const clauses = splitIntoClauses(rawText);
  let draftCounter = 0;
  const nextId = () => {
    draftCounter += 1;
    return `draft-${draftCounter}`;
  };

  const items: BrainDumpItemDraft[] = [];

  for (const clause of clauses) {
    const medicineDraft = tryParseMedicineClause(clause, children, nextId);
    if (medicineDraft) {
      items.push(medicineDraft);
      continue;
    }

    const scheduleDraft = tryParseScheduleClause(clause, children, nextId);
    if (scheduleDraft) {
      items.push(scheduleDraft);
      continue;
    }

    const groceryDrafts = tryParseGroceryClause(clause, nextId);
    if (groceryDrafts) {
      items.push(...groceryDrafts);
      continue;
    }

    items.push(parseTaskClause(clause, children, nextId));
  }

  return { items };
}
