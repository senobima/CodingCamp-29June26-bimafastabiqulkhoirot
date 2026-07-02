# Requirements Document

## Introduction

The **To-Do List Life Dashboard** is a single-page web application that helps users organize their day. It combines a contextual greeting, a Pomodoro-style focus timer, a persistent to-do list, and a quick-links panel — all in one clean, minimal interface. The app runs entirely in the browser with no backend, using Local Storage for persistence. It supports both light and dark themes and is compatible with modern desktop browsers as well as standalone or extension usage.

---

## Glossary

- **Dashboard**: The single HTML page that contains all feature panels.
- **Greeting_Panel**: The UI section that displays the current time, date, and a time-based greeting.
- **Focus_Timer**: The Pomodoro-style countdown timer component with three configurable modes.
- **Timer_Mode**: One of three preset durations — Focus (25 min), Short Break (5 min), or Long Break (15 min).
- **Task**: A user-defined text item in the to-do list with a completion state.
- **Task_List**: The UI component that displays, manages, and persists all tasks.
- **Quick_Links**: The panel of user-defined shortcut buttons that open external URLs.
- **Local_Storage**: The browser's built-in client-side key/value persistence API.
- **Theme**: The visual color scheme of the Dashboard — either Light or Dark.

---

## Requirements

### Requirement 1: Contextual Greeting and Date/Time Display

**User Story:** As a user, I want to see the current time, date, and a personalized greeting when I open the dashboard, so that I have immediate context about my day.

#### Acceptance Criteria

1. THE Greeting_Panel SHALL display the current date in the fixed format "Day, DD Month YYYY" (e.g., "Thursday, 2 July 2026").
2. WHEN the Dashboard loads, THE Greeting_Panel SHALL display the current time in HH:MM:SS 24-hour format immediately and update the displayed time every second.
3. WHEN the local hour is between 05:00 and 11:59, THE Greeting_Panel SHALL display the greeting "Good Morning, [username]" if a username is saved, or "Good Morning" if no username is saved.
4. WHEN the local hour is between 12:00 and 17:59, THE Greeting_Panel SHALL display the greeting "Good Afternoon, [username]" if a username is saved, or "Good Afternoon" if no username is saved.
5. WHEN the local hour is between 18:00 and 21:59, THE Greeting_Panel SHALL display the greeting "Good Evening, [username]" if a username is saved, or "Good Evening" if no username is saved.
6. IF the local hour is between 22:00 and 23:59 OR the local hour is between 00:00 and 04:59, THEN THE Greeting_Panel SHALL display the greeting "Good Night, [username]" if a username is saved, or "Good Night" if no username is saved.

---

### Requirement 2: Focus Timer — Modes and Display

**User Story:** As a user, I want a focus timer with three preset modes, so that I can manage work and break intervals without manual configuration.

#### Acceptance Criteria

1. THE Focus_Timer SHALL provide three selectable Timer_Modes: "Focus" (25:00), "Short Break" (05:00), and "Long Break" (15:00), with "Focus" as the default mode on initial page load.
2. WHEN a Timer_Mode is selected, THE Focus_Timer SHALL reset the countdown to that mode's default duration without starting automatically.
3. THE Focus_Timer SHALL display the remaining time in MM:SS format.
4. WHILE the Focus_Timer is running, THE Focus_Timer SHALL decrement the displayed time by one second each second and halt when the displayed time reaches 00:00.
5. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL emit an audible alert lasting between 1 and 3 seconds.
6. WHEN a Timer_Mode is selected while the timer is running, THE Focus_Timer SHALL stop the countdown, reset the displayed time to the new mode's default duration, and NOT start the countdown automatically.

---

### Requirement 3: Focus Timer — Controls

**User Story:** As a user, I want Start, Stop, and Reset controls on the timer, so that I can fully control my focus sessions.

#### Acceptance Criteria

1. WHEN the Start button is activated while the timer is idle or paused, THE Focus_Timer SHALL begin counting down from the currently displayed time.
2. WHEN the Start button is activated while the timer is already running, THE Focus_Timer SHALL ignore the action.
3. WHEN the Stop button is activated while the timer is running, THE Focus_Timer SHALL pause the countdown without resetting the remaining time.
4. WHEN the Stop button is activated while the timer is not running, THE Focus_Timer SHALL ignore the action.
5. WHEN the Reset button is activated, THE Focus_Timer SHALL stop the countdown and restore the time to the active Timer_Mode's default duration.
6. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL stop automatically and display 00:00.
7. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL emit an audible alert lasting at least 1 second AND display a visible notification lasting at least 3 seconds.

