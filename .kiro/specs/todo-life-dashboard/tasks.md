# Implementation Plan: To-Do List Life Dashboard

## Overview

Implement a single-page web application using vanilla HTML5, CSS3, and ES6+ JavaScript following a module-per-panel architecture. The app runs via `file://` protocol with no build step. Implementation proceeds panel-by-panel, beginning with shared infrastructure (HTML shell, CSS tokens, storage module), then each functional panel, and ending with integration wiring and a full test suite.

---

## Tasks

- [x] 1. Set up project structure and shared infrastructure
  - Create `index.html` with semantic HTML shell: four panel containers (`.panel-greeting`, `.panel-timer`, `.panel-tasks`, `.panel-quicklinks`), a theme toggle button, and `<script type="module" src="js/app.js">`
  - Create `styles/main.css` with all CSS custom properties for light and dark themes (all 16 color tokens), base reset, and the responsive CSS Grid layout (single-column 320px, two-column 600px, three-column 1024px)
  - Create `js/storage.js` exporting `storageGet(key, fallback)`, `storageSet(key, value)`, and `storageAvailable()` — all wrapped in try/catch
  - Create stub files `js/app.js`, `js/greeting.js`, `js/timer.js`, `js/tasks.js`, `js/quicklinks.js`, `js/theme.js` with empty `init*` exports so `index.html` loads without errors
  - _Requirements: 12.1, 13.1, 13.3, 14.2, 14.3_

- [ ] 2. Implement Greeting Panel
  - [x] 2.1 Implement `greeting.js` — date/time display and greeting logic
    - Export `initGreeting()`: render date in `"DayName, D Month YYYY"` format, start 1 s `setInterval` clock updating `HH:MM:SS`, compute greeting string from `Date.getHours()` and `localStorage` key `tdl_username`
    - Export pure helper functions `formatDate(date)`, `formatTime(h, m, s)`, and `getGreeting(hour, username)` so they can be independently tested
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_
  - [ ] 2.2 Write property tests for Greeting Panel
    - **Property 1: Date Formatting Correctness** — for any `Date`, `formatDate` output matches `"DayName, D Month YYYY"` pattern
    - **Validates: Requirements 1.1**
    - **Property 2: Time Formatting with Leading Zeros** — for any h ∈ [0,23], m ∈ [0,59], s ∈ [0,59], `formatTime` returns zero-padded `HH:MM:SS`
    - **Validates: Requirements 1.2**
    - **Property 3: Greeting Selection Correctness** — for any hour ∈ [0,23] and optional username, `getGreeting` returns the correct greeting phrase
    - **Validates: Requirements 1.3, 1.4, 1.5, 1.6**
    - Write tests in `tests/property/greeting.property.test.js` using fast-check + Vitest, 100 iterations each
  - [ ]* 2.3 Write unit tests for Greeting Panel
    - Test `initGreeting()` populates DOM elements, verify `setInterval` is called
    - Write tests in `tests/unit/greeting.unit.test.js`
    - _Requirements: 1.1, 1.2_

