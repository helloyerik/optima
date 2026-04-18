# Issues Backlog: Optima TUI

This file tracks progress on issues extracted from the roadmap.
Status: Currently acting as a local source of truth due to GitHub 403.

## 🚧 Current Phase: Task Management

- [x] **[TSK-013] Implement Inline Task Title Editing** ✅
  - **Description**: Allow users to edit task titles directly in the task list.
  - **Details**: Needs local state for editing mode. Use `updateTaskField` helper.
  - **Implementation**: `TaskItem` component with double-click or [E] key to edit.
  - **Labels**: `Feature`, `UX/UI`, `P0`

- [x] **[TSK-012] Sequential Action Logging System** ✅
  - **Description**: Implement a "Living Terminal" feedback loop for app actions.
  - **Details**: When user adds/deletes/toggles, show a log: `⠋ Thinking...` -> `✔ Done`.
  - **Backend**: ✅ All server actions now return `{ success, data?, log, error? }` format.
  - **Frontend**: ✅ `ActionLog`, `Spinner`, `useActionLogger` hook implemented.
  - **Labels**: `UX`, `Animation`, `P0`

- [x] **[TSK-014] System-wide Typing Animations** ✅
  - **Description**: All system-generated text (logs, alerts) should render with a typing effect.
  - **Implementation**: `useTypingEffect` hook, `TypingText` component, animated `ActionLog`.
  - **Labels**: `UX`, `Animation`, `P1`

- [x] **[TSK-008] Implement Default Smart Sorting Logic** ✅
  - **Description**: `Score = (Priority * 100) - DaysOld`.
  - **Details**: Integrated as the default sorting for all task lists.
  - **Implementation**: `getTasks()` in `src/actions/tasks.ts`.
  - **Labels**: `Logic`, `P0`

- [x] **[TSK-007] Priority UI & Cycle Toggle (P)** ✅
  - **Description**: [!!!] for P0, [!!] for P1, [!] for P2.
  - **Details**: Cycle toggle with `P` key.
  - **Implementation**: `TaskItem` component with priority display and [P] hotkey.
  - **Labels**: `Feature`, `P0`

- [x] **[TSK-009] Quick Capture Global Shortcut (C)** ✅
  - **Description**: `C` hotkey focuses terminal with "add " prefix.
  - **Implementation**: `TaskList` component with [C] key handler.
  - **Labels**: `Feature`, `P1`

- [x] **[TSK-015] Optimistic UI for Task Operations** ✅
  - **Description**: Instant UI feedback for task toggle, create, delete, priority updates.
  - **Implementation**: `useOptimisticTasks` hook using React 19's `useOptimistic`.
  - **Details**: Updates UI immediately, syncs with server in background, reverts on error.
  - **Labels**: `UX`, `Performance`, `P0`

- [x] **[TSK-011] Search Global Fuzzy Search (Cmd+K)** ✅
  - **Description**: TUI-styled fuzzy search modal.
  - **Implementation**: `SearchModal` component with fuzzy matching algorithm, Cmd+K global shortcut.
  - **Backend**: `searchTasks()` server action with fuzzy scoring.
  - **Labels**: `Feature`, `P2`

## 🛠 Project Foundations

- [x] **[BE-001] Generate TypeScript Types from Supabase Schema** ✅
  - **Description**: Replace permissive `any` types with generated types from Supabase.
  - **Details**: Run `npx supabase gen types typescript` or manually create types matching `initial_schema.sql`. Enables full IDE autocomplete and compile-time safety for all database operations.
  - **Implementation**: Full types in `src/types/database.types.ts` with convenience aliases.
  - **Labels**: `Backend`, `DX`, `P0`

- [x] **[TUI-003] Implement ProgressBar Component** ✅
  - **Description**: ASCII-based progress bar.
  - **Implementation**: `ProgressBar` and `AnimatedProgressBar` components in `src/components/ui/ProgressBar.tsx`.
  - **Features**: Configurable width, fill/empty chars, color variants, percentage label.
  - **Labels**: `TUI`, `UI Component`, `P2`

- [x] **[CAL-001] Day View Grid Implementation** ✅
  - **Description**: Vertical time grid for Phase 3.
  - **Labels**: `Calendar`, `Phase 3`

- [x] **[CAL-006] Event Editing Overlay (Full CRUD)** ✅
  - **Description**: Implement a dialog/modal to edit all event fields.
  - **Details**: Title, description, start/end time, priority, and color. Must mirror Google Calendar's speed and depth.
  - **Flow**: Click event block -> Open TUI Dialog -> Update task on Save.
  - **Implementation**: `EventEditModal` component with full CRUD, keyboard shortcuts (Cmd+Enter to save).
  - **Labels**: `Calendar`, `Feature`, `P0`

