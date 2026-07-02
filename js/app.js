<<<<<<< HEAD
/**
 * js/app.js — To-Do List Life Dashboard
 * ALL JavaScript logic in one file.
 * Organized with clear section comments.
 */

/* =============================================================
   SECTION 1: Storage Utilities
   ============================================================= */

/**
 * Detect whether localStorage is available and writable.
 * @returns {boolean}
 */
function storageAvailable() {
  try {
    const testKey = '__storage_test__';
    localStorage.setItem(testKey, '1');
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Read and JSON-parse a value from localStorage.
 * @param {string} key
 * @param {*} fallback
 * @returns {*}
 */
function storageGet(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * JSON-stringify and write a value to localStorage.
 * @param {string} key
 * @param {*} value
 * @returns {boolean} true on success, false on quota/security error
 */
function storageSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/* =============================================================
   SECTION 2: Greeting Panel
   ============================================================= */

/** Day and month name arrays for date formatting. */
const DAY_NAMES   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MONTH_NAMES = ['January','February','March','April','May','June',
                     'July','August','September','October','November','December'];

/**
 * Format a Date object as "DayName, D Month YYYY".
 * @param {Date} date
 * @returns {string}
 */
export function formatDate(date) {
  const dayName   = DAY_NAMES[date.getDay()];
  const day       = date.getDate();
  const monthName = MONTH_NAMES[date.getMonth()];
  const year      = date.getFullYear();
  return `${dayName}, ${day} ${monthName} ${year}`;
}

/**
 * Format hours, minutes, seconds as zero-padded "HH:MM:SS".
 * @param {number} h  0–23
 * @param {number} m  0–59
 * @param {number} s  0–59
 * @returns {string}
 */
export function formatTime(h, m, s) {
  return [h, m, s].map(n => String(n).padStart(2, '0')).join(':');
}

/**
 * Return the time-based greeting string.
 * @param {number} hour       0–23
 * @param {string|null} username
 * @returns {string}
 */
export function getGreeting(hour, username) {
  let phrase;
  if (hour >= 5  && hour <= 11) phrase = 'Good Morning';
  else if (hour >= 12 && hour <= 17) phrase = 'Good Afternoon';
  else if (hour >= 18 && hour <= 21) phrase = 'Good Evening';
  else phrase = 'Good Night';

  return username ? `${phrase}, ${username}` : phrase;
}

/**
 * Initialize the Greeting panel.
 * Renders date once, then starts a 1-second clock interval.
 */
export function initGreeting() {
  const dateEl     = document.getElementById('greeting-date');
  const timeEl     = document.getElementById('greeting-time');
  const greetingEl = document.getElementById('greeting-text');

  if (!dateEl || !timeEl || !greetingEl) {
    console.warn('[Greeting] Missing DOM elements — skipping initGreeting()');
    return;
  }

  const username = storageGet('tdl_username', null) || null;

  function tick() {
    const now = new Date();
    dateEl.textContent     = formatDate(now);
    timeEl.textContent     = formatTime(now.getHours(), now.getMinutes(), now.getSeconds());
    greetingEl.textContent = getGreeting(now.getHours(), username);
  }

  tick();
  setInterval(tick, 1000);
}

/* =============================================================
   SECTION 3: Focus Timer Panel
   ============================================================= */

/** Timer mode definitions. */
export const TIMER_MODES = {
  focus:      { label: 'Focus',       seconds: 25 * 60 },
  shortBreak: { label: 'Short Break', seconds:  5 * 60 },
  longBreak:  { label: 'Long Break',  seconds: 15 * 60 },
};

/**
 * Format a seconds count as zero-padded "MM:SS".
 * @param {number} totalSeconds
 * @returns {string}
 */
export function formatTimerTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Play a mode-specific audio alert via Web Audio API.
 * Swallows all errors silently — visual notification always fires.
 * @param {'focus'|'shortBreak'|'longBreak'} mode
 */
export function playTimerAlert(mode) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    const sequences = {
      focus:      [{ freq: 660, duration: 0.4 }, { freq: 528, duration: 0.4 }, { freq: 396, duration: 0.4 }],
      shortBreak: [{ freq: 528, duration: 0.8 }],
      longBreak:  [{ freq: 396, duration: 0.5 }, { freq: 528, duration: 0.5 }],
    };

    let startTime = ctx.currentTime;
    for (const { freq, duration } of sequences[mode]) {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.0, startTime);
      gain.gain.linearRampToValueAtTime(0.4, startTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.start(startTime);
      osc.stop(startTime + duration);
      startTime += duration + 0.1;
    }

    setTimeout(() => ctx.close(), (startTime - ctx.currentTime + 0.5) * 1000);
  } catch {
    // Audio unavailable — visual notification still fires
  }
}

/**
 * Initialize the Focus Timer panel.
 */
export function initTimer() {
  const panelEl        = document.querySelector('.panel-timer');
  const displayEl      = document.getElementById('timer-display');
  const startBtn       = document.getElementById('timer-start');
  const stopBtn        = document.getElementById('timer-stop');
  const resetBtn       = document.getElementById('timer-reset');
  const notifEl        = document.getElementById('timer-notification');
  const modeBtns       = document.querySelectorAll('[data-mode]');

  if (!panelEl || !displayEl || !startBtn || !stopBtn || !resetBtn || !notifEl) {
    console.warn('[Timer] Missing DOM elements — skipping initTimer()');
    return;
  }

  /** @type {{ mode: string, status: string, seconds: number, intervalId: number|null }} */
  const state = {
    mode:       'focus',
    status:     'idle',
    seconds:    TIMER_MODES.focus.seconds,
    intervalId: null,
  };

  function updateDisplay() {
    displayEl.textContent = formatTimerTime(state.seconds);
  }

  function setActiveMode(mode) {
    modeBtns.forEach(btn => {
      const isActive = btn.dataset.mode === mode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
  }

  function showNotification(mode) {
    const messages = {
      focus:      'Focus session complete! 🎉',
      shortBreak: 'Break time! ☕',
      longBreak:  'Long break over — ready again! 🌿',
    };
    notifEl.textContent = messages[mode] || 'Timer complete!';
    notifEl.hidden = false;
    notifEl.setAttribute('aria-hidden', 'false');
    setTimeout(() => {
      notifEl.hidden = true;
      notifEl.setAttribute('aria-hidden', 'true');
    }, 3000);
  }

  function tick() {
    if (state.status !== 'running') return;
    state.seconds -= 1;
    updateDisplay();
    if (state.seconds <= 0) {
      state.seconds = 0;
      clearInterval(state.intervalId);
      state.intervalId = null;
      state.status = 'idle';
      updateDisplay();
      playTimerAlert(state.mode);
      showNotification(state.mode);
    }
  }

  function start() {
    if (state.status === 'running') return;
    state.status = 'running';
    state.intervalId = setInterval(tick, 1000);
  }

  function stop() {
    if (state.status !== 'running') return;
    clearInterval(state.intervalId);
    state.intervalId = null;
    state.status = 'paused';
  }

  function reset() {
    clearInterval(state.intervalId);
    state.intervalId = null;
    state.status = 'idle';
    state.seconds = TIMER_MODES[state.mode].seconds;
    updateDisplay();
  }

  function selectMode(mode) {
    if (!TIMER_MODES[mode]) return;
    clearInterval(state.intervalId);
    state.intervalId = null;
    state.mode    = mode;
    state.status  = 'idle';
    state.seconds = TIMER_MODES[mode].seconds;
    setActiveMode(mode);
    updateDisplay();
  }

  // Wire controls
  startBtn.addEventListener('click', start);
  stopBtn.addEventListener('click', stop);
  resetBtn.addEventListener('click', reset);

  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => selectMode(btn.dataset.mode));
  });

  // Initial render
  updateDisplay();
  setActiveMode('focus');
}

