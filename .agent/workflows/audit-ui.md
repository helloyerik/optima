---
description: Run automatic TUI design audit
---

1. Run the TUI compliance check script
// turbo
2. npm run tui:check

3. If the check fails, fix the reported errors by replacing forbidden classes:
   - `shadow-*` -> Remove (use borders)
   - `rounded-*` -> Remove (use square corners)
   - `font-sans` -> Replace with `font-mono`
   - `bg-gradient-*` -> Replace with solid `bg-*` colors

4. If successful, update `wiki/design_audit.md` with a new entry:
   `| YYYY-MM-DD | Automated Check | PASS | Verified by tui:check |`