- [x] 3. Implement Focus Timer Panel
  - [x] 3.1 Implement `timer.js` — state machine and display
    - Define `TIMER_MODES` constant with `focus` (1500 s), `shortBreak` (300 s), `longBreak` (900 s)
    - Implement in-memory `TimerState` object and state-transition functions: `start()`, `stop()`, `reset()`, `selectMode(mode)`, `tick()`
    - Export pure helper `formatTime(seconds)` returning `MM:SS` zero-padded string
    - Implement `playTimerAlert(mode)` using Web Audio API sine oscillator sequences (focus: 3 descending tones; shortBreak: 1 chime; longBreak: 2 rising tones); wrap entire body in try/catch
    - Implement visual notification banner shown for ≥ 3 s after timer reaches 00:00
    - Export `initTimer()` wiring all DOM controls to state machine
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_
  - [ ]* 3.2 Write property tests for Timer
    - **Property 4: Timer Mode Selection Resets to Idle** — for any state × mode, `selectMode()` → `{status:'idle', seconds: TIMER_MODES[mode].seconds}`
    - **Validates: Requirements 2.2, 2.6**
    - **Property 5: Timer Time Formatting** — for any seconds ∈ [0,1500], `formatTime` returns correct `MM:SS`
    - **Validates: Requirements 2.3**
    - **Property 6: Timer Tick Decrements by One Second** — for running state with seconds > 0, `tick()` decrements by 1; at seconds = 1, tick → idle + seconds = 0
    - **Validates: Requirements 2.4, 3.6**
    - **Property 7: Timer Start and Stop Transitions** — `start()` on idle/paused → running (idempotent on running); `stop()` on running → paused, seconds unchanged (idempotent on non-running)
    - **Validates: Requirements 3.1, 3.2, 3.3, 3.4**
    - **Property 8: Timer Reset Restores Mode Default** — for any state, `reset()` → `{status:'idle', seconds: TIMER_MODES[activeMode].seconds}`
    - **Validates: Requirements 3.5**
    - Write tests in `tests/property/timer.property.test.js`, 100 iterations each
  - [ ]* 3.3 Write unit tests for Timer
    - Test `initTimer()` renders mode buttons and timer display; mock `AudioContext` to verify alert called on countdown-to-zero; test visual banner appears ≥ 3 s
    - Write tests in `tests/unit/timer.unit.test.js`
    - _Requirements: 2.1, 2.5, 3.7_

- [ ] 4. Checkpoint — Greeting and Timer
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Implement Task List Panel
  - [x] 5.1 Implement `tasks.js` — CRUD operations and validation
    - Implement `addTask(text)`: trim, reject whitespace-only (show inline error), cap at 500 chars, assign `id` via `crypto.randomUUID()`, set `completed: false`, `createdAt: Date.now()`, persist via `storageSet('tdl_tasks', ...)`
    - Implement `editTask(id, newText)`: trim, reject empty/whitespace, reject > 200 chars, update in-memory, persist
    - Implement `deleteTask(id)`: remove from array, persist
    - Implement `toggleComplete(id)`: flip `.completed`, persist
    - Show in-panel error notification if `storageSet` returns false
    - Export `initTasks()` wiring form, list container, and loading from `storageGet('tdl_tasks', [])`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 6.1, 6.2, 6.3, 6.4, 6.5, 7.1, 7.2, 7.3, 9.1, 9.2, 9.3, 9.4_
  - [x] 5.2 Implement `renderTasks()` and sorting logic in `tasks.js`
    - Implement `setSortOrder(order)` and `renderTasks()` that rebuilds the task list DOM from a sorted copy of the in-memory array
    - Sort orders: `status` (incomplete first, stable insertion order within group), `az` (case-insensitive A–Z), `za` (Z–A)
    - Default sort on load: `status`; sort order is NOT persisted; reset to `status` on reload
    - Strikethrough styling applied to completed task titles via a CSS class
    - _Requirements: 6.2, 6.3, 8.1, 8.2, 8.3, 8.4, 8.5_
  - [ ]* 5.3 Write property tests for Task CRUD and validation
    - **Property 9: Valid Task Addition Trims and Caps** — for any string with ≥ 1 non-whitespace char, `addTask` stores trimmed text capped at 500 chars
    - **Validates: Requirements 4.1, 4.2**
    - **Property 10: Whitespace-Only Task Rejection** — for any whitespace-only string, `addTask` leaves list length unchanged
    - **Validates: Requirements 4.3**
    - **Property 11: Valid Task Edit Trims and Validates Length** — valid (1–200 trimmed) updates task; empty/whitespace or > 200 chars rejects
    - **Validates: Requirements 5.3, 5.4, 5.5**
    - **Property 12: New Tasks Start in Incomplete State** — for any valid text, task created by `addTask` has `completed = false`
    - **Validates: Requirements 6.1**
    - **Property 13: Completion Toggle Round-Trip** — double `toggleComplete` restores original completion state
    - **Validates: Requirements 6.2, 6.3**
    - **Property 14: Task Deletion Isolation** — deleting one task from list of length n produces list of length n−1 with all other tasks intact
    - **Validates: Requirements 7.2**
    - Write tests in `tests/property/tasks.property.test.js`, mock `localStorage`, 100 iterations each
  - [ ]* 5.4 Write property tests for Task persistence and sorting
    - **Property 15: Task Mutations Persist to LocalStorage** — after each mutation (add/edit/delete/toggle), `tdl_tasks` in localStorage exactly matches in-memory state
    - **Validates: Requirements 4.4, 6.4, 7.3, 9.1, 9.2**
    - **Property 16: Completion-Status Sort Preserves Incomplete-First Invariant** — for any task array, status sort places all `completed=false` tasks before `completed=true`, stable within groups
    - **Validates: Requirements 8.2, 8.3**
    - **Property 17: Sort Does Not Alter Persisted Insertion Order** — after any `setSortOrder` call, `tdl_tasks` in localStorage remains in original insertion order
    - **Validates: Requirements 8.4, 8.5**
    - Append to `tests/property/tasks.property.test.js`
  - [ ]* 5.5 Write unit tests for Task List
    - Test empty localStorage renders empty list; test localStorage failure shows error notification; test cancel edit discards changes
    - Write tests in `tests/unit/tasks.unit.test.js`
    - _Requirements: 5.6, 9.3, 9.4_

