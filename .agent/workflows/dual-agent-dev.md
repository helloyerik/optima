---
description: Optimize dual-agent workflow (Antigravity + Claude Code)
---

# Dual-Agent Development Workflow (Inverted Strategy)

## Role Division

### **Claude Code (Terminal)** - Complex Engineering
- 🏗️ **Architecture & Features** - Building entire features end-to-end
- 🧩 **Multi-file Refactors** - Large-scale code restructuring
- 🔧 **Backend Logic** - API endpoints, server actions, database migrations
- 🧪 **Testing & Debugging** - Writing tests, fixing complex bugs
- 📦 **Integration** - Connecting frontend/backend/database

### **Antigravity (IDE)** - Quick Polish & Docs
- ✨ **UI Tweaks** - Small component adjustments, styling fixes
- 📝 **Documentation** - Writing/updating specs, wikis, READMEs
- 🔍 **Code Review** - Analyzing code, suggesting improvements
- 📋 **Planning** - Creating task lists, roadmaps
- 🎨 **Design Compliance** - Running TUI checks, fixing style violations

## Recommended Workflow

### Phase 1: Planning (Antigravity)
1. User describes feature in Antigravity
2. Antigravity creates `implementation_plan.md` and `task.md`
3. Antigravity hands off to Claude Code

### Phase 2: Heavy Lifting (Claude Code Terminal)
// turbo
1. **Terminal Session**:
   ```bash
   cd /Users/yerikkuanbaev/Documents/vibecoding/Optima
   
   # Claude handles the complex implementation
   claude "Implement the full Task Editing feature based on docs/implementation_plan.md"
   claude "Add server-side validation and optimistic updates"
   ```

2. Claude Code:
   - Reads the plan from `docs/implementation_plan.md`
   - Implements across multiple files
   - Writes tests
   - Handles git operations

### Phase 3: Polish & Verify (Antigravity)
3. **Back to Antigravity**:
   - Review Claude's changes
   - Fix TUI compliance issues
   - Polish UI details
   - Update documentation
   - Create walkthrough

## When to Use Each Tool

**Use Claude Code When:**
- "Implement the Task Priority feature"
- "Add authentication with Supabase"
- "Refactor the database schema"
- "Debug why tasks aren't updating"

**Use Antigravity When:**
- "Update the Panel border color"
- "Document the new API endpoints"
- "Create a walkthrough of the feature"
- "Fix the TUI compliance warnings"
- "Review the code for best practices"

## Communication Protocol
1. Antigravity creates **artifacts** (`task.md`, `implementation_plan.md`)
2. Claude Code **reads artifacts** from terminal and implements
3. Antigravity **reviews output** and does final polish
4. Both tools stay in sync via shared filesystem

## Example Session

```bash
# In Antigravity IDE:
User: "We need inline task editing"
Antigravity: Creates implementation_plan.md with specs

# In Terminal:
$ cd ~/Documents/vibecoding/Optima
$ claude "Read docs/implementation_plan.md and implement inline task editing"
Claude: [Implements TaskItem.tsx, adds edit mode, updates server actions]

# Back in Antigravity IDE:
User: "Polish the UI"
Antigravity: Adjusts spacing, fixes colors, updates docs
```
