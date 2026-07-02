# Design Document: To-Do List Life Dashboard

## Overview

The To-Do List Life Dashboard is a single-page web application that runs entirely in the browser using vanilla HTML5, CSS3, and ES6+ JavaScript. No backend, no bundler, no external frameworks — the app is a single `.html` file (with optional co-located `.css` and `.js` files) openable via the `file://` protocol in any modern desktop browser.

The interface is composed of four independent functional panels arranged on a responsive layout:

1. **Greeting Panel** — real-time clock, date, and time-based greeting
2. **Focus Timer** — Pomodoro-style countdown with three preset modes and audible/visual alerts
3. **Task List** — CRUD to-do list with sorting and LocalStorage persistence
4. **Quick Links** — user-defined shortcut buttons that open URLs in new tabs

A persistent **Theme Toggle** control switches between Light and Dark color schemes.

All persistent state (tasks, quick links, theme preference) is stored in `localStorage`. No network requests are made after initial page load.

---

## Architecture

The application follows a **module-per-panel** architecture. Each panel is an ES6 module that owns its own DOM subtree, state, and localStorage key. A thin `app.js` orchestration layer initializes all panels on `DOMContentLoaded`.

### High-level structure

```
index.html
├── <link> → styles/main.css
├── <script type="module"> → js/app.js
│
js/
├── app.js            # Bootstraps all panels, wires theme toggle
├── greeting.js       # Greeting panel — clock tick loop
├── timer.js          # Focus timer — countdown state machine
├── tasks.js          # Task list — CRUD + sort + localStorage
├── quicklinks.js     # Quick links — add/delete + localStorage
├── storage.js        # Thin localStorage wrapper with error handling
└── theme.js          # Theme toggle — class-swap + localStorage

styles/
└── main.css          # CSS custom properties for theming, responsive grid
```

### Data flow

```
User Interaction
      │
      ▼
Panel Module (e.g. tasks.js)
  ├── Mutates in-memory state
  ├── Re-renders its DOM subtree
  └── Calls storage.js → localStorage.setItem()
```

Panels are isolated — they do not communicate with each other. The only shared concern is the theme, which `theme.js` applies by toggling a `data-theme="dark"` attribute on `<html>`.

### Rendering strategy

Panels use **direct DOM manipulation** (no virtual DOM). Each panel exposes a `render()` function that rebuilds its list/display from current in-memory state. Renders are synchronous and complete well under the 100 ms interaction budget.

---

## Components and Interfaces

### `app.js` — Orchestrator

```js
// Initializes all panels in order on DOMContentLoaded
import { initGreeting }    from './greeting.js';
import { initTimer }       from './timer.js';
import { initTasks }       from './tasks.js';
import { initQuickLinks }  from './quicklinks.js';
import { initTheme }       from './theme.js';

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initGreeting();
  initTimer();
  initTasks();
  initQuickLinks();
});
```

### `greeting.js` — Greeting Panel

**Public API:**
```js
export function initGreeting(): void
```

**Responsibilities:**
- Renders date in `"Day, DD Month YYYY"` format using `Date` API
- Starts a `setInterval` tick every 1000 ms to update HH:MM:SS clock
- Reads username from `localStorage` key `greeting_username`
- Computes greeting string based on `Date.getHours()`

**Greeting logic:**
| Hour range | Greeting |
|---|---|
| 05–11 | Good Morning |
| 12–17 | Good Afternoon |
| 18–21 | Good Evening |
| 22–23, 00–04 | Good Night |

### `timer.js` — Focus Timer

**Public API:**
```js
export function initTimer(): void
```

**Internal state machine:**

```
         ┌──────────────────────────────────────────┐
         │                 IDLE                     │
         │  (shows mode default duration)           │
         └──────────┬──────────────────┬────────────┘
                    │ start            │ reset / mode change
                    ▼                  │
         ┌──────────────────┐          │
         │    RUNNING       │──────────┘
         │  (tick every 1s) │
         └──────┬───────────┘
                │ stop / reaches 00:00
                ▼
         ┌──────────────────┐
         │    PAUSED        │──── start ──► RUNNING
         └──────────────────┘
```

