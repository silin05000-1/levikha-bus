'use strict';

/* ------------------------------------------------------------------ *
 *  Настройки
 * ------------------------------------------------------------------ */

// Ссылка на внешнее расписание. Пока пустая — приложение работает
// полностью офлайн. Если указать URL, кэш будет обновляться в фоне.
const REMOTE_SCHEDULE_URL = '';
const LOCAL_SCHEDULE_URL = 'schedule.json';

const STORAGE_SCHEDULE = 'levikha-bus:schedule:v1';
const STORAGE_DIRECTION = 'levikha-bus:direction';
const STORAGE_TRAIN_DIRECTION = 'levikha-bus:train-direction';
const STORAGE_FONT_SIZE = 'levikha-bus:font-size';
const STORAGE_THEME = 'levikha-bus:theme';
const STORAGE_REMINDER_MINUTES = 'levikha-bus:reminder-minutes';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const SPLASH_DURATION_MS = 2500;
const DEFAULT_REMINDER_MINUTES = 15;
const REMINDER_MINUTE_OPTIONS = [10, 15, 20, 30];
const REMINDER_CHANNEL_ID = 'levikha-bus-reminders';
const TRANSPORT_BUS = 'bus';
const TRANSPORT_TRAIN = 'train';
const FONT_SIZE_OPTIONS = ['normal', 'lg', 'xl'];
const THEME_OPTIONS = ['system', 'light', 'dark'];

const TIME_ZONE = 'Asia/Yekaterinburg';
const HOLIDAY_SCHEDULE_START = '2026-12-31';
const HOLIDAY_SCHEDULE_END = '2027-01-10';
const NO_SERVICE_DATE = '2027-01-01';
const HOLIDAY_BANNER_TEXT = 'Праздничное расписание: 31 декабря 2026 г. и 2–10 января 2027 г. 1 января рейсов нет.';

const RUSSIAN_HOLIDAYS_MMDD = new Set([
  '01-01', '01-02', '01-03', '01-04', '01-05', '01-06', '01-07', '01-08',
  '02-23', '03-08', '05-01', '05-09', '06-12', '11-04'
]);

const WEEKDAYS = [
  'воскресенье',
  'понедельник',
  'вторник',
  'среда',
  'четверг',
  'пятница',
  'суббота'
];

// Резервная копия расписания на случай, если schedule.json недоступен
// (например, страница открыта напрямую с диска и fetch заблокирован).
const HOLIDAY_TRIPS = {
  'levikha-kirovgrad': [
    { time: '08:55', days: 'daily' },
    { time: '12:45', days: 'daily' },
    { time: '15:10', days: 'daily' }
  ],
  'kirovgrad-levikha': [
    { time: '08:05', days: 'daily' },
    { time: '11:50', days: 'daily' },
    { time: '14:20', days: 'daily' }
  ]
};

const DEFAULT_SCHEDULE = {
  version: 3,
  updated: '2026-12-28',
  routes: [
    {
      id: '145',
      number: '145',
      name: 'Лёвиха — Нижний Тагил',
      carrier: 'ООО «АВТОСИСТЕМЫ»',
      capacity: 16,
      fare: 177.5,
      baggage: 62
    },
    { id: '116', number: '116', name: 'Лёвиха — Кировград' }
  ],
  directions: [
    {
      id: 'levikha-tagil',
      routeId: '145',
      from: 'Лёвиха',
      to: 'Нижний Тагил',
      tabLabel: 'Лёвиха → Н. Тагил',
      durationMin: 70,
      trips: [
        { time: '06:35', arrival: '07:45', days: 'weekdays' },
        { time: '09:50', arrival: '11:00', days: 'daily' },
        { time: '13:50', arrival: '15:00', days: 'daily' },
        { time: '19:10', arrival: '20:20', days: 'daily' }
      ]
    },
    {
      id: 'tagil-levikha',
      routeId: '145',
      from: 'Нижний Тагил',
      to: 'Лёвиха',
      tabLabel: 'Н. Тагил → Лёвиха',
      durationMin: 70,
      onlineCheckUrl: 'https://www.avtovokzal.org/otpr/',
      trips: [
        { time: '08:20', arrival: '09:30', days: 'daily' },
        { time: '12:35', arrival: '13:45', days: 'daily' },
        { time: '17:53', arrival: '19:03', days: 'daily' }
      ]
    },
    {
      id: 'levikha-kirovgrad',
      routeId: '116',
      from: 'Лёвиха',
      to: 'Кировград',
      tabLabel: 'Лёвиха → Кировград',
      durationMin: 45,
      trips: [
        { time: '06:45', days: 'weekdays', excludeHolidays: true },
        { time: '08:55', days: 'daily' },
        { time: '10:35', days: 'daily' },
        { time: '12:45', days: 'daily' },
        { time: '15:10', days: 'daily' },
        { time: '18:05', days: 'daily', condition: 'С заездом в п. Тепловая (пер. Лесная — Свердлова, 20) кроме пн и чт', extraStops: ['п. Тепловая (пер. Лесная — Свердлова, 20)'], extraStopsAfter: 'поворот на п. Тепловая', extraStopsExceptDays: [1, 4] }
      ]
    },
    {
      id: 'kirovgrad-levikha',
      routeId: '116',
      from: 'Кировград',
      to: 'Лёвиха',
      tabLabel: 'Кировград → Лёвиха',
      durationMin: 45,
      trips: [
        { time: '06:00', days: 'weekdays', excludeHolidays: true },
        { time: '08:05', days: 'daily' },
        { time: '09:45', days: 'daily', condition: 'С заездом в п. Тепловая (пер. Лесная — Свердлова, 20) кроме пн и чт', extraStops: ['п. Тепловая (пер. Лесная — Свердлова, 20)'], extraStopsAfter: 'поворот на п. Тепловая', extraStopsExceptDays: [1, 4] },
        { time: '11:50', days: 'daily' },
        { time: '14:20', days: 'daily' },
        { time: '17:15', days: 'daily' }
      ]
    }
  ]
};

const BUS_ROUTE_STOPS = {
  'levikha-tagil': [
    'Лёвиха (центр)',
    'п. Аник',
    'ст. Быньговский',
    'поворот на п. Анатольская',
    'п. Анатольская',
    'поворот на Грань',
    'Ленёвка',
    'с. Николо-Павловское',
    'Нижний Тагил (автовокзал)'
  ],
  'tagil-levikha': [
    'Нижний Тагил (автовокзал)',
    'с. Николо-Павловское',
    'Ленёвка',
    'поворот на Грань',
    'п. Анатольская',
    'поворот на п. Анатольская',
    'ст. Быньговский',
    'п. Аник',
    'Лёвиха (центр)'
  ],
  'levikha-kirovgrad': [
    'Лёвиха (центр)',
    'Лёвиха ул. Пушкина',
    'Лёвиха ул. Ударников',
    'Лёвиха ул. 8 Марта',
    'п. Карпушиха ул. Челюскинцев',
    'п. Карпушиха центр',
    'п. Карпушиха ул. Свердлова',
    'п. Карпушиха Леспромхоз',
    'Ломовский рудник',
    'поворот на п. Тепловая',
    'поворот на Ежовую',
    'п. Ежовский',
    'Сады-2',
    'Сады',
    'Вересовая',
    'АТТС / КЦТ',
    'магазин «Восход»',
    'Кировград (музыкальная школа / автостанция)'
  ],
  'kirovgrad-levikha': [
    'Кировград (музыкальная школа / автостанция)',
    'магазин «Восход»',
    'Вересовая',
    'Сады',
    'Сады-2',
    'п. Ежовский',
    'поворот на Ежовую',
    'поворот на п. Тепловая',
    'Ломовский рудник',
    'п. Карпушиха Леспромхоз',
    'п. Карпушиха ул. Свердлова',
    'п. Карпушиха центр',
    'п. Карпушиха ул. Челюскинцев',
    'Лёвиха ул. 8 Марта',
    'Лёвиха ул. Ударников',
    'Лёвиха ул. Пушкина',
    'Лёвиха (центр)'
  ]
};

