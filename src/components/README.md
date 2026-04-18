# Component Structure

Optima uses a Feature-First architecture within `src/components`.

## `ui/` (Atoms)
Generic, reusable TUI elements. No business logic.
- `Panel.tsx`
- `TUIButton.tsx`
- `TUIInput.tsx`

## `layout/` (Molecules/Organisms)
Structural components.
- `AppShell.tsx`
- `Sidebar.tsx`

## `features/` (Organisms)
Domain-specific logic.
- `TaskItem.tsx` (Task rendering + edit logic)
- `SpaceList.tsx` (Sidebar logic)