State transitions:
- `start()` — IDLE/PAUSED → RUNNING; ignored if already RUNNING
- `stop()` — RUNNING → PAUSED; ignored if not RUNNING
- `reset()` — any → IDLE, restores mode default duration
- `selectMode(mode)` — any → IDLE, loads new mode duration (stops countdown)
- `tick()` — called by `setInterval` 1000 ms; decrements seconds; if reaches 0 → fires alert → IDLE

**Alert mechanism:**

Each timer mode fires a distinct sound when it reaches 00:00, synthesised entirely with the Web Audio API — no audio files needed, works offline via `file://`.

| Mode | Sound character | Implementation |
|---|---|---|
| Focus (25 min) | Three descending tones — a gentle "session complete" signal | 3 sine oscillators in sequence: 660 Hz → 528 Hz → 396 Hz, each 0.4 s with 0.1 s gap, amplitude envelope fade-out |
| Short Break (5 min) | Single soft chime — a light "break's over" ping | 1 sine oscillator at 528 Hz, 0.8 s, slow attack (0.05 s) + exponential decay |
| Long Break (15 min) | Two rising tones — a calm "ready again" cue | 2 sine oscillators: 396 Hz → 528 Hz, each 0.5 s with 0.15 s gap, gentle fade |

All sounds are generated by `playTimerAlert(mode)` in `timer.js`:

```js
function playTimerAlert(mode) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();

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

      osc.type      = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.0, startTime);
      gain.gain.linearRampToValueAtTime(0.4, startTime + 0.05);   // soft attack
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);  // fade out

      osc.start(startTime);
      osc.stop(startTime + duration);
      startTime += duration + 0.1;  // 100 ms gap between tones
    }

    // Close context after last tone finishes to free resources
    setTimeout(() => ctx.close(), (startTime - ctx.currentTime + 0.5) * 1000);
  } catch {
    // AudioContext unavailable or blocked — visual notification still fires
  }
}
```

- Visual: a notification banner is always shown for ≥ 3 s regardless of audio success, displaying the mode name (e.g., *"Focus session complete!"*, *"Break time!"*)
- If `AudioContext` is blocked by the browser's autoplay policy, the audio failure is swallowed silently and only the visual notification is shown

**Timer modes constant:**
```js
export const TIMER_MODES = {
  focus:       { label: 'Focus',       seconds: 25 * 60 },
  shortBreak:  { label: 'Short Break', seconds:  5 * 60 },
  longBreak:   { label: 'Long Break',  seconds: 15 * 60 },
};
```

### `tasks.js` — Task List

**Public API:**
```js
export function initTasks(): void
```

**Core operations:**
| Function | Description |
|---|---|
| `addTask(text)` | Validates, trims, caps at 500 chars, appends, persists |
| `editTask(id, newText)` | Validates (1–200 chars trimmed), updates, persists |
| `deleteTask(id)` | Removes by id, persists |
| `toggleComplete(id)` | Flips completion state, persists |
| `setSortOrder(order)` | Sets active sort, re-renders (does NOT persist) |
| `renderTasks()` | Rebuilds list DOM from sorted in-memory array |

**Sort orders:**
```js
const SORT_ORDERS = {
  STATUS:  'status',   // incomplete first, insertion order within group
  AZ:      'az',       // alphabetical A–Z (case-insensitive)
  ZA:      'za',       // alphabetical Z–A
};
```

**Validation rules:**
- Add: trimmed text must be ≥ 1 non-whitespace character; capped at 500 chars
- Edit: trimmed text must be 1–200 characters; reject if empty/whitespace or > 200

### `quicklinks.js` — Quick Links

**Public API:**
```js
export function initQuickLinks(): void
```

**Core operations:**
| Function | Description |
|---|---|
| `addLink(label, url)` | Validates label (non-empty) and URL, appends, persists |
| `deleteLink(id)` | Removes by id, persists |
| `renderLinks()` | Rebuilds links DOM from in-memory array |
| `openLink(url)` | Opens URL in new tab via `window.open(url, '_blank', 'noopener')` |

**URL validation:**
Uses `new URL(url)` constructor — if it throws, the URL is invalid. Accepted protocols: `http:` and `https:` only (blocks `javascript:`, `data:`, etc.).

**Empty state:**
When no links exist, renders: *"No quick links yet. Add one above."*