/* =============================================================
   SECTION 4: Task List Panel
   ============================================================= */

/** Sort order identifiers. */
const SORT_ORDERS = { STATUS: 'status', AZ: 'az', ZA: 'za' };

/** In-memory task store and active sort. */
let _tasks     = [];
let _sortOrder = SORT_ORDERS.STATUS;

/** DOM refs (set in initTasks). */
let _taskList  = null;
let _taskError = null;

/** Show or hide the task error message. */
function showTaskError(msg) {
  if (!_taskError) return;
  if (msg) {
    _taskError.textContent = msg;
    _taskError.hidden = false;
  } else {
    _taskError.textContent = '';
    _taskError.hidden = true;
  }
}

/** Persist the in-memory task array to localStorage. */
function persistTasks() {
  const ok = storageSet('tdl_tasks', _tasks);
  if (!ok) showTaskError('Could not save data. Changes are active this session only.');
}

/** Return a sorted copy of _tasks for rendering. */
function getSortedTasks() {
  const copy = [..._tasks];
  if (_sortOrder === SORT_ORDERS.AZ) {
    copy.sort((a, b) => a.text.localeCompare(b.text, undefined, { sensitivity: 'base' }));
  } else if (_sortOrder === SORT_ORDERS.ZA) {
    copy.sort((a, b) => b.text.localeCompare(a.text, undefined, { sensitivity: 'base' }));
  } else {
    // STATUS: incomplete first, insertion order within group (stable sort)
    copy.sort((a, b) => {
      if (a.completed === b.completed) return 0;
      return a.completed ? 1 : -1;
    });
  }
  return copy;
}

/** Render the task list from the current in-memory state. */
export function renderTasks() {
  if (!_taskList) return;
  _taskList.innerHTML = '';

  const sorted = getSortedTasks();
  if (sorted.length === 0) {
    const li = document.createElement('li');
    li.className = 'task-empty';
    li.textContent = 'No tasks yet. Add one above.';
    _taskList.appendChild(li);
    return;
  }

  for (const task of sorted) {
    const li = document.createElement('li');
    li.className = 'task-item';
    li.dataset.id = task.id;

    // Checkbox
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', `Mark "${task.text}" as ${task.completed ? 'incomplete' : 'complete'}`);
    checkbox.addEventListener('change', () => toggleComplete(task.id));

    // Text span
    const textSpan = document.createElement('span');
    textSpan.className = `task-text${task.completed ? ' completed' : ''}`;
    textSpan.textContent = task.text;

    // Actions container
    const actions = document.createElement('div');
    actions.className = 'task-actions';

    // Edit button
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'task-btn';
    editBtn.textContent = '✏️';
    editBtn.setAttribute('aria-label', `Edit task: ${task.text}`);
    editBtn.addEventListener('click', () => startEditTask(li, task));

    // Delete button
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'task-btn delete-btn';
    delBtn.textContent = '🗑️';
    delBtn.setAttribute('aria-label', `Delete task: ${task.text}`);
    delBtn.addEventListener('click', () => deleteTask(task.id));

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    li.appendChild(checkbox);
    li.appendChild(textSpan);
    li.appendChild(actions);
    _taskList.appendChild(li);
  }
}

