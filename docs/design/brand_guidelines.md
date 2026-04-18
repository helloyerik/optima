# Optima TUI Brand & Design Guidelines

> **Status:** Active
> **Role:** Single Source of Truth for UI/Visuals
> **Philosophy:** High information density, keyboard-driven, pure ASCII/Unicode rendering.

This document consolidates our design standards. All Frontend implementation MUST adhere strictly to these guidelines.

---

## 1. Core Design Philosophy
**Optima** is a strict **TUI (Text User Interface)**. 
- **NO** non-monospace fonts.
- **NO** shadows, gradients, or rounded corners.
- **NO** images or icons (SVG/PNG). Use Unicode/ASCII characters only.
- **NO** mouse-dependency. All interactive elements must be keyboard accessible.
- **FLOW**: Actions must feel sequential and logged, similar to an LLM terminal (e.g., Claude Code). Use spinners, step-by-step progress, and typing effects for system feedback.

---

## 2. Design Tokens (JSON Reference)

The following JSON object defines the rigid constants for our design system.

```json
{
  "theme": {
    "name": "Optima TUI Dark",
    "colors": {
      "bg": {
        "main": "#0d1117",    // Main background
        "panel": "#0d1117",   // Panel background (same as main for flat look)
        "overlay": "#161b22", // Modals/Dropdowns
        "selection": "#21262d"
      },
      "fg": {
        "primary": "#c9d1d9",   // Main text
        "secondary": "#8b949e", // Subtitles, meta-data
        "muted": "#484f58",     // Disabled text, borders
        "accent": "#58a6ff",    // Active links, focus rings
        "success": "#3fb950",
        "warning": "#d29922",
        "error": "#ff7b72"
      }
    },
    "typography": {
      "font": "Google Sans Code, JetBrains Mono, Fira Code, monospace",
      "weights": {
        "regular": 400,
        "bold": 700
      },
      "lineHeight": "120%"
    },
    "spacing": {
      "unit": "1ch", // 1 character width
      "x_pad": "2ch",
      "y_pad": "1ch"
    }
  }
}
```

---

## 3. Component Library (Visual Reference)

### 3.1 Layout & Containers
All containers must use Box-Drawing Characters.

**Standard Panel:**
```text
┌── [ Title ] ───────────────┐
│                            │
│  Content area padding: 1ch │
│                            │
└────────────────────────────┘
```
*   **Border Color:** `fg.muted` (#484f58)
*   **Active/Focused Panel:** Border becomes `fg.accent` (#58a6ff)

### 3.2 Typography & Text
*   **Headers:** Uppercase or Bold.
*   **Links:** `[ Link Text ]` (Hover: Invert colors)
*   **Keybinds:** `[C]` or `Ctrl+C` in `fg.white`

### 3.3 Inputs & Controls

**Button:**
- Default: `[ Action ]`
- Hover:   `[ ACTION ]` (Uppercase) or Color Invert
- Active:  `[•Action•]`

**TextInput:**
- Empty:  `Label: [____________________]`
- Filled: `Label: [Value_______________]`
- Focus:  `Label: [Value█______________]` (Blinking cursor)

**Checkbox / Radio:**
- Checked:   `[x]` / `(*)`
- Unchecked: `[ ]` / `( )`

**ProgressBar:**
- `[██████░░░░] 60%`

### 3.4 Feedback States
- **Success:** `✔ Operation completed` (Green)
- **Error:**   `✘ Invalid input` (Red)
- **Info:**    `ℹ System ready` (Blue)
- **Progress:** `⠋ Thinking...` (Animated spinner using character cycling)
- **Step Logging:**
  ```text
  > add task "Buy milk"
  ⠋ Connecting to Supabase...
  ✔ Task created in [Inbox]
  ```

---

## 4. Iconography (ASCII/Unicode)
Since we do not use SVG icons, use the following mapping for consistency:

| Concept | Character | Hex/Note |
| :--- | :--- | :--- |
| **User/Profile** | `☻` or `[User]` | `263B` |
| **Settings** | `☼` or `[Setup]` | `263C` |
| **Calendar** | `📅` (avoid if emoji not supported) OR `[Cal]` | Text preferred |
| **Edit/Pencil** | `✎` | `270E` |
| **Delete/Trash** | `×` or `[x]` | `00D7` |
| **Search** | `>` or `?` | |
| **Arrow Right** | `→` | |
| **Arrow Left** | `←` | |
| **Arrow Down** | `↓` | |
| **Arrow Up** | `↑` | |
| **Warning** | `⚠` | `26A0` |
| **Close** | `✕` | |

*Note: Prefer standard ASCII/text labels (e.g., `[Edit]`) over ambiguous symbols if space permits.*

---

## 5. Implementation Rules (For Frontend Agent)

1.  **Grid System:** Use CSS Grid to simulate character cells if possible, or strict Flexbox.
2.  **Sizing:** Use `ch` (character) and `em` units for everything. `1rem` = `14px` (Base).
3.  **Borders:** Use 1px solid borders with colors to mimic the "box drawing" look if actual characters aren't used for the container div itself (though characters are preferred for the "TUI" feel). *Clarification: The design requests "Standard Box-Drawing Characters". The Frontend agent should render these characters as text nodes or adjacent elements, OR use a monospaced font with CSS borders that align perfectly. The "Box-Drawing Characters" approach is preferred for authenticity.*
4.  **No Scrollbars:** Hide native scrollbars. Use custom scrolling indicators if needed (e.g. `^` `v` arrows).

---

## 6. Audit Checklist
Before submitting any UI component:
- [ ] Is the font strict monospace?
- [ ] Are all borders/lines using the correct palette color?
- [ ] Are animations using "typing" or "pulsing" effects?
- [ ] Does every action provide sequential feedback (Thinking -> Done)?
- [ ] Does it support keyboard navigation?