### `storage.js` — localStorage Wrapper

```js
export function storageGet(key, fallback = null)  // JSON.parse with try/catch
export function storageSet(key, value)             // JSON.stringify with try/catch; returns bool
export function storageAvailable()                 // feature-detect localStorage
```

All reads/writes are wrapped in `try/catch`. On failure, the calling module receives `false` / `null` and displays an in-panel error notification. The app continues operating in-session.

**localStorage keys:**
| Key | Value type | Owner |
|---|---|---|
| `tdl_tasks` | `Task[]` | tasks.js |
| `tdl_quicklinks` | `QuickLink[]` | quicklinks.js |
| `tdl_theme` | `"light" \| "dark"` | theme.js |
| `tdl_username` | `string` | greeting.js |

### `theme.js` — Theme Toggle

```js
export function initTheme(): void
export function toggleTheme(): void
export function getCurrentTheme(): "light" | "dark"
```

Theme is applied by setting `document.documentElement.setAttribute('data-theme', theme)`. All color values are defined as CSS custom properties on `:root` and `[data-theme="dark"]`, ensuring instant (<1 ms DOM write) visual switching.

---

## Data Models

### `Task`

```js
/**
 * @typedef {Object} Task
 * @property {string}  id        - Unique identifier (crypto.randomUUID() or Date.now().toString())
 * @property {string}  text      - Task description, 1–500 chars (trimmed on add, 1–200 on edit)
 * @property {boolean} completed - Whether the task is marked done
 * @property {number}  createdAt - Unix timestamp (ms) of creation, used for insertion-order sort
 */
```

**Example:**
```json
{
  "id": "1720012345678",
  "text": "Review pull request #42",
  "completed": false,
  "createdAt": 1720012345678
}
```

**LocalStorage representation** (`tdl_tasks`): JSON array of `Task` objects, persisted in insertion order.

---

### `QuickLink`

```js
/**
 * @typedef {Object} QuickLink
 * @property {string} id        - Unique identifier
 * @property {string} label     - Button display text (non-empty)
 * @property {string} url       - Fully-qualified URL (http:// or https://)
 * @property {number} createdAt - Unix timestamp (ms), preserves insertion order
 */
```

**Example:**
```json
{
  "id": "1720012399000",
  "label": "GitHub",
  "url": "https://github.com",
  "createdAt": 1720012399000
}
```

**LocalStorage representation** (`tdl_quicklinks`): JSON array of `QuickLink` objects in insertion order.

---

### `TimerState` (in-memory only, never persisted)

```js
/**
 * @typedef {Object} TimerState
 * @property {'focus'|'shortBreak'|'longBreak'} mode     - Active timer mode
 * @property {'idle'|'running'|'paused'}        status   - Current countdown state
 * @property {number}                            seconds  - Remaining seconds
 * @property {number|null}                       intervalId - setInterval handle
 */
```

---

### CSS Custom Properties (Theme tokens)

The palette follows a **zen aesthetic** — warm naturals in light mode (parchment, sage, clay) and deep earthy tones in dark mode (ink, moss, terracotta). High-contrast blue is replaced by a muted sage-green accent that feels calm rather than urgent.

```css
/* Light mode — warm parchment + sage */
:root {
  --color-bg:           #f7f3ee;  /* warm parchment */
  --color-surface:      #ede8e0;  /* soft sand */
  --color-text-primary: #2c2825;  /* deep ink brown */
  --color-text-muted:   #7a6f65;  /* weathered stone */
  --color-accent:       #6b8f71;  /* sage green */
  --color-accent-hover: #537a59;  /* deeper sage */
  --color-border:       #d4cdc4;  /* pale driftwood */
  --color-error:        #a0522d;  /* sienna clay */
  --color-success:      #5c7a5e;  /* moss green */
}

/* Dark mode — deep ink + muted moss */
[data-theme="dark"] {
  --color-bg:           #1c1a17;  /* deep charcoal ink */
  --color-surface:      #26231f;  /* dark walnut */
  --color-text-primary: #e8e0d5;  /* warm cream */
  --color-text-muted:   #8c8077;  /* faded parchment */
  --color-accent:       #7ea882;  /* soft moss */
  --color-accent-hover: #95bc99;  /* lighter moss */
  --color-border:       #3a3530;  /* dark bark */
  --color-error:        #c47a5a;  /* muted terracotta */
  --color-success:      #7a9e7e;  /* pale sage */
}
```