/** Render an inline edit UI inside an existing task list item. */
function startEditTask(li, task) {
  // Replace text span with input
  const textSpan = li.querySelector('.task-text');
  const actions  = li.querySelector('.task-actions');
  if (!textSpan || !actions) return;

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'task-edit-input';
  input.value = task.text;
  input.maxLength = 200;
  input.setAttribute('aria-label', 'Edit task text');

  // Replace textSpan with input
  li.replaceChild(input, textSpan);

  // Swap edit/delete with save/cancel
  actions.innerHTML = '';

  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.className = 'task-btn';
  saveBtn.textContent = '💾';
  saveBtn.setAttribute('aria-label', 'Save edit');
  saveBtn.addEventListener('click', () => {
    editTask(task.id, input.value);
  });

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'task-btn';
  cancelBtn.textContent = '✖️';
  cancelBtn.setAttribute('aria-label', 'Cancel edit');
  cancelBtn.addEventListener('click', () => renderTasks());

  actions.appendChild(saveBtn);
  actions.appendChild(cancelBtn);
  input.focus();

  // Save on Enter, cancel on Escape
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter')  { e.preventDefault(); editTask(task.id, input.value); }
    if (e.key === 'Escape') { e.preventDefault(); renderTasks(); }
  });
}

/**
 * Add a new task.
 * @param {string} text
 */
export function addTask(text) {
  const trimmed = text.trim();
  if (!trimmed) {
    showTaskError('Task cannot be empty.');
    return false;
  }
  showTaskError(null);
  const capped = trimmed.slice(0, 500);
  const task = {
    id:        crypto.randomUUID(),
    text:      capped,
    completed: false,
    createdAt: Date.now(),
  };
  _tasks.push(task);
  persistTasks();
  renderTasks();
  return true;
}

/**
 * Edit an existing task's text.
 * @param {string} id
 * @param {string} newText
 */
export function editTask(id, newText) {
  const trimmed = newText.trim();
  if (!trimmed) {
    showTaskError('Task text cannot be empty.');
    renderTasks();
    return false;
  }
  if (trimmed.length > 200) {
    showTaskError('Task text cannot exceed 200 characters when editing.');
    renderTasks();
    return false;
  }
  const idx = _tasks.findIndex(t => t.id === id);
  if (idx === -1) return false;
  showTaskError(null);
  _tasks[idx] = { ..._tasks[idx], text: trimmed };
  persistTasks();
  renderTasks();
  return true;
}

/**
 * Delete a task by id.
 * @param {string} id
 */
export function deleteTask(id) {
  _tasks = _tasks.filter(t => t.id !== id);
  persistTasks();
  renderTasks();
}

/**
 * Toggle a task's completion state.
 * @param {string} id
 */
export function toggleComplete(id) {
  const idx = _tasks.findIndex(t => t.id === id);
  if (idx === -1) return;
  _tasks[idx] = { ..._tasks[idx], completed: !_tasks[idx].completed };
  persistTasks();
  renderTasks();
}

/**
 * Set the active sort order and re-render.
 * @param {'status'|'az'|'za'} order
 */
export function setSortOrder(order) {
  _sortOrder = order;
  renderTasks();
}

/**
 * Initialize the Task List panel.
 */
export function initTasks() {
  const form      = document.getElementById('task-form');
  const input     = document.getElementById('task-input');
  const sortEl    = document.getElementById('task-sort');
  _taskList       = document.getElementById('task-list');
  _taskError      = document.getElementById('task-error');

  if (!form || !input || !sortEl || !_taskList || !_taskError) {
    console.warn('[Tasks] Missing DOM elements — skipping initTasks()');
    return;
  }

  // Load from localStorage
  _tasks     = storageGet('tdl_tasks', []);
  _sortOrder = SORT_ORDERS.STATUS;
  sortEl.value = SORT_ORDERS.STATUS;

  // Clear error on typing
  input.addEventListener('input', () => showTaskError(null));

  // Form submit → add task
  form.addEventListener('submit', e => {
    e.preventDefault();
    const ok = addTask(input.value);
    if (ok) input.value = '';
  });

  // Sort change
  sortEl.addEventListener('change', () => setSortOrder(sortEl.value));

  renderTasks();
}

/* =============================================================
   SECTION 5: Quick Links Panel
   ============================================================= */

/** In-memory links store. */
let _links         = [];

/** DOM refs (set in initQuickLinks). */
let _linksList     = null;
let _linksError    = null;

/** Show or hide the quick links error message. */
function showLinksError(msg) {
  if (!_linksError) return;
  if (msg) {
    _linksError.textContent = msg;
    _linksError.hidden = false;
  } else {
    _linksError.textContent = '';
    _linksError.hidden = true;
  }
}

/** Persist the in-memory links array to localStorage. */
function persistLinks() {
  const ok = storageSet('tdl_quicklinks', _links);
  if (!ok) showLinksError('Could not save data. Changes are active this session only.');
}

/**
 * Validate a URL: must parse via new URL() and use http/https.
 * @param {string} url
 * @returns {boolean}
 */
function isValidUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Rebuild the quick links list DOM. */
export function renderLinks() {
  if (!_linksList) return;
  _linksList.innerHTML = '';

  if (_links.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'quicklinks-empty';
    empty.textContent = 'No quick links yet. Add one above.';
    _linksList.appendChild(empty);
    return;
  }

  for (const link of _links) {
    const item = document.createElement('div');
    item.className = 'quicklink-item';
    item.dataset.id = link.id;

    const linkBtn = document.createElement('button');
    linkBtn.type = 'button';
    linkBtn.className = 'quicklink-btn';
    linkBtn.textContent = link.label;
    linkBtn.setAttribute('aria-label', `Open ${link.label}: ${link.url}`);
    linkBtn.title = link.url;
    linkBtn.addEventListener('click', () => openLink(link.url));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'quicklink-delete-btn';
    delBtn.textContent = '🗑️';
    delBtn.setAttribute('aria-label', `Delete link: ${link.label}`);
    delBtn.addEventListener('click', () => deleteLink(link.id));

    item.appendChild(linkBtn);
    item.appendChild(delBtn);
    _linksList.appendChild(item);
  }
}

/**
 * Add a new quick link.
 * @param {string} label
 * @param {string} url
 */
export function addLink(label, url) {
  const trimLabel = label.trim();
  if (!trimLabel) {
    showLinksError('Please enter a label for this link.');
    return false;
  }
  if (!isValidUrl(url)) {
    showLinksError('Please enter a valid URL starting with http:// or https://');
    return false;
  }
  showLinksError(null);
  _links.push({
    id:        crypto.randomUUID(),
    label:     trimLabel,
    url:       url.trim(),
    createdAt: Date.now(),
  });
  persistLinks();
  renderLinks();
  return true;
}

/**
 * Delete a quick link by id.
 * @param {string} id
 */
export function deleteLink(id) {
  _links = _links.filter(l => l.id !== id);
  persistLinks();
  renderLinks();
}

/**
 * Open a URL in a new tab, after re-validating.
 * @param {string} url
 */
export function openLink(url) {
  if (!isValidUrl(url)) {
    showLinksError('This link has an invalid URL and cannot be opened.');
    return;
  }
  window.open(url, '_blank', 'noopener');
}

/**
 * Initialize the Quick Links panel.
 */
export function initQuickLinks() {
  const form       = document.getElementById('quicklinks-form');
  const labelInput = document.getElementById('quicklinks-label');
  const urlInput   = document.getElementById('quicklinks-url');
  _linksList       = document.getElementById('quicklinks-list');
  _linksError      = document.getElementById('quicklinks-error');

  if (!form || !labelInput || !urlInput || !_linksList || !_linksError) {
    console.warn('[QuickLinks] Missing DOM elements — skipping initQuickLinks()');
    return;
  }

  // Load from localStorage
  _links = storageGet('tdl_quicklinks', []);

  // Clear error on input
  [labelInput, urlInput].forEach(el => {
    el.addEventListener('input', () => showLinksError(null));
  });

  // Form submit → add link
  form.addEventListener('submit', e => {
    e.preventDefault();
    const ok = addLink(labelInput.value, urlInput.value);
    if (ok) {
      labelInput.value = '';
      urlInput.value   = '';
    }
  });

  renderLinks();
}

/* =============================================================
   SECTION 6: Theme Toggle
   ============================================================= */

/** Active theme in memory (in case localStorage is unavailable). */
let _currentTheme = 'light';

/**
 * Apply a theme by setting data-theme on <html>.
 * @param {string} theme 'light' | 'dark'
 */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  _currentTheme = theme;
}

/**
 * Return the currently active theme string.
 * @returns {'light'|'dark'}
 */
export function getCurrentTheme() {
  return _currentTheme;
}

/**
 * Toggle between light and dark themes.
 * Persists to localStorage; on failure, applies for session only.
 */
export function toggleTheme() {
  const next = _currentTheme === 'light' ? 'dark' : 'light';
  applyTheme(next);
  // Silently ignore storage failures — no error surfaced for theme
  storageSet('tdl_theme', next);
}

/**
 * Initialize the Theme Toggle.
 * Reads saved preference, applies it, wires the toggle button.
 */
export function initTheme() {
  const btn = document.getElementById('theme-toggle');
  if (!btn) {
    console.warn('[Theme] #theme-toggle not found — skipping initTheme()');
    return;
  }

  const saved = storageGet('tdl_theme', 'light');
  applyTheme(saved === 'dark' ? 'dark' : 'light');

  btn.addEventListener('click', toggleTheme);
}

/* =============================================================
   SECTION 7: App Orchestration — DOMContentLoaded
   ============================================================= */

/**
 * Check that a selector exists in the DOM before initializing a panel.
 * Logs a warning and returns false if missing.
 * @param {string} selector CSS selector
 * @param {string} name     Human-readable panel name
 * @returns {boolean}
 */
function panelExists(selector, name) {
  if (!document.querySelector(selector)) {
    console.warn(`[App] Panel container "${selector}" not found — skipping ${name}`);
    return false;
  }
  return true;
}

document.addEventListener('DOMContentLoaded', () => {
  // Theme must be first to avoid flash of wrong theme
  if (panelExists('#theme-toggle', 'initTheme')) {
    initTheme();
  }

  if (panelExists('.panel-greeting', 'initGreeting')) {
    initGreeting();
  }

  if (panelExists('.panel-timer', 'initTimer')) {
    initTimer();
  }

  if (panelExists('.panel-tasks', 'initTasks')) {
    initTasks();
  }

  if (panelExists('.panel-quicklinks', 'initQuickLinks')) {
    initQuickLinks();
  }
});
=======
/**
 * js/app.js — To-Do List Life Dashboard
 * ALL JavaScript logic in one file.
 * Organized with clear section comments.
 */

