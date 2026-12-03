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

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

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
const DEFAULT_SCHEDULE = {
  version: 1,
  updated: '2026-12-03',
  routes: [
    { id: '145', number: '145', name: 'Лёвиха — Нижний Тагил' },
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
        { time: '06:35', days: 'weekdays' },
        { time: '09:50', days: 'daily' },
        { time: '13:50', days: 'daily' },
        { time: '19:10', days: 'daily' }
      ]
    },
    {
      id: 'tagil-levikha',
      routeId: '145',
      from: 'Нижний Тагил',
      to: 'Лёвиха',
      tabLabel: 'Н. Тагил → Лёвиха',
      durationMin: 70,
      trips: [
        { time: '08:20', days: 'daily' },
        { time: '12:35', days: 'daily' },
        { time: '17:53', days: 'daily' }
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
        { time: '06:00', days: 'weekdays' },
        { time: '08:00', days: 'daily' },
        { time: '09:45', days: 'daily' },
        { time: '11:50', days: 'daily' },
        { time: '14:20', days: 'daily' },
        { time: '17:10', days: 'daily' }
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
        { time: '06:45', days: 'weekdays' },
        { time: '08:55', days: 'daily' },
        { time: '10:35', days: 'daily' },
        { time: '12:45', days: 'daily' },
        { time: '15:10', days: 'daily' },
        { time: '17:55', days: 'daily' }
      ]
    }
  ]
};

/* ------------------------------------------------------------------ *
 *  Состояние и элементы
 * ------------------------------------------------------------------ */

const state = {
  schedule: null,
  directionId: null,
  nearestKey: '',
  lastDayKey: '',
  countdownEl: null
};

const els = {
  tabs: document.getElementById('direction-tabs'),
  panel: document.getElementById('trips-panel'),
  nearest: document.getElementById('nearest-card'),
  list: document.getElementById('trips-list'),
  sub: document.getElementById('trips-sub'),
  today: document.getElementById('today-line'),
  error: document.getElementById('schedule-error')
};

/* ------------------------------------------------------------------ *
 *  Утилиты времени
 * ------------------------------------------------------------------ */

function parseTime(value) {
  const [hours, minutes] = String(value).split(':').map(Number);
  return hours * 60 + minutes;
}

function formatTime(date) {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date, amount) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function dateAtMinutes(day, minutes) {
  return new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    Math.floor(minutes / 60),
    minutes % 60,
    0,
    0
  );
}

function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * MINUTE);
}

function dayDiff(from, to) {
  const a = startOfDay(from);
  const b = startOfDay(to);
  return Math.round((b.getTime() - a.getTime()) / DAY);
}

function isWeekend(date) {
  const weekday = date.getDay();
  return weekday === 0 || weekday === 6;
}

function dayKey(date) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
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

/* ------------------------------------------------------------------ *
 *  Работа с расписанием
 * ------------------------------------------------------------------ */

function tripRunsOn(trip, date) {
  return trip.days === 'daily' || !isWeekend(date);
}

function findNextTrip(direction, now) {
  const today = startOfDay(now);

  for (let offset = 0; offset <= 7; offset += 1) {
    const day = addDays(today, offset);

    for (const trip of direction.trips) {
      if (!tripRunsOn(trip, day)) continue;

      const departure = dateAtMinutes(day, parseTime(trip.time));
      if (departure.getTime() < now.getTime()) continue;

      return {
        trip,
        departure,
        arrival: addMinutes(departure, direction.durationMin),
        offset
      };
    }
  }

  return null;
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
  return `В ${WEEKDAYS[departure.getDay()]} в ${time}`;
}

function formatDayTag(departure, now) {
  const offset = dayDiff(now, departure);
  if (offset === 0) return 'Сегодня';
  if (offset === 1) return 'Завтра';
  if (offset === 2) return 'Послезавтра';
  return capitalize(WEEKDAYS[departure.getDay()]);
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
              (trip.days === 'daily' || trip.days === 'weekdays')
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

function currentDirection() {
  if (!state.schedule) return null;
  return (
    state.schedule.directions.find((direction) => direction.id === state.directionId) ||
    state.schedule.directions[0]
  );
}

function routeNumberFor(direction) {
  const route = (state.schedule.routes || []).find(
    (item) => item.id === direction.routeId
  );
  return (route && route.number) || direction.number || '';
}

function ensureDirection() {
  const saved = readStorage(STORAGE_DIRECTION);
  const directions = state.schedule.directions;
  const exists = saved && directions.some((direction) => direction.id === saved);

  state.directionId = exists ? saved : directions[0].id;
  writeStorage(STORAGE_DIRECTION, state.directionId);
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
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  }).format(now);
  const kind = isWeekend(now) ? 'выходной' : 'будний день';

  els.today.innerHTML =
    `${escapeHtml(capitalize(formatted))} · ` +
    `<span class="day-kind">${escapeHtml(kind)}</span>`;
}