---

### Responsive Layout

The dashboard uses CSS Grid with a single-column layout on narrow viewports, transitioning to a two- or three-column layout on wider screens:

```css
/* 320px–599px: single column */
.dashboard-grid { display: grid; grid-template-columns: 1fr; gap: 1rem; }

/* 600px–1023px: two columns */
@media (min-width: 600px) {
  .dashboard-grid { grid-template-columns: 1fr 1fr; }
}

/* 1024px+: three or four columns */
@media (min-width: 1024px) {
  .dashboard-grid { grid-template-columns: 1fr 1fr 1fr; }
}
```

All panels use `box-sizing: border-box`, percentage-based internal padding, and `overflow-wrap: break-word` to prevent overflow at any viewport width from 320px to 2560px.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*


### Reflection on Property Selection

Before listing properties, I review for redundancy:

- **6.1 (new tasks start incomplete) + 6.2 (toggle → complete)**: These are distinct. 6.1 tests the initial state invariant; 6.2 tests a transition. Keep separate.
- **6.3 (double-toggle round-trip)** subsumes 6.2 and 6.3 in isolation — a double-toggle property implicitly validates both transitions. Keep as the combined round-trip.
- **4.4 + 7.3 + 9.2 + 10.6 + 12.5 (persistence round-trips)**: These all follow the same pattern — "after mutation X, localStorage contains the updated data." Rather than five identical-shape properties, I consolidate into one general persistence round-trip property per data type (tasks, links, theme). That gives three distinct persistence properties.
- **8.2 + 8.3 (completion-status sort)**: These are the same criterion stated twice. Merge into one property.
- **3.1 + 3.2 (start idempotence)** and **3.3 + 3.4 (stop idempotence)**: Start-while-running is a no-op (idempotence); stop-while-not-running is a no-op. These can each be captured as a single "idempotent start" and "idempotent stop" property.
- **4.2 + 5.3 (valid text addition/edit)**: Both validate "trimmed text within length limits is accepted." They are distinct operations (add vs edit) with different length caps (500 vs 200), so keep separate.
- **4.3 + 5.4 (whitespace rejection)**: Both validate whitespace-only strings are rejected. These are the same invariant on different operations — keep as two distinct properties since the operations differ.

After reflection, the non-redundant set of properties is:

1. Date formatting — for any Date, format matches expected pattern
2. Time formatting — for any time value, HH:MM:SS with leading zeros
3. Greeting selection — for any hour and username, correct greeting is produced
4. Timer mode selection resets state — for any mode, selectMode() → idle + correct seconds
5. Timer time formatting — for any seconds in [0,1500], formatTime matches MM:SS
6. Timer tick decrements — for any running state, tick() reduces seconds by 1
7. Timer start transitions — for any idle/paused state, start() → running; idempotent on running
8. Timer stop transitions — for any running state, stop() → paused, seconds unchanged; idempotent on non-running
9. Timer reset restores default — for any state, reset() → idle + mode default seconds
10. Valid task add — for any valid text, addTask() trims, caps, appends
11. Whitespace task rejection — for any whitespace-only text, addTask() rejects
12. Valid task edit — for any 1–200 char (trimmed) text, editTask() updates
13. Long text edit rejection — for any text >200 chars (trimmed), editTask() rejects
14. New tasks start incomplete — for any task creation, completed=false
15. Completion toggle round-trip — for any task, double-toggle restores original state
16. Task deletion isolation — for any list, deleting one task leaves others intact
17. Tasks persistence round-trip — any mutation to task list is reflected in localStorage
18. Completion-status sort order — for any task array, status sort puts incomplete tasks first
19. Sort does not alter persisted order — for any sort selection, localStorage retains insertion order
20. Valid link add — for any non-empty label + valid URL, addLink() succeeds
21. Invalid link rejection — for any empty label or invalid URL, addLink() rejects
22. Link deletion isolation — same as task deletion but for links
23. Quick links persistence round-trip — any link mutation is reflected in localStorage
24. openLink validity — valid URL → window.open called; invalid URL → error, no open
25. Theme toggle round-trip — double-toggle returns to original theme
26. Theme persistence round-trip — theme change is reflected in localStorage