- [x] 6. Implement Quick Links Panel
  - [x] 6.1 Implement `quicklinks.js` — add, delete, open, render
    - Implement `addLink(label, url)`: reject empty label (inline error), validate URL via `new URL(url)` + check `http:`/`https:` protocol (inline error on fail), assign id, `createdAt: Date.now()`, persist via `storageSet('tdl_quicklinks', ...)`
    - Implement `deleteLink(id)`: remove from array, persist
    - Implement `openLink(url)`: re-validate; if valid call `window.open(url, '_blank', 'noopener')`; if invalid show inline error, no `window.open`
    - Implement `renderLinks()`: rebuild link buttons DOM; show `"No quick links yet. Add one above."` when list is empty
    - Export `initQuickLinks()` wiring form and loading from `storageGet('tdl_quicklinks', [])`
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 11.1, 11.2, 11.3, 11.4_
  - [ ]* 6.2 Write property tests for Quick Links
    - **Property 18: Valid Quick Link Addition** — for any non-empty label + http/https URL, `addLink` succeeds and link appears in list
    - **Validates: Requirements 10.2**
    - **Property 19: Invalid Quick Link Rejection** — for any empty label or non-http/https or unparseable URL, `addLink` leaves list length unchanged
    - **Validates: Requirements 10.3**
    - **Property 20: Quick Link Deletion Isolation** — deleting one link from list of length n produces list of length n−1 with all other links intact
    - **Validates: Requirements 10.4, 10.5**
    - **Property 21: Quick Links Mutations Persist to LocalStorage** — after each mutation, `tdl_quicklinks` in localStorage exactly matches in-memory state
    - **Validates: Requirements 10.6, 11.2**
    - **Property 22: openLink Safety Gate** — valid URL → `window.open` called; invalid URL → `window.open` NOT called
    - **Validates: Requirements 11.1**
    - Write tests in `tests/property/quicklinks.property.test.js`, mock `localStorage` and `window.open`, 100 iterations each
  - [ ]* 6.3 Write unit tests for Quick Links
    - Test empty localStorage renders empty state text; test localStorage read failure shows error notification
    - Write tests in `tests/unit/quicklinks.unit.test.js`
    - _Requirements: 11.3, 11.4_