---

### Requirement 4: To-Do List — Task Creation

**User Story:** As a user, I want to add new tasks to my list, so that I can capture things I need to do.

#### Acceptance Criteria

1. THE Task_List SHALL provide an input field for entering new task text, accepting up to 500 characters maximum.
2. WHEN the user submits a task entry containing at least one non-whitespace character, THE Task_List SHALL trim leading and trailing whitespace, cap the text at 500 characters, and add the task to the list.
3. IF the user submits a task entry that is empty or contains only whitespace, THEN THE Task_List SHALL reject the submission, display a visible error indication to the user, and leave the list unchanged.
4. WHEN a task is added, THE Task_List SHALL persist all tasks to Local_Storage.
5. IF Local_Storage write fails during task add, THEN THE Task_List SHALL display an error message and retain the task in the current session without persistence.

---

### Requirement 5: To-Do List — Task Editing

**User Story:** As a user, I want to edit existing tasks, so that I can correct or update task text without deleting and re-adding.

#### Acceptance Criteria

1. THE Task_List SHALL provide an edit action for each task.
2. WHEN the edit action is triggered for a task, THE Task_List SHALL allow the user to modify the task text.
3. WHEN an edited task is saved with text that is between 1 and 200 characters after trimming, THE Task_List SHALL update the task with the trimmed text and persist the change to Local_Storage.
4. IF an edited task is saved with empty or whitespace-only text, THEN THE Task_List SHALL reject the update, retain the original task text, and display a visible error message to the user.
5. IF the edited text exceeds 200 characters after trimming, THEN THE Task_List SHALL reject the update and display an error message to the user.
6. WHEN the user cancels an edit without saving, THE Task_List SHALL discard all changes and retain the original task text.

---

### Requirement 6: To-Do List — Task Completion

**User Story:** As a user, I want to mark tasks as done, so that I can visually track my progress.

#### Acceptance Criteria

1. THE Task_List SHALL provide a completion toggle for each task, with each task starting in the incomplete state by default.
2. WHEN a task's completion toggle is activated, THE Task_List SHALL mark the task as completed, apply a mandatory strikethrough to the task title, and move the toggle to the checked state.
3. WHEN a completed task's toggle is activated again, THE Task_List SHALL mark the task as incomplete, remove the strikethrough from the task title, and return the toggle to the unchecked state.
4. WHEN task completion state changes, THE Task_List SHALL persist the updated state to Local_Storage.
5. WHEN the Dashboard loads, THE Task_List SHALL restore each task's completion state as persisted in Local_Storage.

---

### Requirement 7: To-Do List — Task Deletion

**User Story:** As a user, I want to delete tasks I no longer need, so that my list stays relevant.

#### Acceptance Criteria

1. THE Task_List SHALL provide a delete action for each task.
2. WHEN the delete action is triggered for a task, THE Task_List SHALL remove the task immediately without displaying a confirmation dialog, leaving all remaining tasks unaffected.
3. WHEN a task is deleted, THE Task_List SHALL persist the updated task list to Local_Storage.

---

### Requirement 8: To-Do List — Sorting

**User Story:** As a user, I want to sort my task list, so that I can prioritize or group tasks the way I prefer.

#### Acceptance Criteria

1. THE Task_List SHALL provide a sort control that offers exactly three sort options: by completion status (incomplete first), alphabetical A–Z, and alphabetical Z–A.
2. WHEN the Dashboard loads, THE Task_List SHALL apply the default sort order of by completion status (incomplete first).
3. WHEN the completion status sort is active, THE Task_List SHALL display incomplete tasks before completed tasks, with tasks within the same completion group appearing in the order they were added.
4. WHEN a sort order is selected, THE Task_List SHALL reorder the displayed tasks according to the selected criterion without altering the persisted order in Local_Storage.
5. THE Task_List SHALL NOT persist the selected sort order to Local_Storage, and SHALL reset to the default sort order on every page reload.

---

### Requirement 9: To-Do List — Persistence

