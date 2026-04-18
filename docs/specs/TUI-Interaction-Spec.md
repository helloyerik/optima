# PRD: Terminal Interaction & Sequential UX (Claude Code Style)

## Executive Summary
Transform Optima from a "TUI-themed web app" into a "Living Terminal Experience." Actions should not happen instantly/silently; they should be logged, animated, and felt. This mimics the professional, robust feel of tools like Claude Code.

## User Stories
**As a power user, I want every action to be logged in a sequential feed so that I have a clear context of what just happened.**
- Acceptance Criteria:
  - [ ] Every database operation (write/delete) triggers a step-by-step log entry.
  - [ ] Use ASCII spinners (`⠋`, `⠙`, `⠹`, `⠸`, `⠼`, `⠴`, `⠦`, `⠧`, `⠇`, `⠏`) during async operations.
  - [ ] System messages use a "typing" effect (incremental character rendering).
  - [ ] **Sequential Trail**: The CLI should maintain a history that scrolls like a real terminal.

**As a keyboard-first user, I want to execute commands and navigate lists using arrows and hotkeys.**
- Acceptance Criteria:
  - [ ] **Arrow Navigation**: Use `Up`/`Down` arrows to select items in a list. The selected item has a highlighted background or bracket prefix.
  - [ ] **Focus System**: Pressing `Tab` or `number keys` jumps focus between active panels (Tasks, Logs, Sidebar).
  - [ ] **Action Hotkeys**: `Enter` to toggle, `E` to edit, `D` to delete the *selected* item.
  - [ ] **Command Bar**: A persistent `> _` input for quick capture and command execution.

## Functional Requirements
1. **The Log Buffers**: A dedicated area (or integrated into the panel) that shows the history of the current session's commands and results.
2. **Interactive Elements**:
   - Sequential Tool Execution: "Thinking" -> "Calling API" -> "Success".
   - Typing effect for all system text.
3. **Command Vocabulary**:
   - `add [text]` -> Create task in Inbox.
   - `move [id] [space]` -> Reassign.
   - `list [space]` -> Filter view.

## Technical Specifications
- **Animation Framework**: Use simple `useEffect` intervals or CSS keyframes for character-swapping spinners.
- **Step Messaging**: Implement a `useActionLog` hook to manage the sequence of messages for any given action.
- **Command Parser**: A simple string-matching logic for the global `CommandBar`.

## Implementation Plan
- **Phase 1**: Add "Thinking..." spinner and sequential feedback to existing `createTask` and `toggleTask` actions.
- **Phase 2**: Implement the global `CommandBar` (replaces or enhances Quick Capture).
- **Phase 3**: Add typing animations for system-generated text.