/* =============================================================
   SECTION 1: Storage Utilities
   ============================================================= */

/**
 * Detect whether localStorage is available and writable.
 * @returns {boolean}
 */
function storageAvailable() {
  try {
    const testKey = '__storage_test__';
    localStorage.setItem(testKey, '1');
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Read and JSON-parse a value from localStorage.
 * @param {string} key
 * @param {*} fallback
 * @returns {*}
 */
function storageGet(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * JSON-stringify and write a value to localStorage.
 * @param {string} key
 * @param {*} value
 * @returns {boolean} true on success, false on quota/security error
 */
function storageSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/* =============================================================
   SECTION 2: Greeting Panel
   ============================================================= */

/** Day and month name arrays for date formatting. */
const DAY_NAMES   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MONTH_NAMES = ['January','February','March','April','May','June',
                     'July','August','September','October','November','December'];

/**
 * Format a Date object as "DayName, D Month YYYY".
 * @param {Date} date
 * @returns {string}
 */
export function formatDate(date) {
  const dayName   = DAY_NAMES[date.getDay()];
  const day       = date.getDate();
  const monthName = MONTH_NAMES[date.getMonth()];
  const year      = date.getFullYear();
  return `${dayName}, ${day} ${monthName} ${year}`;
}

/**
 * Format hours, minutes, seconds as zero-padded "HH:MM:SS".
 * @param {number} h  0–23
 * @param {number} m  0–59
 * @param {number} s  0–59
 * @returns {string}
 */
export function formatTime(h, m, s) {
  return [h, m, s].map(n => String(n).padStart(2, '0')).join(':');
}

/**
 * Return the time-based greeting string.
 * @param {number} hour       0–23
 * @param {string|null} username
 * @returns {string}
 */
export function getGreeting(hour, username) {
  let phrase;
  if (hour >= 5  && hour <= 11) phrase = 'Good Morning';
  else if (hour >= 12 && hour <= 17) phrase = 'Good Afternoon';
  else if (hour >= 18 && hour <= 21) phrase = 'Good Evening';
  else phrase = 'Good Night';

  return username ? `${phrase}, ${username}` : phrase;
}

/**
 * Initialize the Greeting panel.
 * Renders date once, then starts a 1-second clock interval.
 */
export function initGreeting() {
  const dateEl     = document.getElementById('greeting-date');
  const timeEl     = document.getElementById('greeting-time');
  const greetingEl = document.getElementById('greeting-text');

  if (!dateEl || !timeEl || !greetingEl) {
    console.warn('[Greeting] Missing DOM elements — skipping initGreeting()');
    return;
  }

  const username = storageGet('tdl_username', null) || null;

  function tick() {
    const now = new Date();
    dateEl.textContent     = formatDate(now);
    timeEl.textContent     = formatTime(now.getHours(), now.getMinutes(), now.getSeconds());
    greetingEl.textContent = getGreeting(now.getHours(), username);
  }

  tick();
  setInterval(tick, 1000);
}

/* =============================================================
   SECTION 3: Focus Timer Panel
   ============================================================= */

/** Timer mode definitions. */
export const TIMER_MODES = {
  focus:      { label: 'Focus',       seconds: 25 * 60 },
  shortBreak: { label: 'Short Break', seconds:  5 * 60 },
  longBreak:  { label: 'Long Break',  seconds: 15 * 60 },
};

/**
 * Format a seconds count as zero-padded "MM:SS".
 * @param {number} totalSeconds
 * @returns {string}
 */
export function formatTimerTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Play a mode-specific audio alert via Web Audio API.
 * Swallows all errors silently — visual notification always fires.
 * @param {'focus'|'shortBreak'|'longBreak'} mode
 */
export function playTimerAlert(mode) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    const sequences = {
      focus:      [{ freq: 660, duration: 0.4 }, { freq: 528, duration: 0.4 }, { freq: 396, duration: 0.4 }],
      shortBreak: [{ freq: 528, duration: 0.8 }],
      longBreak:  [{ freq: 396, duration: 0.5 }, { freq: 528, duration: 0.5 }],
    };

    let startTime = ctx.currentTime;
    for (const { freq, duration } of sequences[mode]) {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.0, startTime);
      gain.gain.linearRampToValueAtTime(0.4, startTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.start(startTime);
      osc.stop(startTime + duration);
      startTime += duration + 0.1;
    }

    setTimeout(() => ctx.close(), (startTime - ctx.currentTime + 0.5) * 1000);
  } catch {
    // Audio unavailable — visual notification still fires
  }
}

/**
 * Initialize the Focus Timer panel.
 */
export function initTimer() {
  const panelEl        = document.querySelector('.panel-timer');
  const displayEl      = document.getElementById('timer-display');
  const startBtn       = document.getElementById('timer-start');
  const stopBtn        = document.getElementById('timer-stop');
  const resetBtn       = document.getElementById('timer-reset');
  const notifEl        = document.getElementById('timer-notification');
  const modeBtns       = document.querySelectorAll('[data-mode]');

  if (!panelEl || !displayEl || !startBtn || !stopBtn || !resetBtn || !notifEl) {
    console.warn('[Timer] Missing DOM elements — skipping initTimer()');
    return;
  }

  /** @type {{ mode: string, status: string, seconds: number, intervalId: number|null }} */
  const state = {
    mode:       'focus',
    status:     'idle',
    seconds:    TIMER_MODES.focus.seconds,
    intervalId: null,
  };

  function updateDisplay() {
    displayEl.textContent = formatTimerTime(state.seconds);
  }

  function setActiveMode(mode) {
    modeBtns.forEach(btn => {
      const isActive = btn.dataset.mode === mode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
  }

  function showNotification(mode) {
    const messages = {
      focus:      'Focus session complete! 🎉',
      shortBreak: 'Break time! ☕',
      longBreak:  'Long break over — ready again! 🌿',
    };
    notifEl.textContent = messages[mode] || 'Timer complete!';
    notifEl.hidden = false;
    notifEl.setAttribute('aria-hidden', 'false');
    setTimeout(() => {
      notifEl.hidden = true;
      notifEl.setAttribute('aria-hidden', 'true');
    }, 3000);
  }

  function tick() {
    if (state.status !== 'running') return;
    state.seconds -= 1;
    updateDisplay();
    if (state.seconds <= 0) {
      state.seconds = 0;
      clearInterval(state.intervalId);
      state.intervalId = null;
      state.status = 'idle';
      updateDisplay();
      playTimerAlert(state.mode);
      showNotification(state.mode);
    }
  }

  function start() {
    if (state.status === 'running') return;
    state.status = 'running';
    state.intervalId = setInterval(tick, 1000);
  }

  function stop() {
    if (state.status !== 'running') return;
    clearInterval(state.intervalId);
    state.intervalId = null;
    state.status = 'paused';
  }

  function reset() {
    clearInterval(state.intervalId);
    state.intervalId = null;
    state.status = 'idle';
    state.seconds = TIMER_MODES[state.mode].seconds;
    updateDisplay();
  }

  function selectMode(mode) {
    if (!TIMER_MODES[mode]) return;
    clearInterval(state.intervalId);
    state.intervalId = null;
    state.mode    = mode;
    state.status  = 'idle';
    state.seconds = TIMER_MODES[mode].seconds;
    setActiveMode(mode);
    updateDisplay();
  }

  // Wire controls
  startBtn.addEventListener('click', start);
  stopBtn.addEventListener('click', stop);
  resetBtn.addEventListener('click', reset);

  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => selectMode(btn.dataset.mode));
  });

  // Initial render
  updateDisplay();
  setActiveMode('focus');
}