After further reflection, properties 7 and 8 (start/stop idempotence) can be combined with the basic transition properties since idempotence on an already-in-target-state transition is just a special case. Similarly, properties 17, 23, and 26 are all "mutation persists to localStorage" — kept separate because they cover different data types and different localStorage keys.

The final consolidated property list (26 → 18 after merging near-duplicates) is listed below.

---

### Property 1: Date Formatting Correctness

*For any* `Date` object passed to the date formatting function, the output string shall match the pattern `"DayName, D Month YYYY"` (e.g., "Thursday, 3 July 2026"), with the correct day name, day number, month name, and four-digit year.

**Validates: Requirements 1.1**

---

### Property 2: Time Formatting with Leading Zeros

*For any* combination of hour (0–23), minute (0–59), and second (0–59), the time formatting function shall return a string matching `HH:MM:SS` where each component is zero-padded to two digits.

**Validates: Requirements 1.2**

---

### Property 3: Greeting Selection Correctness

*For any* hour value in [0, 23] and any username (present as a non-empty string, or absent/null), the greeting function shall return the correct greeting string:
- "Good Morning" for hours 5–11
- "Good Afternoon" for hours 12–17
- "Good Evening" for hours 18–21
- "Good Night" for hours 22–23 and 0–4

When a username is present, it is appended after a comma. When absent, no name is appended.

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 4: Timer Mode Selection Resets to Idle

*For any* timer state (idle, running, or paused) and any valid mode name (`focus`, `shortBreak`, `longBreak`), calling `selectMode(mode)` shall produce a timer state with `status = 'idle'` and `seconds` equal to that mode's default duration in `TIMER_MODES`.

**Validates: Requirements 2.2, 2.6**

---

### Property 5: Timer Time Formatting

*For any* integer number of seconds in [0, 1500] (the maximum 25-minute duration), `formatTime(seconds)` shall return a string matching `MM:SS` where both components are zero-padded to two digits, and the values correctly represent the minutes and remaining seconds.

**Validates: Requirements 2.3**

---

### Property 6: Timer Tick Decrements by One Second

*For any* timer state where `status = 'running'` and `seconds > 0`, applying one tick shall produce a new state with `seconds` decremented by exactly 1 and `status` still `'running'`. When `seconds = 1` and a tick is applied, the resulting state shall have `seconds = 0` and `status = 'idle'`.

**Validates: Requirements 2.4, 3.6**

---

### Property 7: Timer Start and Stop Transitions

*For any* timer state with `status` in `{'idle', 'paused'}`, calling `start()` shall produce `status = 'running'` with `seconds` unchanged. Calling `start()` on an already-running timer shall leave the state unchanged (idempotent).

*For any* timer state with `status = 'running'`, calling `stop()` shall produce `status = 'paused'` with `seconds` unchanged. Calling `stop()` on a non-running timer shall leave the state unchanged (idempotent).

**Validates: Requirements 3.1, 3.2, 3.3, 3.4**

---

### Property 8: Timer Reset Restores Mode Default

*For any* timer state (any status, any remaining seconds) and any active mode, calling `reset()` shall produce `status = 'idle'` and `seconds` equal to the active mode's default duration in `TIMER_MODES`.

**Validates: Requirements 3.5**

---

### Property 9: Valid Task Addition Trims and Caps

*For any* string containing at least one non-whitespace character, calling `addTask(text)` shall succeed, store the task with leading/trailing whitespace trimmed, cap the stored text at 500 characters, and the task shall appear in the task list.

**Validates: Requirements 4.1, 4.2**

---

### Property 10: Whitespace-Only Task Rejection

*For any* string composed entirely of whitespace characters (including the empty string), calling `addTask(text)` shall reject the operation and leave the task list length unchanged.

**Validates: Requirements 4.3**

---

### Property 11: Valid Task Edit Trims and Validates Length

*For any* existing task and any string with 1–200 characters after trimming, calling `editTask(id, text)` shall succeed and update the stored task text to the trimmed version. For any string that is empty/whitespace-only after trimming, or that exceeds 200 characters after trimming, `editTask()` shall reject the update and the original task text shall remain unchanged.