- [x] 7. Implement Theme Toggle
  - [x] 7.1 Implement `theme.js` — toggle, persist, and restore
    - Implement `initTheme()`: read `tdl_theme` from localStorage (default `'light'`), apply via `document.documentElement.setAttribute('data-theme', theme)`
    - Implement `toggleTheme()`: flip between `'light'` and `'dark'`, apply attribute, persist via `storageSet('tdl_theme', ...)`
    - Implement `getCurrentTheme()`: return current theme string
    - If localStorage write fails on toggle, apply theme for session only (no error surfaced for theme write failure)
    - Wire toggle button in `initTheme()` to call `toggleTheme()` on click
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6_
  - [ ]* 7.2 Write property tests for Theme
    - **Property 23: Theme Toggle Round-Trip** — for any starting theme, `toggleTheme()` twice returns to original theme
    - **Validates: Requirements 12.2**
    - **Property 24: Theme Mutations Persist to LocalStorage** — after `toggleTheme()`, `tdl_theme` in localStorage equals the newly active theme
    - **Validates: Requirements 12.3, 12.5**
    - Write tests in `tests/property/theme.property.test.js`, mock `localStorage`, 100 iterations each
  - [ ]* 7.3 Write unit tests for Theme
    - Test no-theme localStorage defaults to Light; test localStorage write fail still applies theme to DOM
    - Write tests in `tests/unit/theme.unit.test.js`
    - _Requirements: 12.4, 12.6_

- [ ] 8. Checkpoint — Tasks, Quick Links, and Theme
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Wire application and finalize `app.js`
  - [x] 9.1 Complete `app.js` orchestration
    - Import and call all five `init*` functions inside a `DOMContentLoaded` listener in the correct order: `initTheme`, `initGreeting`, `initTimer`, `initTasks`, `initQuickLinks`
    - Verify each panel's root container exists in `index.html` before calling its init function; log a warning and skip gracefully if a container is missing
    - _Requirements: 13.1, 14.1, 14.3_
  - [x] 9.2 Implement `storage.js` in full and validate error propagation
    - Complete `storageAvailable()` feature detection; ensure `storageGet` returns fallback on any parse error; ensure `storageSet` returns `false` on quota exceeded or security error
    - Manually test that each panel's error notification renders correctly when `storageSet` returns `false` (simulate by calling `storageSet` after disabling localStorage in DevTools)
    - _Requirements: 4.5, 9.4, 11.4, 12.6_

- [ ] 10. Set up Vitest + fast-check test environment
  - [x] 10.1 Initialize test environment
    - Create `package.json` with `"type": "module"`, add `vitest` and `fast-check` as dev dependencies with pinned versions
    - Create `vitest.config.js` with `environment: 'jsdom'` and test file globs covering `tests/unit/**` and `tests/property/**`
    - Create `tests/helpers/localStorageMock.js` exporting a `localStorageMock` object with `getItem`, `setItem`, `removeItem`, `clear` that stores to an in-memory map and a `reset()` helper
    - _Requirements: 14.2_
  - [ ] 10.2 Create smoke test file
    - Write `tests/smoke/dashboard.smoke.test.js`: load `index.html` via jsdom, assert all four panel containers are present in the DOM, assert no uncaught errors thrown during `DOMContentLoaded`
    - _Requirements: 13.1, 14.1, 14.4_

- [ ] 11. Final checkpoint — Full test suite
  - Run `vitest --run` and confirm all unit, property, and smoke tests pass with zero failures.
  - Ensure all tests pass, ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- All source files are plain ES6 modules — no transpilation or bundler required
- `index.html` must open correctly via `file://` without a local server
- Property tests use fast-check with `{ numRuns: 100 }` and mock `localStorage` via `localStorageMock`
- Each property test file is tagged with `// Feature: todo-life-dashboard, Property N: <text>`
- Checkpoints at tasks 4, 8, and 11 ensure incremental validation before moving to the next panel group

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["10.1"] },
    { "id": 1, "tasks": ["2.1", "3.1", "5.1", "6.1", "7.1", "9.2"] },
    { "id": 2, "tasks": ["5.2", "9.1"] },
    { "id": 3, "tasks": ["2.2", "2.3", "3.2", "3.3", "5.3", "6.2", "7.2"] },
    { "id": 4, "tasks": ["5.4", "5.5", "6.3", "7.3"] },
    { "id": 5, "tasks": ["10.2"] }
  ]
}
```