const TRAIN_DIRECTIONS = [
  {
    id: 'train-byngovsky-yekaterinburg',
    transport: TRANSPORT_TRAIN,
    from: 'Быньговский',
    to: 'Екатеринбург',
    tabLabel: 'Быньговский → Екатеринбург',
    durationMin: 0,
    number: '',
    stops: [
      'ст. Быньговский',
      'Невьянск',
      'Таватуй',
      'Верх-Нейвинск',
      'Мурзинка',
      'Исеть',
      'Шувакиш',
      'ВИЗ',
      'Екатеринбург-Пасс.'
    ],
    trips: [
      { time: '05:48', days: 'daily', number: '6606', name: 'Нижний Тагил — Каменск-Уральский' },
      { time: '09:46', days: 'daily', number: '6450', name: 'Нижний Тагил — Екатеринбург-Пасс.' },
      { time: '11:02', days: 'daily', number: '6610', name: 'Нижний Тагил — Каменск-Уральский' },
      { time: '14:06', days: 'daily', number: '6446', name: 'Нижний Тагил — Керамик' },
      { time: '16:29', days: 'daily', number: '6448', name: 'Нижний Тагил — Керамик' },
      { time: '19:19', days: 'daily', number: '', name: 'Нижний Тагил — Екатеринбург-Пасс.' }
    ]
  },
  {
    id: 'train-byngovsky-tagil',
    transport: TRANSPORT_TRAIN,
    from: 'Быньговский',
    to: 'Нижний Тагил',
    tabLabel: 'Быньговский → Нижний Тагил',
    durationMin: 0,
    number: '',
    stops: [
      'ст. Быньговский',
      'Анатольская',
      'о.п. 382 км',
      'Шайтанка',
      'Старатель',
      'Нижний Тагил'
    ],
    trips: [
      { time: '06:32', days: 'daily', number: '6891/6892', name: 'Мурзинка — Нижний Тагил' },
      { time: '09:56', days: 'daily', number: '', name: 'Керамик — Нижний Тагил' },
      { time: '16:09', days: 'daily', number: '6455', name: 'Екатеринбург-Пасс. — Нижний Тагил' },
      { time: '17:36', days: 'daily', number: '6457', name: 'Екатеринбург-Пасс. — Нижний Тагил' },
      { time: '18:57', days: 'daily', number: '6459', name: 'Екатеринбург-Пасс. — Нижний Тагил' },
      { time: '21:54', days: 'daily', number: '', name: 'Екатеринбург-Пасс. — Нижний Тагил' }
    ]
  }
];

/* ------------------------------------------------------------------ *
 *  Состояние и элементы
 * ------------------------------------------------------------------ */

const state = {
  schedule: null,
  transport: TRANSPORT_BUS,
  directionId: null,
  nearestKey: '',
  lastDayKey: '',
  countdownEl: null,
  pendingReminderIds: new Set(),
  expandedTrips: new Set(),
  reminderMinutes: DEFAULT_REMINDER_MINUTES,
  selectedDate: null, // Date (start of day in TZ) for schedule view; null = today
  fontSize: 'normal',
  theme: 'system'
};

const els = {
  transportSwitch: document.getElementById('transport-switch'),
  tabs: document.getElementById('direction-tabs'),
  panel: document.getElementById('trips-panel'),
  nearest: document.getElementById('nearest-card'),
  list: document.getElementById('trips-list'),
  sub: document.getElementById('trips-sub'),
  today: document.getElementById('today-line'),
  error: document.getElementById('schedule-error'),
  onlineCheck: document.getElementById('online-check'),
  onlineCheckBtn: document.getElementById('online-check-btn'),
  routeInfo: document.getElementById('route-info'),
  trainNote: document.getElementById('train-note'),
  toast: document.getElementById('toast'),
  splash: document.getElementById('splash-screen'),
  helpBtn: document.getElementById('help-btn'),
  settingsBtn: document.getElementById('settings-btn'),
  helpModal: document.getElementById('help-modal'),
  settingsModal: document.getElementById('settings-modal'),
  holidayBanner: document.getElementById('holiday-banner'),
  tripDate: document.getElementById('trip-date'),
  datePrev: document.getElementById('date-prev'),
  dateNext: document.getElementById('date-next'),
  dateToday: document.getElementById('date-today'),
  dateNote: document.getElementById('date-note')
};

let toastTimer = null;
let splashTimer = null;

/* ------------------------------------------------------------------ *
 *  Утилиты времени
 * ------------------------------------------------------------------ */

const ymdFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

const weekdayFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  weekday: 'long'
});

const hmFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
});

const WEEKDAY_INDEX = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6
};

function parseTime(value) {
  const [hours, minutes] = String(value).split(':').map(Number);
  return hours * 60 + minutes;
}

function getTimeZoneOffsetMs(date, timeZone) {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  });
  const parts = dtf.formatToParts(date);
  const map = {};
  for (const part of parts) {
    if (part.type !== 'literal') map[part.type] = part.value;
  }
  const asUtc = Date.UTC(
    Number(map.year),
    Number(map.month) - 1,
    Number(map.day),
    Number(map.hour),
    Number(map.minute),
    Number(map.second)
  );
  return asUtc - date.getTime();
}

function zonedTimeToUtc(parts, timeZone = TIME_ZONE) {
  const utcGuess = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour || 0,
    parts.minute || 0,
    parts.second || 0,
    0
  );
  const guessDate = new Date(utcGuess);
  const offset = getTimeZoneOffsetMs(guessDate, timeZone);
  // second pass for DST edge cases (not relevant for Asia/Yekaterinburg but safe)
  const adjusted = new Date(utcGuess - offset);
  const offset2 = getTimeZoneOffsetMs(adjusted, timeZone);
  if (offset2 !== offset) {
    return new Date(utcGuess - offset2);
  }
  return adjusted;
}

function getZonedParts(date, timeZone = TIME_ZONE) {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'long',
    hourCycle: 'h23'
  });
  const parts = dtf.formatToParts(date);
  const map = {};
  for (const part of parts) {
    if (part.type !== 'literal') map[part.type] = part.value;
  }
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour),
    minute: Number(map.minute),
    second: Number(map.second),
    weekday: WEEKDAY_INDEX[map.weekday] ?? 0,
    ymd: `${map.year}-${map.month}-${map.day}`
  };
}

function formatTime(date) {
  const parts = getZonedParts(date, TIME_ZONE);
  return `${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`;
}

function startOfDay(date) {
  const parts = getZonedParts(date, TIME_ZONE);
  return zonedTimeToUtc({ year: parts.year, month: parts.month, day: parts.day, hour: 0, minute: 0, second: 0 }, TIME_ZONE);
}

function addDays(date, amount) {
  const parts = getZonedParts(date, TIME_ZONE);
  // Date.UTC normalizes day overflow across months and years.
  return zonedTimeToUtc(
    { year: parts.year, month: parts.month, day: parts.day + amount, hour: 0, minute: 0, second: 0 },
    TIME_ZONE
  );
}

function dateAtMinutes(day, minutes) {
  const parts = getZonedParts(day, TIME_ZONE);
  return zonedTimeToUtc(
    {
      year: parts.year,
      month: parts.month,
      day: parts.day,
      hour: Math.floor(minutes / 60),
      minute: minutes % 60,
      second: 0
    },
    TIME_ZONE
  );
}

function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * MINUTE);
}

function dayDiff(from, to) {
  const a = getZonedParts(from, TIME_ZONE);
  const b = getZonedParts(to, TIME_ZONE);
  const aUtc = Date.UTC(a.year, a.month - 1, a.day);
  const bUtc = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((bUtc - aUtc) / DAY);
}

function isWeekend(date) {
  const weekday = getZonedParts(date, TIME_ZONE).weekday;
  return weekday === 0 || weekday === 6;
}

function isRussianHoliday(date) {
  const parts = getZonedParts(date, TIME_ZONE);
  const month = String(parts.month).padStart(2, '0');
  const day = String(parts.day).padStart(2, '0');
  return RUSSIAN_HOLIDAYS_MMDD.has(`${month}-${day}`);
}

function dayKey(date) {
  const p = getZonedParts(date, TIME_ZONE);
  return `${p.year}-${p.month}-${p.day}`;
}

function ymd(date) {
  return getZonedParts(date, TIME_ZONE).ymd;
}

function isHolidayScheduleDate(date) {
  const d = ymd(date);
  return d >= HOLIDAY_SCHEDULE_START && d <= HOLIDAY_SCHEDULE_END && d !== NO_SERVICE_DATE;
}