**Validates: Requirements 5.3, 5.4, 5.5**

---

### Property 12: New Tasks Start in Incomplete State

*For any* valid task text, a task created by `addTask()` shall have `completed = false` as its initial state.

**Validates: Requirements 6.1**

---

### Property 13: Completion Toggle Round-Trip

*For any* task in any completion state, toggling the task's completion state twice (via two calls to `toggleComplete(id)`) shall return the task to its original completion state.

**Validates: Requirements 6.2, 6.3**

---

### Property 14: Task Deletion Isolation

*For any* task list of length n ≥ 1 and any task id present in the list, calling `deleteTask(id)` shall produce a list of length n − 1 where every task that was not deleted is still present with its text and completion state unchanged.

**Validates: Requirements 7.2**

---

### Property 15: Task Mutations Persist to LocalStorage

*For any* sequence of task mutations (add, edit, delete, toggle), after each mutation the complete current task array stored under `tdl_tasks` in localStorage shall exactly match the in-memory task state (same tasks, same text, same completion values, in insertion order).

**Validates: Requirements 4.4, 6.4, 7.3, 9.1, 9.2**

---

### Property 16: Completion-Status Sort Preserves Incomplete-First Invariant

*For any* array of tasks with mixed completion states, applying the completion-status sort order shall produce an array where every incomplete task (`completed = false`) appears before every completed task (`completed = true`), and tasks within the same completion group appear in their original insertion order (stable sort).

**Validates: Requirements 8.2, 8.3**

---

### Property 17: Sort Does Not Alter Persisted Insertion Order

*For any* sort order selection (status, A–Z, or Z–A), the array stored in localStorage under `tdl_tasks` shall remain in insertion order (the order tasks were originally added), regardless of which display sort is active.

**Validates: Requirements 8.4, 8.5**

---

### Property 18: Valid Quick Link Addition

*For any* non-empty label string and any URL string that passes `new URL(url)` parsing with an `http:` or `https:` protocol, calling `addLink(label, url)` shall succeed and the link shall appear in the quick links list.

**Validates: Requirements 10.2**

---

### Property 19: Invalid Quick Link Rejection

*For any* empty label string, or any URL string that either fails `new URL(url)` parsing or uses a non-http/https protocol, calling `addLink(label, url)` shall reject the operation and leave the quick links list length unchanged.

**Validates: Requirements 10.3**

---

### Property 20: Quick Link Deletion Isolation

*For any* quick links list of length n ≥ 1 and any link id present in the list, calling `deleteLink(id)` shall produce a list of length n − 1 where every non-deleted link is still present with its label and URL unchanged.

**Validates: Requirements 10.4, 10.5**

---

### Property 21: Quick Links Mutations Persist to LocalStorage

*For any* sequence of quick link mutations (add, delete), after each mutation the complete current links array stored under `tdl_quicklinks` in localStorage shall exactly match the in-memory links state in insertion order.

**Validates: Requirements 10.6, 11.2**

---

### Property 22: openLink Safety Gate

*For any* URL string that passes validation (http/https, parseable by `new URL()`), `openLink(url)` shall invoke `window.open` with the URL and `'_blank'` target. For any URL string that fails validation, `openLink(url)` shall NOT invoke `window.open`.

**Validates: Requirements 11.1**

---

### Property 23: Theme Toggle Round-Trip

*For any* current theme value (`'light'` or `'dark'`), calling `toggleTheme()` twice shall return the theme to its original value (double-toggle is the identity operation).

**Validates: Requirements 12.2**

---

### Property 24: Theme Mutations Persist to LocalStorage

*For any* theme change (via `toggleTheme()`), the theme string stored under `tdl_theme` in localStorage shall equal the currently active theme after the change.

**Validates: Requirements 12.3, 12.5**

---

## Error Handling

### localStorage Failures

All localStorage operations are wrapped by `storage.js`. On failure:
- `storageGet()` returns the provided fallback value (default `null`)
- `storageSet()` returns `false` and does NOT throw
- The calling panel checks the return value and, if `false`, renders a dismissible error notification inside its panel: *"Could not save data. Changes are active this session only."*
- The app continues operating normally in-session (in-memory state is unaffected)

### URL Validation Failures