- [x] **[CAL-007] Mouse-based Duration Resizing & Drag-and-Drop** ✅
  - **Description**: Allow mouse interactions for scheduling.
  - **Details**: Drag events to reschedule, resize by dragging bottom edge.
  - **Tech**: `@dnd-kit/core` with PointerSensor, activation constraint for click vs drag.
  - **Implementation**:
    - `DraggableEvent` with separate resize handle at bottom
    - Move: drag body to reschedule (changes start + end)
    - Resize: drag bottom edge to change duration (changes end only)
    - Minimum 30-minute duration enforced
  - **Labels**: `Calendar`, `UX`, `P1`

- [x] **[CAL-008] Grid UI Polish: Vertical Lines & Dynamic Layout** ✅
  - **Description**: Finalize the visual structure of the multi-day views.
  - **Details**: Add vertical border separators between days. Grid dynamically adapts for 1d/3d/7d views.
  - **Implementation**: Border separators between day columns, proper flex layout.
  - **Labels**: `Calendar`, `UI`, `P1`

- [x] **[TMR-001] Time Tracking Timer** ✅
  - **Description**: Add time tracking functionality to tasks.
  - **Details**: Start/stop timer on tasks, track elapsed time, store time logs in database.
  - **Implementation**:
    - Server actions in `src/actions/timer.ts`: startTimer, stopTimer, getActiveTimer, getTaskTimeLogs, getTaskTotalTime
    - Timer stored in task `metadata.timer_start_at` field
    - Time logs stored in `time_logs` table with duration calculation
    - `ActiveTimer` component shows live ticking timer in header with pulsing indicator
    - `TimerButton` component for quick start/stop on task items
    - Timer toggle integrated into `EventEditModal`
    - Only one timer can be active at a time (automatically stops previous)
  - **Labels**: `Feature`, `Time Tracking`, `P1`

- [x] **[CAL-005] Task Overlap Logic** ✅
  - **Description**: Handle visual display when multiple events occupy the same time slot.
  - **Details**: Overlapping events should display side-by-side instead of stacking on top of each other.
  - **Implementation**:
    - `tasksOverlap()` function to detect time collisions
    - `calculateOverlapPositions()` groups overlapping tasks and assigns columns
    - Greedy algorithm assigns each task to first available column
    - `DraggableEvent` now accepts `width` and `left` props for positioning
    - Width = 100% / totalColumns, Left = column * width
  - **Labels**: `Calendar`, `UX`, `P1`

## 🚀 Phase 4: Habits & Streaks

- [x] **[HAB-002] RRULE Parsing** ✅
  - **Description**: Parse RFC 5545 RRULE strings for habit recurrence.
  - **Implementation**:
    - Installed `rrule` library for standards-compliant parsing
    - Created `src/lib/habits.ts` with utility functions:
      - `parseRRule()` - Parse RRULE string to RRule object
      - `getScheduledDates()` - Get dates within a range
      - `isScheduledForDate()` / `isDueToday()` - Check if habit is due
      - `getNextScheduledDate()` - Get next occurrence
      - `describeRRule()` - Human-readable description
      - `RRULE_PRESETS` - Common recurrence patterns (daily, weekdays, etc.)
  - **Labels**: `Feature`, `Habits`, `P1`

- [x] **[HAB-003] Streak Calculation ("Never Miss Twice")** ✅
  - **Description**: Lenient streak tracking with grace period.
  - **Algorithm**:
    - Active Streak: Increments for every check-in on scheduled day
    - Grace Period: Miss ONE day = streak frozen (preserved)
    - Reset: Miss TWO CONSECUTIVE days = streak resets to zero
    - Recovery: Checking in after single miss continues streak
  - **Implementation**:
    - `calculateStreak()` returns: current, longest, isFrozen, atRisk, daysUntilReset
    - `getHabitsWithStatus()` enriches habits with streak info
    - UI shows warning when streak is at risk
  - **Labels**: `Feature`, `Habits`, `P1`

- [x] **[HAB-004] Habits UI Module** ✅
  - **Description**: Full habits management interface.
  - **Implementation**:
    - `/habits` page with HabitsShell layout
    - `HabitList` - Organized by due today / not due today
    - `HabitItem` - Check-in toggle, priority, streak display
    - `HabitHeatmap` - GitHub-style contribution visualization
    - `HabitCreateModal` - Create habits with schedule presets
    - Progress bar showing daily completion
    - Stats panel (total, today's progress, best streak, at risk)
  - **Labels**: `Feature`, `Habits`, `UI`, `P1`