function isNoServiceDate(date) {
  return ymd(date) === NO_SERVICE_DATE;
}

function isHolidayWindowDate(date) {
  const d = ymd(date);
  return d >= HOLIDAY_SCHEDULE_START && d <= HOLIDAY_SCHEDULE_END;
}

function getHolidayNotice(date) {
  if (isNoServiceDate(date)) {
    return { tone: 'danger', text: 'Сегодня автобусных рейсов нет. 1 января 2027 года рейсов нет; со 2 января по праздничному расписанию.' };
  }
  if (isHolidayScheduleDate(date)) {
    return { tone: 'festive', text: HOLIDAY_BANNER_TEXT };
  }
  return null;
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function plural(count, forms) {
  const tail = Math.abs(count) % 100;
  const last = tail % 10;
  if (tail > 10 && tail < 20) return forms[2];
  if (last === 1) return forms[0];
  if (last >= 2 && last <= 4) return forms[1];
  return forms[2];
}

function durationLabel(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} мин`;
  if (minutes === 0) return `${hours} ч`;
  return `${hours} ч ${minutes} мин`;
}

function tripArrival(trip, departure, fallbackMinutes) {
  if (trip && typeof trip.arrival === 'string') {
    const arrival = dateAtMinutes(startOfDay(departure), parseTime(trip.arrival));
    if (arrival.getTime() < departure.getTime()) {
      arrival.setDate(arrival.getDate() + 1);
    }
    return arrival;
  }

  return addMinutes(departure, fallbackMinutes);
}

function travelMinutes(departure, arrival, fallbackMinutes) {
  const minutes = Math.round((arrival.getTime() - departure.getTime()) / MINUTE);
  return minutes > 0 ? minutes : fallbackMinutes;
}

function formatMoney(value) {
  if (value === null || value === undefined || value === '') return '';

  const amount = Number(value);
  if (!Number.isFinite(amount)) return '';

  return `${new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount)} ₽`;
}

function routeFor(direction) {
  return (
    (state.schedule && state.schedule.routes
      ? state.schedule.routes
      : []
    ).find((item) => item.id === direction.routeId) || null
  );
}

function hasRouteInfo(route) {
  return Boolean(
    route &&
      (route.carrier ||
        route.capacity ||
        formatMoney(route.fare) ||
        formatMoney(route.baggage))
  );
}

function reminderIdFor(direction, departure) {
  const source = `${direction.id}|${departure.getTime()}`;
  let hash = 2166136261;

  for (let index = 0; index < source.length; index += 1) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return ((hash >>> 0) % 2147483646) + 1;
}

function getCapacitorPlugin(name) {
  const capacitor = window.Capacitor;
  if (!capacitor || !capacitor.Plugins) return null;
  return capacitor.Plugins[name] || null;
}

const BELL_ICON = `
  <svg class="bell-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"></path>
    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
  </svg>
