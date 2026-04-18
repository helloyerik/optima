# Product Management Strategy: Optima

## Executive Summary
This document establishes the protocol for the Product Manager (PM) Agent to orchestrate development. The PM will act as the central brain, converting high-level roadmap items into granular GitHub Issues, which then serve as "orders" for the specialized Agents (Backend, Frontend, UX/UI).

**Goal**: Move from a monolithic "do everything" workflow to a structured **Issue-Driven Development (IDD)** cycle.

## Roles & Responsibilities

| Role | Agent Persona | Responsibilities |
| :--- | :--- | :--- |
| **Product Manager (PM)** | `planning-prd-agent` | Holds the Roadmap. Creates Issues. Prioritizes Backlog. Reviews PRs against Acceptance Criteria. |
| **Backend Engineer** | `code-agent` | Implements DB schemas, API endpoints, Server Actions. |
| **Frontend Engineer** | `code-agent` | Implements UI components, Client state, TUI compliance. |
| **UX/UI Designer** | `design-agent` | Defines Design Tokens, Ascii Art, Layouts. Audit compliance. |

## The Issue-Driven Workflow

1.  **Issue Creation (PM)**:
    *   PM decomposes `project_roadmap.md` into GitHub Issues.
    *   Each Issue must have:
        *   **Title**: `[Component] Action` (e.g., `[Task Engine] Implement Priority Sorting`)
        *   **Description**: User Story + Acceptance Criteria.
        *   **Labels**: `backend`, `frontend`, `design`, `enhancement`, `bug`.

2.  **Assignment & Implementation (Engineers)**:
    *   Agent picks up an Issue.
    *   Creates a branch `feat/issue-number-short-name`.
    *   Implements code.

3.  **Review (PM/QA)**:
    *   PR is opened.
    *   PM verifies against Acceptance Criteria.
    *   PM closes the Issue.

## Master Plan: From Wiki to Issues

We will migrate the current `wiki/project_roadmap.md` into this structure.

### Priority Queue (Immediate)
1.  **Issue #1**: [Refactor] Unify Documentation into `/docs`.
2.  **Issue #2**: [Feat] Inline Task Editing.
3.  **Issue #3**: [Feat] Smart Today Algorithm.

## Inter-Agent Communication
*   **Via Comments**: Agents update Issue comments with progress or blocking questions.
*   **Via PRDs**: Complex features get a dedicated PRD in `/docs/specs/` linked in the Issue.