**User Story:** As a user, I want my tasks to be saved between sessions, so that I don't lose my list when I close or refresh the browser.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Task_List SHALL read all tasks from Local_Storage and render them.
2. WHEN a task is created, edited, or deleted, THE Task_List SHALL write the complete updated task array — including each task's text and completion state — to Local_Storage.
3. IF Local_Storage contains no task data on load (either the key is absent or the stored array is empty), THEN THE Task_List SHALL render an empty list.
4. IF Local_Storage is unavailable or a read/write operation fails, THEN THE Dashboard SHALL display an error notification and continue operating in-session without persistence.

---

### Requirement 10: Quick Links — Management

**User Story:** As a user, I want to add and remove shortcut buttons for my favorite websites, so that I can open them quickly from the dashboard.

#### Acceptance Criteria

1. THE Quick_Links panel SHALL provide an interface for adding a new link by entering a label and a URL.
2. WHEN a new link is submitted with a non-empty label and a valid URL, THE Quick_Links panel SHALL add a button for that link.
3. IF a new link is submitted with an empty label or an invalid URL, THEN THE Quick_Links panel SHALL reject the submission and display a descriptive error message.
4. THE Quick_Links panel SHALL provide a delete action for each link button.
5. WHEN a link's delete action is triggered, THE Quick_Links panel SHALL remove the button from the panel.
6. WHEN Quick_Links data changes (add or delete), THE Quick_Links panel SHALL persist the updated link list to Local_Storage.

---

### Requirement 11: Quick Links — Navigation and Persistence

**User Story:** As a user, I want my quick links to open websites and survive browser restarts, so that my shortcuts are always available.

#### Acceptance Criteria

1. WHEN a Quick_Links button is clicked and the associated URL is valid, THE Dashboard SHALL open the URL in a new browser tab. IF the URL is malformed when the button is clicked, THE Dashboard SHALL display an error message instead of opening a new tab.
2. WHEN the Dashboard loads, THE Quick_Links panel SHALL read all saved links from Local_Storage and render the corresponding buttons in the order they were added (insertion order).
3. IF Local_Storage contains no Quick_Links data on load, THEN THE Quick_Links panel SHALL render an empty panel with the text "No quick links yet. Add one above."
4. IF Local_Storage is unavailable or a read operation fails on load, THEN THE Quick_Links panel SHALL render empty and display an error notification.

---

### Requirement 12: Theme Toggle — Light and Dark Mode

**User Story:** As a user, I want to switch between light and dark themes, so that I can use the dashboard comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE Dashboard SHALL provide a theme toggle control that remains visible and accessible at all viewport widths from 320px to 2560px.
2. WHEN the theme toggle is activated, THE Dashboard SHALL switch between Light and Dark themes within 100ms by updating the background colors, text colors, border colors, and icon colors of all components.
3. WHEN the Dashboard loads, THE Dashboard SHALL apply the theme last saved in Local_Storage.
4. IF no theme preference is saved in Local_Storage, THEN THE Dashboard SHALL default to the Light theme.
5. WHEN the theme changes, THE Dashboard SHALL persist the selected theme to Local_Storage.
6. IF Local_Storage write fails when saving the theme preference, THE Dashboard SHALL still apply the selected theme for the current session without persisting it.

---

### Requirement 13: Performance and Responsiveness

**User Story:** As a user, I want the dashboard to load and respond instantly, so that it doesn't slow down my workflow.

#### Acceptance Criteria

1. THE Dashboard SHALL fully render all panels within 3 seconds of page load under normal network conditions, without requiring any network requests beyond the initial page load.
2. WHEN the user performs an interaction (click, keyboard input, or selection change), THE Dashboard SHALL update the UI within 100ms.
3. THE Dashboard SHALL display with no overlapping elements, no horizontal scrollbar, and no clipped content on viewport widths from 320px to 2560px.

---

### Requirement 14: Browser Compatibility

**User Story:** As a user, I want the dashboard to work in any modern browser, so that I'm not locked into a specific browser.

#### Acceptance Criteria

1. THE Dashboard SHALL ensure all UI widgets render and are operable, and no uncaught JavaScript errors occur, in the current stable release of Chrome, Firefox, Edge, and Safari.
2. THE Dashboard SHALL use only standard HTML5, CSS3, and ES6+ JavaScript APIs with no external frameworks or libraries.
3. THE Dashboard SHALL be fully functional as a standalone local web page opened via `file://` with no external network requests required.
4. THE Dashboard SHALL produce no browser-specific rendering errors or interaction failures across all four target browsers and SHALL load within 3 seconds in each.