`;

/* ------------------------------------------------------------------ *
 *  Работа с расписанием
 * ------------------------------------------------------------------ */

function getEffectiveTrips(direction, date) {
  if (!direction) return [];
  if (isTrainDirection(direction)) return direction.trips || [];

  // Holiday rules apply to bus routes. Jan 1: no bus service.
  if (isNoServiceDate(date)) return [];

  // Kirovgrad-Levikha route gets special holiday schedule on specified dates.
  const holidayTrips = HOLIDAY_TRIPS[direction.id];
  if (holidayTrips && isHolidayScheduleDate(date)) {
    // Return copies so we don't mutate templates.
    return holidayTrips.map((t) => ({ ...t }));
  }

  return direction.trips || [];
}

function tripRunsOn(trip, date, direction) {
  if (!trip) return false;
  if (direction && !isTrainDirection(direction) && isNoServiceDate(date)) return false;
  if (trip.days === 'daily') return true;
  if (isWeekend(date)) return false;
  if (trip.excludeHolidays && isRussianHoliday(date)) return false;
  return true;
}

function findNextTrip(direction, now) {
  const today = startOfDay(now);

  for (let offset = 0; offset <= 14; offset += 1) {
    const day = addDays(today, offset);
    const trips = getEffectiveTrips(direction, day);

    for (const trip of trips) {
      if (!tripRunsOn(trip, day, direction)) continue;

      const departure = dateAtMinutes(day, parseTime(trip.time));
      if (departure.getTime() < now.getTime()) continue;

      return {
        trip,
        departure,
        arrival: tripArrival(trip, departure, direction.durationMin),
        offset
      };
    }
  }

  return null;
}

function findNextTripOnDate(direction, day) {
  const trips = getEffectiveTrips(direction, day);
  let nearest = null;

  for (const trip of trips) {
    if (!tripRunsOn(trip, day, direction)) continue;
    const departure = dateAtMinutes(day, parseTime(trip.time));
    if (!nearest || departure.getTime() < nearest.departure.getTime()) {
      nearest = {
        trip,
        departure,
        arrival: tripArrival(trip, departure, direction.durationMin),
        offset: dayDiff(startOfDay(new Date()), day)
      };
    }
  }

  return nearest;
}

function formatCountdown(departure, now) {
  const offset = dayDiff(now, departure);

  if (offset <= 0) {
    const diff = departure.getTime() - now.getTime();

    if (diff < 30 * 1000) return 'Сейчас';

    const minutes = Math.ceil(diff / MINUTE);
    if (minutes < 60) return `Через ${minutes} мин`;

    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest === 0 ? `Через ${hours} ч` : `Через ${hours} ч ${rest} мин`;
  }

  const time = formatTime(departure);
  if (offset === 1) return `Завтра в ${time}`;
  if (offset === 2) return `Послезавтра в ${time}`;
  return `В ${WEEKDAYS[getZonedParts(departure, TIME_ZONE).weekday]} в ${time}`;
}

function formatDayTag(departure, now) {
  const offset = dayDiff(now, departure);
  if (offset === 0) return 'Сегодня';
  if (offset === 1) return 'Завтра';
  if (offset === 2) return 'Послезавтра';
  return capitalize(WEEKDAYS[getZonedParts(departure, TIME_ZONE).weekday]);
}

function formatArrival(departure, arrival) {
  let text = formatTime(arrival);
  const extraDays = dayDiff(departure, arrival);
  if (extraDays > 0) text += ` +${extraDays} д`;
  return text;
}

function isValidSchedule(data) {
  return Boolean(
    data &&
      Array.isArray(data.directions) &&
      data.directions.length > 0 &&
      data.directions.every(
        (direction) =>
          typeof direction.id === 'string' &&
          typeof direction.from === 'string' &&
          typeof direction.to === 'string' &&
          Number.isFinite(Number(direction.durationMin)) &&
          Array.isArray(direction.trips) &&
          direction.trips.length > 0 &&
          direction.trips.every(
            (trip) =>
              typeof trip.time === 'string' &&
              /^\d{1,2}:\d{2}$/.test(trip.time) &&
              (typeof trip.arrival === 'undefined' ||
                /^\d{1,2}:\d{2}$/.test(trip.arrival)) &&
              (trip.days === 'daily' || trip.days === 'weekdays') &&
              (typeof trip.excludeHolidays === 'undefined' || typeof trip.excludeHolidays === 'boolean')
          )
      )
  );
}

function normalizeSchedule(data) {
  return {
    ...data,
    routes: Array.isArray(data.routes) ? data.routes : [],
    directions: data.directions.map((direction) => ({
      ...direction,
      durationMin: Number(direction.durationMin),
      trips: [...direction.trips]
        .filter((trip) => trip && typeof trip.time === 'string')
        .sort((a, b) => parseTime(a.time) - parseTime(b.time))
    }))
  };
}

function isTrainMode() {
  return state.transport === TRANSPORT_TRAIN;
}

function isTrainDirection(direction) {
  return Boolean(direction && (direction.transport === TRANSPORT_TRAIN || isTrainMode()));
}

function vehicleName(direction) {
  return isTrainDirection(direction) ? 'Электричка' : 'Автобус';
}

function activeDirections() {
  if (isTrainMode()) return TRAIN_DIRECTIONS;
  return state.schedule && Array.isArray(state.schedule.directions) ? state.schedule.directions : [];
}

function currentDirection() {
  const directions = activeDirections();
  return directions.find((direction) => direction.id === state.directionId) || directions[0] || null;
}

function routeNumberFor(direction) {
  const route = routeFor(direction);
  return (route && route.number) || direction.number || '';
}

function tripNumberFor(direction, trip) {
  return (trip && trip.number) || routeNumberFor(direction) || '';
}

function ensureDirection() {
  const directions = activeDirections();
  if (!directions.length) return;

  const storageKey = isTrainMode() ? STORAGE_TRAIN_DIRECTION : STORAGE_DIRECTION;
  const saved = readStorage(storageKey);
  const exists = saved && directions.some((direction) => direction.id === saved);

  state.directionId = exists ? saved : directions[0].id;
  writeStorage(storageKey, state.directionId);
}

/* ------------------------------------------------------------------ *
 *  Хранилище и загрузка
 * ------------------------------------------------------------------ */

function readStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch (error) {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch (error) {
    /* приватный режим или переполнение — просто игнорируем */
  }
}

function readCachedSchedule() {
  const raw = readStorage(STORAGE_SCHEDULE);
  if (!raw) return null;

  try {
    const data = JSON.parse(raw);
    return isValidSchedule(data) ? data : null;
  } catch (error) {
    return null;
  }
}

function cacheSchedule(data) {
  writeStorage(STORAGE_SCHEDULE, JSON.stringify(data));
}

async function fetchSchedule(url) {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const data = await response.json();
  if (!isValidSchedule(data)) throw new Error('Некорректный формат расписания');
  return data;
}

/* ------------------------------------------------------------------ *
 *  Отрисовка
 * ------------------------------------------------------------------ */

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return map[char];
  });
}

function renderTodayLine() {
  const now = new Date();
  const formatted = new Intl.DateTimeFormat('ru-RU', {
    timeZone: TIME_ZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  }).format(now);
  const kind = isWeekend(now) ? 'выходной' : 'будний день';
  const holiday = isHolidayScheduleDate(now) ? ' · <span class="day-kind is-holiday">праздничное расписание</span>' : (isNoServiceDate(now) ? ' · <span class="day-kind is-danger">рейсов нет</span>' : '');

  els.today.innerHTML =
    `${escapeHtml(capitalize(formatted))} · ` +
    `<span class="day-kind">${escapeHtml(kind)}</span>${holiday}`;
}

function selectedDay() {
  return state.selectedDate || startOfDay(new Date());
}

function setSelectedDate(date) {
  const parts = getZonedParts(date, TIME_ZONE);
  state.selectedDate = zonedTimeToUtc({ year: parts.year, month: parts.month, day: parts.day, hour: 0, minute: 0, second: 0 }, TIME_ZONE);
  renderHolidayBanner();
  renderDateControls();
  renderNearest(true);
  renderTrips();
}

function resetSelectedDate() {
  state.selectedDate = null;
  renderHolidayBanner();
  renderDateControls();
  renderNearest(true);
  renderTrips();
}

function renderDateControls() {
  if (!els.tripDate) return;
  const day = selectedDay();
  const today = startOfDay(new Date());
  const offset = dayDiff(today, day);
  els.tripDate.value = ymd(day);
  els.dateToday.disabled = offset === 0;
  els.dateToday.classList.toggle('is-active', offset === 0);

  const prefix = offset === 0 ? 'Сегодня' : offset === 1 ? 'Завтра' : offset === -1 ? 'Вчера' : capitalize(new Intl.DateTimeFormat('ru-RU', { timeZone: TIME_ZONE, weekday: 'long' }).format(day));
  const formatted = new Intl.DateTimeFormat('ru-RU', { timeZone: TIME_ZONE, day: 'numeric', month: 'long' }).format(day);
  els.dateNote.textContent = `${prefix}, ${formatted}`;
}

function renderHolidayBanner() {
  if (!els.holidayBanner) return;
  document.body.classList.remove('is-new-year');
  const day = selectedDay();
  const notice = getHolidayNotice(day);

  if (!notice) {
    els.holidayBanner.hidden = true;
    els.holidayBanner.innerHTML = '';
    return;
  }

  document.body.classList.add('is-new-year');
  els.holidayBanner.className = `holiday-banner is-${notice.tone}`;
  els.holidayBanner.hidden = false;
  els.holidayBanner.innerHTML = `
    <span class="holiday-icon" aria-hidden="true">${notice.tone === 'danger' ? '🚫🚌' : '🎄✨'}</span>
    <div class="holiday-copy">${escapeHtml(notice.text)}</div>
  `;
}

function renderTabs() {
  const directions = activeDirections();

  els.tabs.innerHTML = directions
    .map((direction) => {
      const active = direction.id === state.directionId;
      const number = routeNumberFor(direction);
      const label = direction.tabLabel || `${direction.from} → ${direction.to}`;
      const train = isTrainDirection(direction);
      const routeText = train ? '🚆 Электричка' : `№ ${number}`;
      const ariaPrefix = train ? 'Электричка' : `№ ${number}`;

      return `
        <button
          class="tab"
          type="button"
          role="tab"
          id="tab-${escapeHtml(direction.id)}"
          data-id="${escapeHtml(direction.id)}"
          aria-selected="${active}"
          aria-controls="trips-panel"
          tabindex="${active ? '0' : '-1'}"
          aria-label="${escapeHtml(ariaPrefix)}: ${escapeHtml(direction.from)} — ${escapeHtml(direction.to)}"
        >
          <span class="tab-route">${escapeHtml(routeText)}</span>
          <span class="tab-label">${escapeHtml(label)}</span>
        </button>
      `;
    })
    .join('');

  updateTransportState();
  updateTabsState();
}

function updateTransportState() {
  const train = isTrainMode();
  const buttons = els.transportSwitch ? els.transportSwitch.querySelectorAll('.transport-btn') : [];

  buttons.forEach((button) => {
    const active = button.dataset.transport === state.transport;
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
  });

  els.transportSwitch && els.transportSwitch.setAttribute('aria-label', train ? 'Вид транспорта: электрички' : 'Вид транспорта: автобусы');
}

function updateTabsState() {
  const tabs = els.tabs.querySelectorAll('.tab');
  tabs.forEach((tab) => {
    const active = tab.dataset.id === state.directionId;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  });

  els.panel.setAttribute('aria-labelledby', `tab-${state.directionId}`);
}

function renderNearest(force = false) {
  const direction = currentDirection();
  const now = new Date();
  const day = selectedDay();
  const isTodayView = dayDiff(startOfDay(now), day) === 0;

  if (!direction) {
    els.nearest.className = 'nearest-card is-empty';
    els.nearest.innerHTML = '<div class="nearest-empty">Загрузка расписания…</div>';
    state.countdownEl = null;
    state.nearestKey = '';
    return;
  }

  const next = isTodayView
    ? findNextTrip(direction, now)
    : findNextTripOnDate(direction, day);

  if (!next) {
    const noServiceToday = isTodayView && !isTrainDirection(direction) && isNoServiceDate(now);
    const noServiceSelected = !isTodayView && !isTrainDirection(direction) && isNoServiceDate(day);
    const msg = (noServiceToday || noServiceSelected)
      ? (isTodayView ? 'Сегодня автобусных рейсов нет' : 'В этот день автобусных рейсов нет')
      : 'На ближайшие дни рейсов нет';
    const sub = (noServiceToday || noServiceSelected)
      ? '<div class="nearest-empty-sub">Следующие рейсы — со 2 января по праздничному расписанию</div>'
      : '';
    els.nearest.className = 'nearest-card is-empty' + ((noServiceToday || noServiceSelected) ? ' is-no-service' : '');
    els.nearest.innerHTML = `<div class="nearest-empty">${escapeHtml(msg)}${sub}</div>`;
    state.countdownEl = null;
    state.nearestKey = '';
    return;
  }

  const key = `${direction.id}|${dayDiff(startOfDay(now), day)}|${next.departure.getTime()}`;

  if (!force && key === state.nearestKey) {
    updateNearestCountdown();
    return;
  }

  state.nearestKey = key;
  els.nearest.className = 'nearest-card';

  const train = isTrainDirection(direction);
  const number = tripNumberFor(direction, next.trip);
  const routePill = train
    ? `🚆 Электричка${number ? ` № ${number}` : ''}`
    : `№ ${number}`;
  const arrival = formatArrival(next.departure, next.arrival);
  const travel = durationLabel(
    travelMinutes(next.departure, next.arrival, direction.durationMin)
  );
  const tripName = next.trip.name || '';
  const meta = train
    ? (tripName
        ? `<div class="nearest-meta"><div class="meta-item is-wide"><span class="meta-label">Маршрут поезда</span><span class="meta-value is-text">${escapeHtml(tripName)}</span></div></div>`
        : '')
    : `
      <div class="nearest-meta">
        <div class="meta-item">
          <span class="meta-label">Прибытие</span>
          <span class="meta-value">${escapeHtml(arrival)}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">В пути</span>
          <span class="meta-value">${escapeHtml(travel)}</span>
        </div>
      </div>
    `;

  const noServiceStrip = isTodayView && !isTrainDirection(direction) && isNoServiceDate(now)
    ? '<div class="nearest-noservice">Сегодня автобусных рейсов нет</div>'
    : '';

  els.nearest.innerHTML = `
    ${noServiceStrip}
    <div class="nearest-head">
      <span class="route-pill">${escapeHtml(routePill)}</span>
      <span class="nearest-route">${escapeHtml(direction.from)} → ${escapeHtml(direction.to)}</span>
    </div>

    <div class="nearest-body">
      <div class="nearest-topline">
        <span class="nearest-label">Ближайший рейс</span>
        <span class="day-tag">${escapeHtml(formatDayTag(next.departure, now))}</span>
        ${tripBadgeMarkup(direction, next.trip, now)}
      </div>
      <span class="nearest-time">${escapeHtml(formatTime(next.departure))}</span>
      <div class="nearest-countdown"></div>
    </div>

    ${meta}
  `;

  state.countdownEl = els.nearest.querySelector('.nearest-countdown');
  updateNearestCountdown();
}

function updateNearestCountdown() {
  const direction = currentDirection();
  if (!direction || !state.countdownEl) return;

  const now = new Date();
  const day = selectedDay();
  const isTodayView = dayDiff(startOfDay(now), day) === 0;
  const next = isTodayView
    ? findNextTrip(direction, now)
    : findNextTripOnDate(direction, day);

  if (!next) {
    renderNearest(true);
    return;
  }

  const key = `${direction.id}|${dayDiff(startOfDay(now), day)}|${next.departure.getTime()}`;
  if (key !== state.nearestKey) {
    renderNearest(true);
    return;
  }

  const text = isTodayView
    ? formatCountdown(next.departure, now)
    : formatDayTag(next.departure, now);
  if (state.countdownEl.textContent !== text) {
    state.countdownEl.textContent = text;
  }
}

function reminderOffset() {
  return state.reminderMinutes * MINUTE;
}

function reminderMinutesLabel() {
  return `${state.reminderMinutes} мин`;
}

function reminderButtonMarkup(direction, trip, departure, now, canRemind = true) {
  const id = reminderIdFor(direction, departure);
  const active = state.pendingReminderIds.has(id);
  const minutes = state.reminderMinutes;
  const tooLate =
    !active &&
    (!canRemind || departure.getTime() - now.getTime() <= reminderOffset());
  const label = active ? 'Включено' : 'Напомнить';
  const sub = active || !tooLate ? `за ${minutes} мин` : `меньше ${minutes} мин`;
  const ariaLabel = active
    ? `Отменить напоминание за ${minutes} минут`
    : tooLate
      ? `Напомнить за ${minutes} минут недоступно: до отправления меньше ${minutes} минут`
      : `Напомнить за ${minutes} минут до отправления`;
  const title = active
    ? 'Отменить напоминание'
    : tooLate
      ? `До отправления меньше ${minutes} минут`
      : `Напомнить за ${minutes} мин`;

  return `
    <button
      class="remind-btn${active ? ' is-active' : ''}"
      type="button"
      data-remind
      data-reminder-id="${id}"
      data-direction-id="${escapeHtml(direction.id)}"
      data-trip-time="${escapeHtml(trip.time)}"
      data-departure="${departure.getTime()}"
      aria-pressed="${active}"
      aria-label="${escapeHtml(ariaLabel)}"
      title="${escapeHtml(title)}"
      ${tooLate ? 'disabled' : ''}
    >
      ${BELL_ICON}
      <span class="remind-copy">
        <span class="remind-label">${label}</span>
        <span class="remind-sub">${sub}</span>
      </span>
    </button>
  `;
}

function renderRouteInfo(direction) {
  const route = routeFor(direction);
  const rows = [];

  if (hasRouteInfo(route)) {
    if (route.carrier) {
      rows.push({
        label: 'Перевозчик',
        value: route.carrier,
        wide: true
      });
    }

    const capacity = Number(route.capacity);
    if (Number.isFinite(capacity) && capacity > 0) {
      rows.push({
        label: 'Вместимость',
        value: `${capacity} ${plural(capacity, ['место', 'места', 'мест'])}`
      });
    }

    const fare = formatMoney(route.fare);
    if (fare) {
      rows.push({ label: 'Проезд', value: fare });
    }

    const baggage = formatMoney(route.baggage);
    if (baggage) {
      rows.push({ label: 'Багаж', value: baggage });
    }
  }

  if (!rows.length) {
    els.routeInfo.hidden = true;
    els.routeInfo.innerHTML = '';
    return;
  }

  els.routeInfo.innerHTML = `
    <div class="route-info-title">
      Маршрут № ${escapeHtml(route.number || direction.routeId)}
    </div>
    <dl class="route-info-grid">
      ${rows
        .map(
          (row) => `
            <div class="route-info-item${row.wide ? ' is-wide' : ''}">
              <dt>${escapeHtml(row.label)}</dt>
              <dd>${escapeHtml(row.value)}</dd>
            </div>
          `
        )
        .join('')}
    </dl>
  `;
  els.routeInfo.hidden = false;
}

function renderRouteExtras(direction) {
  if (!direction || isTrainDirection(direction)) {
    els.onlineCheck.hidden = true;
    els.routeInfo.hidden = true;
    els.routeInfo.innerHTML = '';
    if (els.onlineCheckBtn) els.onlineCheckBtn.dataset.url = '';
    return;
  }

  const onlineUrl = direction.onlineCheckUrl || '';
  els.onlineCheck.hidden = !onlineUrl;
  els.onlineCheckBtn.dataset.url = onlineUrl;

  renderRouteInfo(direction);
}

function tripKeyFor(direction, trip) {
  return `${direction.id}|${trip.time}`;
}

function stopsForTrip(direction, trip, now = new Date()) {
  const baseStops = trip.stops || direction.stops || BUS_ROUTE_STOPS[direction.id] || [direction.from, direction.to];
  const stops = Array.isArray(baseStops) ? [...baseStops] : [direction.from, direction.to];

  if (
    Array.isArray(trip.extraStops) &&
    trip.extraStops.length &&
    !isExtraStopsExcluded(trip, now)
  ) {
    insertExtraStops(stops, trip.extraStops, trip.extraStopsAfter);
  }

  if (isTrainDirection(direction) && direction.to === 'Екатеринбург') {
    if (trip.number === '6606' || trip.number === '6610') {
      stops.push('Шарташ', 'Кольцово', 'Каменск-Уральский');
    } else if (trip.number === '6446' || trip.number === '6448') {
      stops.push('Шарташ', 'Первомайская', 'Керамик');
    }
  }

  return stops.length ? stops : [direction.from, direction.to];
}

function isExtraStopsExcluded(trip, date) {
  const excludedDays = Array.isArray(trip.extraStopsExceptDays) ? trip.extraStopsExceptDays : [];
  return excludedDays.includes(date.getDay());
}

function insertExtraStops(stops, extraStops, afterStop) {
  const extras = extraStops.filter((stop) => !stops.includes(stop));
  if (!extras.length) return;

  const index = afterStop ? stops.indexOf(afterStop) : -1;
  if (index === -1) {
    stops.push(...extras);
    return;
  }

  stops.splice(index + 1, 0, ...extras);
}

function tripBadgeMarkup(direction, trip, now = new Date()) {
  const train = isTrainDirection(direction);
  const badges = [];

  if (!train && isHolidayScheduleDate(now) && HOLIDAY_TRIPS[direction.id]) {
    badges.push('Праздничное расписание');
  }

  if (!train && trip.days === 'weekdays') {
    badges.push(trip.excludeHolidays ? 'Пн–Пт (кроме праздников)' : 'Пн–Пт');
  }

  if (trip.condition && !isExtraStopsExcluded(trip, now)) {
    badges.push(trip.condition);
  }

  return badges.map((badge) => `<span class="trip-badge">${escapeHtml(badge)}</span>`).join('');
}

function stopsListMarkup(stops) {
  return `
    <ol class="stop-list">
      ${stops.map((stop, index) => {
        const endpoint = index === 0 || index === stops.length - 1;
        return `<li class="stop-item${endpoint ? ' is-endpoint' : ''}"><span class="stop-name">${escapeHtml(stop)}</span></li>`;
      }).join('')}
    </ol>
  `;
}

function toggleTripStops(trip) {
  if (!trip) return;

  const key = trip.dataset.tripKey;
  const expanded = !trip.classList.contains('is-expanded');

  trip.classList.toggle('is-expanded', expanded);
  trip.setAttribute('aria-expanded', String(expanded));

  const stops = trip.querySelector('.trip-stops');
  if (stops) stops.setAttribute('aria-hidden', String(!expanded));

  const indicator = trip.querySelector('.trip-stops-toggle');
  if (indicator) indicator.textContent = expanded ? 'Остановки ▴' : 'Остановки ▾';

  if (!key) return;
  if (expanded) state.expandedTrips.add(key);
  else state.expandedTrips.delete(key);
}

function renderTrips() {
  const direction = currentDirection();

  if (!direction) {
    els.list.innerHTML = '';
    els.sub.textContent = '';
    renderRouteExtras(null);
    return;
  }

  const now = new Date();
  const day = selectedDay();
  const isTodayView = dayDiff(startOfDay(now), day) === 0;
  const trips = getEffectiveTrips(direction, day);
  const next = isTodayView ? findNextTrip(direction, now) : findNextTripOnDate(direction, day);
  const nextTime = next && isTodayView ? next.trip.time : null;
  const count = trips.length;
  const train = isTrainDirection(direction);
  const countText = `${count} ${plural(count, ['рейс', 'рейса', 'рейсов'])}`;

  els.sub.textContent = train
    ? `${countText} · базовое ежедневное расписание`
    : `${countText} · ${durationLabel(direction.durationMin)} в пути`;

  if (!trips.length) {
    const noService = !train && isNoServiceDate(day);
    els.list.innerHTML = `<li class="trip-empty">${escapeHtml(noService ? (isTodayView ? 'Сегодня автобусных рейсов нет' : 'В этот день автобусных рейсов нет') : 'Рейсов нет')}</li>`;
    if (els.trainNote) els.trainNote.hidden = !train;
    renderRouteExtras(direction);
    return;
  }

  els.list.innerHTML = trips
    .map((trip, index) => {
      const minutes = parseTime(trip.time);
      const tripDay = dateAtMinutes(day, minutes);
      const departure = tripDay;
      const arrival = tripArrival(trip, departure, direction.durationMin);
      const applicableToday = tripRunsOn(trip, day, direction);
      const isPast = isTodayView && tripDay.getTime() < now.getTime();
      const classes = ['trip'];

      if (!applicableToday || isPast) classes.push('is-past');
      if (applicableToday && trip.time === nextTime && index === trips.findIndex((t) => t.time === nextTime)) classes.push('is-next');

      const badge = tripBadgeMarkup(direction, trip, day);
      const canRemind = departure.getTime() > now.getTime();
      const trainNumber = trip.number || '';
      const trainNumberHtml = trainNumber
        ? `<span class="trip-train-number">№ ${escapeHtml(trainNumber)}</span>`
        : '';
      const trainNameHtml = trip.name
        ? `<span class="trip-train-name">${escapeHtml(trip.name)}</span>`
        : '';
      const arrivalHtml = train
        ? ''
        : `<span class="trip-arrival">прибытие ${escapeHtml(formatArrival(departure, arrival))}</span>`;
      const tripKey = tripKeyFor(direction, trip);
      const expanded = state.expandedTrips.has(tripKey);
      const stops = stopsForTrip(direction, trip, day);
      const stopsId = `stops-${escapeHtml(tripKey.replace(/[^a-zA-Z0-9_-]/g, '-'))}`;

      return `
        <li
          class="${classes.join(' ')}${expanded ? ' is-expanded' : ''}"
          data-time="${escapeHtml(trip.time)}"
          data-minutes="${minutes}"
          data-today="${applicableToday ? '1' : '0'}"
          data-trip-key="${escapeHtml(tripKey)}"
          role="button"
          tabindex="0"
          aria-expanded="${expanded}"
          aria-controls="${stopsId}"
          aria-label="Рейс в ${escapeHtml(trip.time)}; раскрыть или свернуть остановки"
        >
          <div class="trip-summary">
            <span class="trip-time">${escapeHtml(trip.time)}</span>
            <span class="trip-details">
              ${trainNumberHtml}
              ${trainNameHtml}
              ${arrivalHtml}
              ${badge}
            </span>
            <div class="trip-actions">
              <span class="trip-stops-toggle" aria-hidden="true">${expanded ? 'Остановки ▴' : 'Остановки ▾'}</span>
              ${reminderButtonMarkup(direction, trip, departure, now, canRemind)}
            </div>
          </div>

          <div class="trip-stops" id="${stopsId}" aria-hidden="${!expanded}">
            <div class="trip-stops-inner">
              ${stopsListMarkup(stops)}
            </div>
          </div>
        </li>
      `;
    })
    .join('');

  if (els.trainNote) els.trainNote.hidden = !train;

  renderRouteExtras(direction);
}

function updateReminderButtonState(button, departure, now, canRemind = true) {
  const active = button.classList.contains('is-active');
  const minutes = state.reminderMinutes;
  const tooLate =
    !active &&
    (!canRemind || departure.getTime() - now.getTime() <= reminderOffset());
  const sub = button.querySelector('.remind-sub');

  button.disabled = tooLate;

  if (active) {
    button.title = 'Отменить напоминание';
    button.setAttribute('aria-label', `Отменить напоминание за ${minutes} минут`);
    if (sub) sub.textContent = `за ${minutes} мин`;
    return;
  }

  if (tooLate) {
    button.title = `До отправления меньше ${minutes} минут`;
    button.setAttribute(
      'aria-label',
      `Напомнить за ${minutes} минут недоступно: до отправления меньше ${minutes} минут`
    );
    if (sub) sub.textContent = `меньше ${minutes} мин`;
    return;
  }

  button.title = `Напомнить за ${minutes} мин`;
  button.setAttribute(
    'aria-label',
    `Напомнить за ${minutes} минут до отправления`
  );
  if (sub) sub.textContent = `за ${minutes} мин`;
}

function updateTripStates() {
  const direction = currentDirection();
  if (!direction) return;

  const now = new Date();
  const day = selectedDay();
  const isTodayView = dayDiff(startOfDay(now), day) === 0;
  const trips = getEffectiveTrips(direction, day);
  const next = isTodayView ? findNextTrip(direction, now) : findNextTripOnDate(direction, day);
  const nextTime = next && isTodayView ? next.trip.time : null;

  Array.from(els.list.children).forEach((item) => {
    if (!item.dataset.time) return;
    const minutes = Number(item.dataset.minutes);
    const applicableToday = item.dataset.today === '1';
    const tripTime = item.dataset.time;
    const trip = trips.find((candidate) => candidate.time === tripTime);
    const tripDay = dateAtMinutes(day, minutes);
    const departure = tripDay;
    const isPast = isTodayView && tripDay.getTime() < now.getTime();

    item.classList.toggle('is-past', !applicableToday || isPast);
    item.classList.toggle(
      'is-next',
      applicableToday && nextTime !== null && item.dataset.time === nextTime
    );

    const remindButton = item.querySelector('.remind-btn');
    const canRemind = departure.getTime() > now.getTime();
    if (remindButton) updateReminderButtonState(remindButton, departure, now, canRemind);
  });
}

function renderAll() {
  if (!isTrainMode() && !state.schedule) return;

  ensureDirection();
  renderTodayLine();
  renderHolidayBanner();
  renderDateControls();
  renderTabs();
  renderNearest(true);
  renderTrips();

  state.lastDayKey = dayKey(new Date());
}

/* ------------------------------------------------------------------ *
 *  Загрузка данных
 * ------------------------------------------------------------------ */

function applySchedule(data) {
  state.schedule = normalizeSchedule(data);
  ensureDirection();
  hideError();
  renderAll();
}

function showError() {
  if (state.schedule) return;

  els.error.hidden = false;
  els.error.innerHTML =
    '<span>Не удалось загрузить расписание.</span>' +
    '<button type="button" class="retry" id="retry-btn">Повторить</button>';

  els.nearest.className = 'nearest-card is-empty';
  els.nearest.innerHTML = '<div class="nearest-empty">Нет данных о рейсах</div>';
  els.list.innerHTML = '';
  els.sub.textContent = '';
  state.countdownEl = null;
  state.nearestKey = '';
}

function hideError() {
  els.error.hidden = true;
  els.error.innerHTML = '';
}

async function init() {
  hideError();
  initSettings();
  initSplash();
  renderTodayLine();
  renderHolidayBanner();
  renderDateControls();
  refreshPendingReminders();

  const cached = readCachedSchedule();
  if (cached) {
    applySchedule(cached);
  }

  // Локальный файл — источник истины. Кэш нужен для мгновенного
  // и офлайн-старта, но если schedule.json изменился, обновляем его.
  try {
    const local = await fetchSchedule(LOCAL_SCHEDULE_URL);
    const changed = !cached || JSON.stringify(local) !== JSON.stringify(cached);

    if (changed) {
      cacheSchedule(local);
      applySchedule(local);
    }
  } catch (error) {
    if (!cached) {
      if (isValidSchedule(DEFAULT_SCHEDULE)) {
        cacheSchedule(DEFAULT_SCHEDULE);
        applySchedule(DEFAULT_SCHEDULE);
      } else {
        showError();
      }
    }
  }

  if (REMOTE_SCHEDULE_URL) {
    refreshFromRemote();
  }
}

async function refreshFromRemote() {
  if (!REMOTE_SCHEDULE_URL) return;

  try {
    const remote = await fetchSchedule(REMOTE_SCHEDULE_URL);
    const current = state.schedule ? JSON.stringify(state.schedule) : '';

    if (JSON.stringify(remote) !== current) {
      cacheSchedule(remote);
      applySchedule(remote);
    }
  } catch (error) {
    // Нет сети — продолжаем работать на кэше.
  }
}

/* ------------------------------------------------------------------ *
 *  Онлайн-проверка и напоминания
 * ------------------------------------------------------------------ */

function showToast(message) {
  if (!els.toast) return;

  els.toast.textContent = message;
  els.toast.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    els.toast.hidden = true;
  }, 3400);
}

function openOnlineCheck() {
  const url = els.onlineCheckBtn && els.onlineCheckBtn.dataset.url;
  if (!url) return;

  const fallback = () => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };
  const browser = getCapacitorPlugin('Browser');

  if (browser && typeof browser.open === 'function') {
    try {
      const result = browser.open({
        url,
        presentationStyle: 'fullscreen'
      });
      if (result && typeof result.catch === 'function') {
        result.catch(fallback);
      }
      return;
    } catch (error) {
      fallback();
      return;
    }
  }

  fallback();
}

async function ensureNotificationPermission(plugin) {
  if (typeof plugin.checkPermissions !== 'function') return true;

  let result = await plugin.checkPermissions();
  if (result && result.display === 'granted') return true;

  if (typeof plugin.requestPermissions !== 'function') return false;

  result = await plugin.requestPermissions();
  return Boolean(result && result.display === 'granted');
}

async function ensureReminderChannel(plugin) {
  if (typeof plugin.createChannel !== 'function') return;

  try {
    await plugin.createChannel({
      id: REMINDER_CHANNEL_ID,
      name: 'Напоминания о рейсах',
      description: 'Уведомления перед отправлением автобуса',
      importance: 4,
      visibility: 1,
      vibration: true
    });
  } catch (error) {
    // Канал уже существует или платформа его не поддерживает.
  }
}

async function refreshPendingReminders() {
  const plugin = getCapacitorPlugin('LocalNotifications');
  if (!plugin || typeof plugin.getPending !== 'function') return;

  try {
    const result = await plugin.getPending();
    const ids = (result.notifications || [])
      .map((notification) => Number(notification.id))
      .filter((id) => Number.isFinite(id));
    const nextIds = new Set(ids);
    const same =
      nextIds.size === state.pendingReminderIds.size &&
      Array.from(nextIds).every((id) => state.pendingReminderIds.has(id));

    if (same) return;

    state.pendingReminderIds = nextIds;
    if (state.schedule || isTrainMode()) renderTrips();
  } catch (error) {
    // Без доступа к списку уведомлений интерфейс продолжает работать.
  }
}

async function toggleReminder(button) {
  const plugin = getCapacitorPlugin('LocalNotifications');
  if (!plugin || typeof plugin.schedule !== 'function') {
    showToast('Напоминания работают в Android-приложении');
    return;
  }

  const id = Number(button.dataset.reminderId);
  const directionId = button.dataset.directionId;
  const tripTime = button.dataset.tripTime;
  const departure = new Date(Number(button.dataset.departure));
  const minutes = state.reminderMinutes;
  const direction = activeDirections().find((item) => item.id === directionId);
  const trip =
    direction && getEffectiveTrips(direction, departure).find((item) => item.time === tripTime);

  if (
    !direction ||
    !trip ||
    !Number.isFinite(id) ||
    Number.isNaN(departure.getTime())
  ) {
    return;
  }

  if (state.pendingReminderIds.has(id)) {
    try {
      await plugin.cancel({ notifications: [{ id }] });
    } catch (error) {
      // Уведомление уже доставлено или отменено системой.
    }

    state.pendingReminderIds.delete(id);
    renderTrips();
    showToast('Напоминание отменено');
    return;
  }

  if (departure.getTime() - Date.now() <= reminderOffset()) {
    showToast(`До отправления меньше ${minutes} минут`);
    renderTrips();
    return;
  }

  button.disabled = true;

  try {
    const granted = await ensureNotificationPermission(plugin);
    if (!granted) {
      showToast('Разрешите уведомления в настройках телефона');
      renderTrips();
      return;
    }

    // Пользователь мог задержаться с ответом на запрос разрешения.
    if (departure.getTime() - Date.now() <= reminderOffset()) {
      showToast(`До отправления осталось меньше ${minutes} минут`);
      renderTrips();
      return;
    }

    await ensureReminderChannel(plugin);

    const at = new Date(departure.getTime() - reminderOffset());
    const number = tripNumberFor(direction, trip);
    const vehicle = vehicleName(direction);
    const numberPart = number ? ` № ${number}` : '';

    await plugin.schedule({
      notifications: [
        {
          id,
          title: `${vehicle}${numberPart} через ${minutes} минут`,
          body:
            `${direction.from} → ${direction.to}, ` +
            `отправление в ${formatTime(departure)}`,
          channelId: REMINDER_CHANNEL_ID,
          schedule: {
            at,
            allowWhileIdle: true
          }
        }
      ]
    });

    state.pendingReminderIds.add(id);
    renderTrips();
    showToast(
      `Напомним в ${formatTime(at)} — за ${minutes} минут до отправления`
    );
  } catch (error) {
    button.disabled = false;
    showToast('Не удалось создать напоминание');
  }
}

/* ------------------------------------------------------------------ *
 *  Заставка и настройки
 * ------------------------------------------------------------------ */

function initSplash() {
  const splash = els.splash;
  if (!splash) return;

  // Заставка показывается при каждом запуске, без проверки localStorage.
  splash.hidden = false;
  splash.classList.remove('is-visible', 'is-leaving');

  window.requestAnimationFrame(() => {
    splash.classList.add('is-visible');
  });

  window.clearTimeout(splashTimer);
  splashTimer = window.setTimeout(() => hideSplash(false), SPLASH_DURATION_MS);

  splash.addEventListener('click', () => hideSplash(true), { once: true });
}

function hideSplash(instant = false) {
  const splash = els.splash;
  if (!splash) return;

  window.clearTimeout(splashTimer);
  splash.classList.remove('is-visible');

  if (instant) {
    splash.hidden = true;
    splash.classList.remove('is-leaving');
    return;
  }

  splash.classList.add('is-leaving');
  window.setTimeout(() => {
    splash.hidden = true;
    splash.classList.remove('is-leaving');
  }, 240);
}

function applyFontSize(value) {
  const size = FONT_SIZE_OPTIONS.includes(value) ? value : 'normal';
  state.fontSize = size;
  document.body.classList.remove('font-normal', 'font-lg', 'font-xl');
  document.body.classList.add(`font-${size}`);
  writeStorage(STORAGE_FONT_SIZE, size);
}

function applyTheme(value) {
  const theme = THEME_OPTIONS.includes(value) ? value : 'system';
  state.theme = theme;
  document.body.classList.remove('theme-system', 'theme-light', 'theme-dark');
  document.body.classList.add(`theme-${theme}`);
  writeStorage(STORAGE_THEME, theme);
}

function applyReminderMinutes(value) {
  const minutes = Number(value);
  const valid = REMINDER_MINUTE_OPTIONS.includes(minutes) ? minutes : DEFAULT_REMINDER_MINUTES;
  state.reminderMinutes = valid;
  writeStorage(STORAGE_REMINDER_MINUTES, String(valid));

  if (state.schedule) renderTrips();
}

function syncSettingsForm() {
  const setChecked = (name, value) => {
    document.querySelectorAll(`input[name="${name}"]`).forEach((input) => {
      input.checked = input.value === String(value);
    });
  };

  setChecked('font-size', state.fontSize);
  setChecked('theme', state.theme);
  setChecked('reminder-minutes', String(state.reminderMinutes));
}

function initSettings() {
  applyFontSize(readStorage(STORAGE_FONT_SIZE) || 'normal');
  applyTheme(readStorage(STORAGE_THEME) || 'system');
  applyReminderMinutes(readStorage(STORAGE_REMINDER_MINUTES) || String(DEFAULT_REMINDER_MINUTES));
  syncSettingsForm();
}

function openModal(modal) {
  if (!modal) return;
  closeModal(els.helpModal, false);
  closeModal(els.settingsModal, false);
  modal.hidden = false;
  document.body.classList.add('modal-open');
  const closeButton = modal.querySelector('[data-close-modal]');
  if (closeButton) closeButton.focus();
}

function closeModal(modal, updateBody = true) {
  if (!modal) return;
  modal.hidden = true;
  if (updateBody && !document.querySelector('.modal-backdrop:not([hidden])')) {
    document.body.classList.remove('modal-open');
  }
}

function closeAllModals() {
  closeModal(els.helpModal, false);
  closeModal(els.settingsModal, false);
  document.body.classList.remove('modal-open');
}

/* ------------------------------------------------------------------ *
 *  События и таймер
 * ------------------------------------------------------------------ */

function selectTransport(mode) {
  const next = mode === TRANSPORT_TRAIN ? TRANSPORT_TRAIN : TRANSPORT_BUS;
  if (state.transport === next) return;

  state.transport = next;
  state.nearestKey = '';
  ensureDirection();
  renderAll();
  refreshPendingReminders();
}

function selectDirection(id) {
  const directions = activeDirections();
  if (!directions.length) return;

  const direction = directions.find((item) => item.id === id);
  if (!direction || direction.id === state.directionId) return;

  state.directionId = direction.id;
  writeStorage(isTrainMode() ? STORAGE_TRAIN_DIRECTION : STORAGE_DIRECTION, direction.id);

  updateTabsState();
  renderNearest(true);
  renderTrips();
}

function bindEvents() {
  if (els.transportSwitch) {
    els.transportSwitch.addEventListener('click', (event) => {
      const button = event.target.closest('[data-transport]');
      if (button) selectTransport(button.dataset.transport);
    });

    els.transportSwitch.addEventListener('keydown', (event) => {
      const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
      if (!keys.includes(event.key)) return;

      const buttons = Array.from(els.transportSwitch.querySelectorAll('.transport-btn'));
      const index = buttons.indexOf(document.activeElement);
      if (index === -1) return;

      event.preventDefault();
      let nextIndex;
      if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = buttons.length - 1;
      else nextIndex = (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;

      const nextButton = buttons[nextIndex];
      if (nextButton) {
        nextButton.focus();
        selectTransport(nextButton.dataset.transport);
      }
    });
  }

  updateTransportState();

  els.tabs.addEventListener('click', (event) => {
    const tab = event.target.closest('.tab');
    if (tab) selectDirection(tab.dataset.id);
  });

  els.tabs.addEventListener('keydown', (event) => {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (!keys.includes(event.key)) return;

    const tabs = Array.from(els.tabs.querySelectorAll('.tab'));
    const index = tabs.indexOf(document.activeElement);
    if (index === -1) return;

    event.preventDefault();

    let nextIndex;
    if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = tabs.length - 1;
    else {
      const step = event.key === 'ArrowRight' ? 1 : -1;
      nextIndex = (index + step + tabs.length) % tabs.length;
    }

    selectDirection(tabs[nextIndex].dataset.id);
    const nextTabs = els.tabs.querySelectorAll('.tab');
    if (nextTabs[nextIndex]) nextTabs[nextIndex].focus();
  });

  els.error.addEventListener('click', (event) => {
    if (event.target.closest('#retry-btn')) init();
  });

  els.list.addEventListener('click', (event) => {
    const remindButton = event.target.closest('[data-remind]');
    if (remindButton) {
      event.stopPropagation();
      toggleReminder(remindButton);
      return;
    }

    const trip = event.target.closest('.trip');
    if (trip) toggleTripStops(trip);
  });

  els.list.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (event.target.closest('[data-remind]')) return;

    const trip = event.target.closest('.trip');
    if (!trip) return;

    event.preventDefault();
    toggleTripStops(trip);
  });

  if (els.tripDate) {
    els.tripDate.addEventListener('change', () => {
      if (!els.tripDate.value) return;
      const [year, month, day] = els.tripDate.value.split('-').map(Number);
      if (!year || !month || !day) return;
      setSelectedDate(zonedTimeToUtc({ year, month, day, hour: 0, minute: 0, second: 0 }, TIME_ZONE));
    });

    els.datePrev.addEventListener('click', () => {
      setSelectedDate(addDays(selectedDay(), -1));
    });
    els.dateNext.addEventListener('click', () => {
      setSelectedDate(addDays(selectedDay(), 1));
    });
    els.dateToday.addEventListener('click', () => resetSelectedDate());
  }

  if (els.onlineCheckBtn) {
    els.onlineCheckBtn.addEventListener('click', openOnlineCheck);
  }

  if (els.helpBtn) {
    els.helpBtn.addEventListener('click', () => openModal(els.helpModal));
  }

  if (els.settingsBtn) {
    els.settingsBtn.addEventListener('click', () => openModal(els.settingsModal));
  }

  document.querySelectorAll('[data-close-modal]').forEach((button) => {
    button.addEventListener('click', () => closeModal(button.closest('.modal-backdrop')));
  });

  document.querySelectorAll('.modal-backdrop').forEach((modal) => {
    modal.addEventListener('click', (event) => {
      if (event.target === modal) closeModal(modal);
    });
  });

  const settingsForm = document.getElementById('settings-form');
  if (settingsForm) {
    settingsForm.addEventListener('change', (event) => {
      const target = event.target;
      if (!target || !target.name) return;

      if (target.name === 'font-size') applyFontSize(target.value);
      if (target.name === 'theme') applyTheme(target.value);
      if (target.name === 'reminder-minutes') applyReminderMinutes(target.value);

      syncSettingsForm();
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeAllModals();
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      renderAll();
      refreshPendingReminders();
    }
  });
}

function tick() {
  if (!isTrainMode() && !state.schedule) return;

  const now = new Date();

  if (dayKey(now) !== state.lastDayKey) {
    if (!state.selectedDate) {
      renderAll();
      return;
    }
    renderTodayLine();
    renderHolidayBanner();
    renderDateControls();
    state.lastDayKey = dayKey(now);
  }

  updateNearestCountdown();
  updateTripStates();
}

bindEvents();
init();
window.setInterval(tick, 1000);