`addLink()` and `openLink()` both validate URLs using `new URL()` in a try/catch. An invalid URL triggers an inline error message explaining the problem (e.g., "Please enter a valid URL starting with http:// or https://").

### Audio Alert Failures

`playTimerAlert(mode)` wraps the entire `AudioContext` sequence in a `try/catch`. If the browser blocks audio (autoplay policy, missing API, or permission denial), the failure is swallowed silently — the visual notification banner is always shown regardless. No error is surfaced to the user for audio failures, since audio is an enhancement, not a core function.

### Empty/Whitespace Input

All user text inputs are validated before mutation. Empty or whitespace-only strings show inline field-level error messages (red border + error text below the field). The error clears when the user starts typing again.

### 500/200 Character Limits

Character counts are enforced at save time, not via the `maxlength` HTML attribute alone (which can be bypassed via DevTools). The JS validation functions trim and check `text.length` explicitly.

---

## Testing Strategy

### Assessment: Is PBT Appropriate?

Yes. This feature is a pure-JavaScript, in-browser application with significant business logic in formatting functions, a state machine (timer), input validation, sorting, and localStorage serialization. All of these are pure or near-pure functions with clear input/output contracts, making them ideal for property-based testing.

PBT is **not** appropriate for: the CSS layout/responsiveness checks, the audio alert side effect, the browser compatibility requirements, and the localStorage availability smoke tests.

### Recommended Libraries

- **JavaScript/Browser**: [fast-check](https://fast-check.dev/) — runs in Node.js with jsdom for unit testing JS modules
- **Test runner**: [Vitest](https://vitest.dev/) (or Jest) — integrates with fast-check, ES module support

### Dual Testing Approach

**Unit / Example-Based Tests** cover:
- Timer mode constants have correct second values (Req 2.1)
- Start/stop/reset buttons exist in the DOM (structural checks)
- Alert is called when timer reaches zero (mock AudioContext)
- Empty localStorage on load renders empty list (Req 9.3, 11.3)
- No-theme localStorage defaults to Light (Req 12.4)
- localStorage failure shows error notification (Req 4.5, 9.4, 11.4, 12.6)
- Cancel edit discards changes (Req 5.6)
- Cross-browser smoke tests: no uncaught errors, all panels render (Req 14.1–14.4)

**Property-Based Tests** cover all 24 correctness properties listed above. Each property test:
- Runs a minimum of **100 iterations** with randomized inputs
- Is tagged with a comment: `// Feature: todo-life-dashboard, Property N: <property_text>`
- Uses fast-check arbitraries (e.g., `fc.string()`, `fc.integer({ min: 0, max: 23 })`, `fc.boolean()`)
- Mocks localStorage via `localStorageMock` to keep tests isolated and fast

### Property Test Example Structure

```js
// Feature: todo-life-dashboard, Property 3: Greeting Selection Correctness
import fc from 'fast-check';
import { getGreeting } from '../js/greeting.js';

test('Property 3: greeting selection is correct for all hours and usernames', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 23 }),
      fc.option(fc.string({ minLength: 1 }), { nil: null }),
      (hour, username) => {
        const result = getGreeting(hour, username);
        const expectedPrefix =
          hour >= 5 && hour <= 11 ? 'Good Morning' :
          hour >= 12 && hour <= 17 ? 'Good Afternoon' :
          hour >= 18 && hour <= 21 ? 'Good Evening' :
          'Good Night';
        const expected = username ? `${expectedPrefix}, ${username}` : expectedPrefix;
        return result === expected;
      }
    ),
    { numRuns: 100 }
  );
});
```

### Test File Organization

```
tests/
├── unit/
│   ├── greeting.unit.test.js
│   ├── timer.unit.test.js
│   ├── tasks.unit.test.js
│   ├── quicklinks.unit.test.js
│   └── theme.unit.test.js
├── property/
│   ├── greeting.property.test.js    # Properties 1, 2, 3
│   ├── timer.property.test.js       # Properties 4, 5, 6, 7, 8
│   ├── tasks.property.test.js       # Properties 9–17
│   ├── quicklinks.property.test.js  # Properties 18–22
│   └── theme.property.test.js       # Properties 23, 24
└── smoke/
    └── dashboard.smoke.test.js      # Performance, compatibility checks
```