function renderTabs() {
  const directions = state.schedule.directions;

  els.tabs.innerHTML = directions
    .map((direction) => {
      const active = direction.id === state.directionId;
      const number = routeNumberFor(direction);
      const label = direction.tabLabel || `${direction.from} → ${direction.to}`;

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
          aria-label="№ ${escapeHtml(number)}: ${escapeHtml(direction.from)} — ${escapeHtml(direction.to)}"
        >
          <span class="tab-route">№ ${escapeHtml(number)}</span>
          <span class="tab-label">${escapeHtml(label)}</span>
        </button>
      `;
    })
    .join('');

  updateTabsState();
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

  if (!direction) {
    els.nearest.className = 'nearest-card is-empty';
    els.nearest.innerHTML = '<div class="nearest-empty">Загрузка расписания…</div>';
    state.countdownEl = null;
    state.nearestKey = '';
    return;
  }

  const next = findNextTrip(direction, now);

  if (!next) {
    els.nearest.className = 'nearest-card is-empty';
    els.nearest.innerHTML = '<div class="nearest-empty">На ближайшие дни рейсов нет</div>';
    state.countdownEl = null;
    state.nearestKey = '';
    return;
  }

  const key = `${direction.id}|${next.departure.getTime()}`;

  if (!force && key === state.nearestKey) {
    updateNearestCountdown();
    return;
  }

  state.nearestKey = key;
  els.nearest.className = 'nearest-card';

  const number = routeNumberFor(direction);
  const arrival = formatArrival(next.departure, next.arrival);

  els.nearest.innerHTML = `
    <div class="nearest-head">
      <span class="route-pill">№ ${escapeHtml(number)}</span>
      <span class="nearest-route">${escapeHtml(direction.from)} → ${escapeHtml(direction.to)}</span>
    </div>

    <div class="nearest-body">
      <div class="nearest-topline">
        <span class="nearest-label">Ближайший рейс</span>
        <span class="day-tag">${escapeHtml(formatDayTag(next.departure, now))}</span>
      </div>
      <span class="nearest-time">${escapeHtml(formatTime(next.departure))}</span>
      <div class="nearest-countdown"></div>
    </div>

    <div class="nearest-meta">
      <div class="meta-item">
        <span class="meta-label">Прибытие</span>
        <span class="meta-value">${escapeHtml(arrival)}</span>
      </div>
      <div class="meta-item">
        <span class="meta-label">В пути</span>
        <span class="meta-value">${escapeHtml(durationLabel(direction.durationMin))}</span>
      </div>
    </div>
  `;

  state.countdownEl = els.nearest.querySelector('.nearest-countdown');
  updateNearestCountdown();
}

function updateNearestCountdown() {
  const direction = currentDirection();
  if (!direction || !state.countdownEl) return;

  const now = new Date();
  const next = findNextTrip(direction, now);

  if (!next) {
    renderNearest(true);
    return;
  }

  const key = `${direction.id}|${next.departure.getTime()}`;
  if (key !== state.nearestKey) {
    renderNearest(true);
    return;
  }

  const text = formatCountdown(next.departure, now);
  if (state.countdownEl.textContent !== text) {
    state.countdownEl.textContent = text;
  }
}

function renderTrips() {
  const direction = currentDirection();

  if (!direction) {
    els.list.innerHTML = '';
    els.sub.textContent = '';
    return;
  }

  const now = new Date();
  const next = findNextTrip(direction, now);
  const nextTime = next && next.offset === 0 ? next.trip.time : null;
  const count = direction.trips.length;

  els.sub.textContent =
    `${count} ${plural(count, ['рейс', 'рейса', 'рейсов'])} · ` +
    `${durationLabel(direction.durationMin)} в пути`;

  els.list.innerHTML = direction.trips
    .map((trip) => {
      const minutes = parseTime(trip.time);
      const departure = dateAtMinutes(now, minutes);
      const arrival = addMinutes(departure, direction.durationMin);
      const applicableToday = tripRunsOn(trip, now);
      const isPast = departure.getTime() < now.getTime();
      const classes = ['trip'];

      if (!applicableToday || isPast) classes.push('is-past');
      if (applicableToday && trip.time === nextTime) classes.push('is-next');

      const badge =
        trip.days === 'weekdays'
          ? '<span class="trip-badge">Пн–Пт</span>'
          : '';

      return `
        <li
          class="${classes.join(' ')}"
          data-time="${escapeHtml(trip.time)}"
          data-minutes="${minutes}"
          data-today="${applicableToday ? '1' : '0'}"
        >
          <span class="trip-time">${escapeHtml(trip.time)}</span>
          <span class="trip-arrival">прибытие ${escapeHtml(formatArrival(departure, arrival))}</span>
          ${badge}
        </li>
      `;
    })
    .join('');
}

function updateTripStates() {
  const direction = currentDirection();
  if (!direction) return;

  const now = new Date();
  const next = findNextTrip(direction, now);
  const nextTime = next && next.offset === 0 ? next.trip.time : null;

  Array.from(els.list.children).forEach((item) => {
    const minutes = Number(item.dataset.minutes);
    const applicableToday = item.dataset.today === '1';
    const departure = dateAtMinutes(now, minutes);
    const isPast = departure.getTime() < now.getTime();

    item.classList.toggle('is-past', !applicableToday || isPast);
    item.classList.toggle(
      'is-next',
      applicableToday && nextTime !== null && item.dataset.time === nextTime
    );
  });
}

function renderAll() {
  if (!state.schedule) return;

  ensureDirection();
  renderTodayLine();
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
  renderTodayLine();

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
 *  События и таймер
 * ------------------------------------------------------------------ */

function selectDirection(id) {
  if (!state.schedule) return;

  const direction = state.schedule.directions.find((item) => item.id === id);
  if (!direction || direction.id === state.directionId) return;

  state.directionId = direction.id;
  writeStorage(STORAGE_DIRECTION, direction.id);

  updateTabsState();
  renderNearest(true);
  renderTrips();
}

function bindEvents() {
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

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) renderAll();
  });
}

function tick() {
  if (!state.schedule) return;

  const now = new Date();

  if (dayKey(now) !== state.lastDayKey) {
    renderAll();
    return;
  }

  updateNearestCountdown();
  updateTripStates();
}

bindEvents();
init();
window.setInterval(tick, 1000);
