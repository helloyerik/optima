# Curation Report & Optimization Plan

## Codebase Analysis
- **Framework**: Next.js 15 (App Router) + Supabase + Tailwind.
- **Issues**:
  - ❌ **Missing Core Components**: `src/components` does not exist (contradicts Roadmap).
  - ❌ **Scattered Logic**: Actions are present, but UI is missing.
  - ⚠️ **Structure**: Needs clear separation of "UI" vs "Feature" components.

## Proposed Structure (Optimized)

```text
src/
├── app/                 # Routes only
├── actions/             # Server Actions (Keep as is)
├── components/
│   ├── ui/              # Generic TUI atoms (Panel, Button) - MISSING
│   ├── layout/          # Shell, Sidebar - MISSING
│   └── features/        # Business logic (TaskItem, SpaceList) - MISSING
├── hooks/               # Custom hooks (e.g., useKeyboard)
├── lib/                 # Singletons (Supabase, Utils)
├── types/               # Shared TS interfaces
└── context/             # Global providers (React Context)
```

## Migration Plan (Immediate Actions)
1.  **Scaffold**: Create missing directories (Done).
2.  **Report**: Flag missing files in `task.md`.
3.  **Next Step**: Re-implement `TUI-001` (Panel) and `TUI-002` (Button) as priority.