/* =============================================================
   SECTION 4: Task List Panel
   ============================================================= */

/** Sort order identifiers. */
const SORT_ORDERS = { STATUS: 'status', AZ: 'az', ZA: 'za' };

/** In-memory task store and active sort. */
let _tasks     = [];
let _sortOrder = SORT_ORDERS.STATUS;

/** DOM refs (set in initTasks). */
let _taskList  = null;
let _taskError = null;

/** Show or hide the task error message. */
function showTaskError(msg) {
  if (!_taskError) return;
  if (msg) {
    _taskError.textContent = msg;
    _taskError.hidden = false;
  } else {
    _taskError.textContent = '';
    _taskError.hidden = true;
  }
}

/** Persist the in-memory task array to localStorage. */
function persistTasks() {
  const ok = storageSet('tdl_tasks', _tasks);
  if (!ok) showTaskError('Could not save data. Changes are active this session only.');
}

/** Return a sorted copy of _tasks for rendering. */
function getSortedTasks() {
  const copy = [..._tasks];
  if (_sortOrder === SORT_ORDERS.AZ) {
    copy.sort((a, b) => a.text.localeCompare(b.text, undefined, { sensitivity: 'base' }));
  } else if (_sortOrder === SORT_ORDERS.ZA) {
    copy.sort((a, b) => b.text.localeCompare(a.text, undefined, { sensitivity: 'base' }));
  } else {
    // STATUS: incomplete first, insertion order within group (stable sort)
    copy.sort((a, b) => {
      if (a.completed === b.completed) return 0;
      return a.completed ? 1 : -1;
    });
  }
  return copy;
}

/** Render the task list from the current in-memory state. */
export function renderTasks() {
  if (!_taskList) return;
  _taskList.innerHTML = '';

  const sorted = getSortedTasks();
  if (sorted.length === 0) {
    const li = document.createElement('li');
    li.className = 'task-empty';
    li.textContent = 'No tasks yet. Add one above.';
    _taskList.appendChild(li);
    return;
  }

  for (const task of sorted) {
    const li = document.createElement('li');
    li.className = 'task-item';
    li.dataset.id = task.id;

    // Checkbox
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', `Mark "${task.text}" as ${task.completed ? 'incomplete' : 'complete'}`);
    checkbox.addEventListener('change', () => toggleComplete(task.id));

    // Text span
    const textSpan = document.createElement('span');
    textSpan.className = `task-text${task.completed ? ' completed' : ''}`;
    textSpan.textContent = task.text;

    // Actions container
    const actions = document.createElement('div');
    actions.className = 'task-actions';

    // Edit button
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'task-btn';
    editBtn.textContent = '✏️';
    editBtn.setAttribute('aria-label', `Edit task: ${task.text}`);
    editBtn.addEventListener('click', () => startEditTask(li, task));

    // Delete button
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'task-btn delete-btn';
    delBtn.textContent = '🗑️';
    delBtn.setAttribute('aria-label', `Delete task: ${task.text}`);
    delBtn.addEventListener('click', () => deleteTask(task.id));

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    li.appendChild(checkbox);
    li.appendChild(textSpan);
    li.appendChild(actions);
    _taskList.appendChild(li);
  }
}

