# Level 2: Module A — Spaces & Task Management

## 1. Structural Organization

### 1.1. Spaces (Workspaces)

The primary method of categorization. Every task belongs to a Space.

* **Inbox:** A system-generated Space for all tasks where `space_id` is NULL.
* **Custom Spaces:** User-defined categories (e.g., Work, Personal, Side Project).
* **Sidebar Navigation:** Displays all active Spaces with count badges for incomplete tasks. Uses custom CSS Grid with ASCII borders.

### 1.2. Logic: Default Smart Sorting
The primary sorting method for all task lists, ensuring immediate relevance.
* **Scoring Formula (The Weighting):**
`Score = (Priority * 100) - DaysOld`
*Higher scores appear at the top.*

---

## 2. Task Interface & Interaction

### 2.1. Task Representation
* **States:** Active `[ ]`, Completed `[x]`, Archived (Soft Delete).
* **Fields Displayed:** Title, Space Badge `[Space]`, Priority Indicator `[!!!]`, `[!!]`, `[!]`.
* **UI Components:** Custom `Panel`, `Checkbox`, and `TUIInput`. No external UI libraries.

### 2.2. Management Actions
* **Quick Capture:** Global Hotkey `C` focuses the command input with `add ` prompt.
* **Priority Management:** Contextual hotkey `P` cycles priority (0->1->2->0).
* **Sequential UX**: All actions (toggle, delete, create) must show logging:
  `⠋ Thinking...` -> `✔ Task Updated`

---

## 3. Implementation Specifications

### 3.1. Frontend State
* **Simplicity**: Use native React `useState` and `useOptimistic` for local updates. Avoid complex state managers.
* **Auth**: Use the standard `requireUser` helper for all DB operations.

### 3.2. Server Actions
* **Patterns**: Every action must return clear success/error objects to fuel the Sequential Logging system.
* **Optimistic Updates**: Render local changes immediately while processing in the background.

### 3.3. Search & Filtering
* **Action Bar Integration:** `Cmd+K` creates an overlay `Panel` for fuzzy searching.
* **Filtering:** Toggle visibility of completed tasks within a Space.

---

## 4. Automation & Integration

### 4.1. Markdown Integration

* **YAML Frontmatter Parsing:** When pasting or importing from Obsidian/Markdown files, the system automatically extracts metadata:
* `priority: high` -> `priority = 2`
* `space: Work` -> Lookup/Assign `space_id`.


* **Links:** Internal links within `description_md` support standard Markdown syntax.

### 4.2. Gamification Trigger

* Upon every successful `is_completed = true` update, the system triggers a background increment of `+10 XP` to the user's profile. Processing is handled via a database trigger to ensure data integrity.