/** Render an inline edit UI inside an existing task list item. */
function startEditTask(li, task) {
  // Replace text span with input
  const textSpan = li.querySelector('.task-text');
  const actions  = li.querySelector('.task-actions');
  if (!textSpan || !actions) return;

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'task-edit-input';
  input.value = task.text;
  input.maxLength = 200;
  input.setAttribute('aria-label', 'Edit task text');

  // Replace textSpan with input
  li.replaceChild(input, textSpan);

  // Swap edit/delete with save/cancel
  actions.innerHTML = '';

  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.className = 'task-btn';
  saveBtn.textContent = '💾';
  saveBtn.setAttribute('aria-label', 'Save edit');
  saveBtn.addEventListener('click', () => {
    editTask(task.id, input.value);
  });

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'task-btn';
  cancelBtn.textContent = '✖️';
  cancelBtn.setAttribute('aria-label', 'Cancel edit');
  cancelBtn.addEventListener('click', () => renderTasks());

  actions.appendChild(saveBtn);
  actions.appendChild(cancelBtn);
  input.focus();

  // Save on Enter, cancel on Escape
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter')  { e.preventDefault(); editTask(task.id, input.value); }
    if (e.key === 'Escape') { e.preventDefault(); renderTasks(); }
  });
}

/**
 * Add a new task.
 * @param {string} text
 */
export function addTask(text) {
  const trimmed = text.trim();
  if (!trimmed) {
    showTaskError('Task cannot be empty.');
    return false;
  }
  showTaskError(null);
  const capped = trimmed.slice(0, 500);
  const task = {
    id:        crypto.randomUUID(),
    text:      capped,
    completed: false,
    createdAt: Date.now(),
  };
  _tasks.push(task);
  persistTasks();
  renderTasks();
  return true;
}

/**
 * Edit an existing task's text.
 * @param {string} id
 * @param {string} newText
 */
export function editTask(id, newText) {
  const trimmed = newText.trim();
  if (!trimmed) {
    showTaskError('Task text cannot be empty.');
    renderTasks();
    return false;
  }
  if (trimmed.length > 200) {
    showTaskError('Task text cannot exceed 200 characters when editing.');
    renderTasks();
    return false;
  }
  const idx = _tasks.findIndex(t => t.id === id);
  if (idx === -1) return false;
  showTaskError(null);
  _tasks[idx] = { ..._tasks[idx], text: trimmed };
  persistTasks();
  renderTasks();
  return true;
}

/**
 * Delete a task by id.
 * @param {string} id
 */
export function deleteTask(id) {
  _tasks = _tasks.filter(t => t.id !== id);
  persistTasks();
  renderTasks();
}

/**
 * Toggle a task's completion state.
 * @param {string} id
 */
export function toggleComplete(id) {
  const idx = _tasks.findIndex(t => t.id === id);
  if (idx === -1) return;
  _tasks[idx] = { ..._tasks[idx], completed: !_tasks[idx].completed };
  persistTasks();
  renderTasks();
}

/**
 * Set the active sort order and re-render.
 * @param {'status'|'az'|'za'} order
 */
export function setSortOrder(order) {
  _sortOrder = order;
  renderTasks();
}

/**
 * Initialize the Task List panel.
 */
export function initTasks() {
  const form      = document.getElementById('task-form');
  const input     = document.getElementById('task-input');
  const sortEl    = document.getElementById('task-sort');
  _taskList       = document.getElementById('task-list');
  _taskError      = document.getElementById('task-error');

  if (!form || !input || !sortEl || !_taskList || !_taskError) {
    console.warn('[Tasks] Missing DOM elements — skipping initTasks()');
    return;
  }

  // Load from localStorage
  _tasks     = storageGet('tdl_tasks', []);
  _sortOrder = SORT_ORDERS.STATUS;
  sortEl.value = SORT_ORDERS.STATUS;

  // Clear error on typing
  input.addEventListener('input', () => showTaskError(null));

  // Form submit → add task
  form.addEventListener('submit', e => {
    e.preventDefault();
    const ok = addTask(input.value);
    if (ok) input.value = '';
  });

  // Sort change
  sortEl.addEventListener('change', () => setSortOrder(sortEl.value));

  renderTasks();
}

/* =============================================================
   SECTION 5: Quick Links Panel
   ============================================================= */

/** In-memory links store. */
let _links         = [];

/** DOM refs (set in initQuickLinks). */
let _linksList     = null;
let _linksError    = null;

/** Show or hide the quick links error message. */
function showLinksError(msg) {
  if (!_linksError) return;
  if (msg) {
    _linksError.textContent = msg;
    _linksError.hidden = false;
  } else {
    _linksError.textContent = '';
    _linksError.hidden = true;
  }
}

/** Persist the in-memory links array to localStorage. */
function persistLinks() {
  const ok = storageSet('tdl_quicklinks', _links);
  if (!ok) showLinksError('Could not save data. Changes are active this session only.');
}

/**
 * Validate a URL: must parse via new URL() and use http/https.
 * @param {string} url
 * @returns {boolean}
 */
function isValidUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Rebuild the quick links list DOM. */
export function renderLinks() {
  if (!_linksList) return;
  _linksList.innerHTML = '';

  if (_links.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'quicklinks-empty';
    empty.textContent = 'No quick links yet. Add one above.';
    _linksList.appendChild(empty);
    return;
  }

  for (const link of _links) {
    const item = document.createElement('div');
    item.className = 'quicklink-item';
    item.dataset.id = link.id;

    const linkBtn = document.createElement('button');
    linkBtn.type = 'button';
    linkBtn.className = 'quicklink-btn';
    linkBtn.textContent = link.label;
    linkBtn.setAttribute('aria-label', `Open ${link.label}: ${link.url}`);
    linkBtn.title = link.url;
    linkBtn.addEventListener('click', () => openLink(link.url));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'quicklink-delete-btn';
    delBtn.textContent = '🗑️';
    delBtn.setAttribute('aria-label', `Delete link: ${link.label}`);
    delBtn.addEventListener('click', () => deleteLink(link.id));

    item.appendChild(linkBtn);
    item.appendChild(delBtn);
    _linksList.appendChild(item);
  }
}

/**
 * Add a new quick link.
 * @param {string} label
 * @param {string} url
 */
export function addLink(label, url) {
  const trimLabel = label.trim();
  if (!trimLabel) {
    showLinksError('Please enter a label for this link.');
    return false;
  }
  if (!isValidUrl(url)) {
    showLinksError('Please enter a valid URL starting with http:// or https://');
    return false;
  }
  showLinksError(null);
  _links.push({
    id:        crypto.randomUUID(),
    label:     trimLabel,
    url:       url.trim(),
    createdAt: Date.now(),
  });
  persistLinks();
  renderLinks();
  return true;
}

/**
 * Delete a quick link by id.
 * @param {string} id
 */
export function deleteLink(id) {
  _links = _links.filter(l => l.id !== id);
  persistLinks();
  renderLinks();
}

/**
 * Open a URL in a new tab, after re-validating.
 * @param {string} url
 */
export function openLink(url) {
  if (!isValidUrl(url)) {
    showLinksError('This link has an invalid URL and cannot be opened.');
    return;
  }
  window.open(url, '_blank', 'noopener');
}

/**
 * Initialize the Quick Links panel.
 */
export function initQuickLinks() {
  const form       = document.getElementById('quicklinks-form');
  const labelInput = document.getElementById('quicklinks-label');
  const urlInput   = document.getElementById('quicklinks-url');
  _linksList       = document.getElementById('quicklinks-list');
  _linksError      = document.getElementById('quicklinks-error');

  if (!form || !labelInput || !urlInput || !_linksList || !_linksError) {
    console.warn('[QuickLinks] Missing DOM elements — skipping initQuickLinks()');
    return;
  }

  // Load from localStorage
  _links = storageGet('tdl_quicklinks', []);

  // Clear error on input
  [labelInput, urlInput].forEach(el => {
    el.addEventListener('input', () => showLinksError(null));
  });

  // Form submit → add link
  form.addEventListener('submit', e => {
    e.preventDefault();
    const ok = addLink(labelInput.value, urlInput.value);
    if (ok) {
      labelInput.value = '';
      urlInput.value   = '';
    }
  });

  renderLinks();
}

/* =============================================================
   SECTION 6: Theme Toggle
   ============================================================= */

/** Active theme in memory (in case localStorage is unavailable). */
let _currentTheme = 'light';

/**
 * Apply a theme by setting data-theme on <html>.
 * @param {string} theme 'light' | 'dark'
 */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  _currentTheme = theme;
}

/**
 * Return the currently active theme string.
 * @returns {'light'|'dark'}
 */
export function getCurrentTheme() {
  return _currentTheme;
}

/**
 * Toggle between light and dark themes.
 * Persists to localStorage; on failure, applies for session only.
 */
export function toggleTheme() {
  const next = _currentTheme === 'light' ? 'dark' : 'light';
  applyTheme(next);
  // Silently ignore storage failures — no error surfaced for theme
  storageSet('tdl_theme', next);
}

/**
 * Initialize the Theme Toggle.
 * Reads saved preference, applies it, wires the toggle button.
 */
export function initTheme() {
  const btn = document.getElementById('theme-toggle');
  if (!btn) {
    console.warn('[Theme] #theme-toggle not found — skipping initTheme()');
    return;
  }

  const saved = storageGet('tdl_theme', 'light');
  applyTheme(saved === 'dark' ? 'dark' : 'light');

  btn.addEventListener('click', toggleTheme);
}

/* =============================================================
   SECTION 7: App Orchestration — DOMContentLoaded
   ============================================================= */

/**
 * Check that a selector exists in the DOM before initializing a panel.
 * Logs a warning and returns false if missing.
 * @param {string} selector CSS selector
 * @param {string} name     Human-readable panel name
 * @returns {boolean}
 */
function panelExists(selector, name) {
  if (!document.querySelector(selector)) {
    console.warn(`[App] Panel container "${selector}" not found — skipping ${name}`);
    return false;
  }
  return true;
}

document.addEventListener('DOMContentLoaded', () => {
  // Theme must be first to avoid flash of wrong theme
  if (panelExists('#theme-toggle', 'initTheme')) {
    initTheme();
  }

  if (panelExists('.panel-greeting', 'initGreeting')) {
    initGreeting();
  }

  if (panelExists('.panel-timer', 'initTimer')) {
    initTimer();
  }

  if (panelExists('.panel-tasks', 'initTasks')) {
    initTasks();
  }

  if (panelExists('.panel-quicklinks', 'initQuickLinks')) {
    initQuickLinks();
  }
});
>>>>>>> dc941aa20d5e0a686ec3a949718d36feb86f3c7f
