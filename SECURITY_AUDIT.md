# Security Audit & Threat Model: Optima TUI

> **Status:** Pre-Implementation / Requirements Phase
> **Date:** 2026-01-07
> **Auditor:** Antigravity (Security Agent)

## 1. Executive Summary
The Optima TUI project is a Next.js/Supabase application with a focus on "hacker" aesthetics and efficiency. The architecture relies heavily on client-side state (Zustand) synced with a backend (Supabase). This audit identifies potential threats based on the planned architecture and provides requirements to mitigate them *before* code is written.

**Critical Priority:**
*   **Database Isolation:** Ensuring Supabase RLS policies are strictly enforced for all tables (`tasks`, `spaces`, `profiles`).
*   **XSS Prevention:** Safe rendering of user-provided Markdown (Task descriptions).
*   **Logic Abuse:** preventing manipulation of Gamification (XP) and Streak logic.

---

## 2. Threat Modeling (STRIDE Analysis)

| Category | Threat | Component | Probability | Impact | Mitigation Requirement |
|:---|:---|:---|:---|:---|:---|
| **Spoofing** | User impersonation via stolen session tokens. | Auth (Supabase) | Low | Critical | Enforce HTTPS. Short-lived tokens. RLS checks `auth.uid()`. |
| **Tampering** | Modifying `xp` or `level` directly via API. | Database / API | High | High | **Server-Side Authority:** XP updates MUST happen via DB Triggers or Edge Functions only. Deny `UPDATE` on `profiles.xp` for public role. |
| **Repudiation** | User denies performing an action (e.g., deleting a task). | Logs | Medium | Low | Ensure critical actions (Deletes) utilize Soft Delete (`is_deleted`) to preserve history. |
| **Info Disclosure**| User A seeing User B's tasks via ID guessing. | Database (RLS) | Medium | Critical | **Strict RLS:** `USING (auth.uid() = user_id)`. Verify RLS is enabled for Realtime channels too. |
| **Denial of Service**| Spamming "Quick Capture" to flood DB. | API | Medium | Medium | **Rate Limiting:** Implement rate limiting on API routes or Edge Functions. |
| **Elevation of Priv.**| Accessing Admin/Dev features. | Frontend | Low | High | Verify RBAC if "Admin" roles are added. Currently, all users are equal peers. |

---

## 3. Vulnerability Analysis & Requirements

### 3.1. Cross-Site Scripting (XSS)
*   **Vector:** Task `description_md` field allows generic Markdown text.
*   **Risk:** Malicious users could inject `<script>` tags or javascript protocol links (e.g., `[click me](javascript:...)`) if standard Markdown parsing is used without sanitization.
*   **Requirement:**
    *   Use a secure Markdown library (e.g., `react-markdown` or `remark`).
    *   **MANDATORY:** sanitize HTML output using `isomorphic-dompurify` (or similar).
    *   **CSP:** Implement a Content Security Policy (CSP) that restricts script sources to self and trusted domains (Supabase).

### 3.2. Broken Access Control (IDOR)
*   **Vector:** API endpoints for Task/Space CRUD operations (`GET /spaces/[id]`).
*   **Risk:** Changing the `id` in a request could allow access to another user's resource.
*   **Requirement:**
    *   Never trust client-side validation alone.
    *   Supabase RLS is the *primary* defense. Every table must have `alter table X enable row level security;` and strict policies.

### 3.3. Insecure Design (Business Logic)
*   **Vector:** "Streak" and "XP" calculations.
*   **Risk:** Client-side calculated logic can be spoofed.
*   **Requirement:**
    *   Logic for XP incrementing must reside in PL/pgSQL Triggers.
    *   Logic for "Smart Today" scoring should ideally be consistent, but sorting happens on read. Ensure the *inputs* (`created_at`, `priority`) are valid.

### 3.4. Supabase Realtime Security
*   **Vector:** subscribing to `db_changes`.
*   **Risk:** Receiving events for other users' data.
*   **Requirement:**
    *   Enable RLS for Realtime: `alter publication supabase_realtime add table tasks;` (Combined with RLS policies).

---

## 4. Implementation Checklist for Developers

- [ ] **Next.js Config:**
    - [ ] Remove `x-powered-by` header.
    - [ ] Configure `Content-Security-Policy` headers in `next.config.js`.
- [ ] **Supabase:**
    - [ ] Enable RLS on ALL tables (`tasks`, `spaces`, `profiles`, `logs`).
    - [ ] Create Policy: `SELECT` for `auth.uid() = user_id`.
    - [ ] Create Policy: `INSERT` for `auth.uid() = user_id`.
    - [ ] Create Policy: `UPDATE` for `auth.uid() = user_id`.
    - [ ] Create Policy: `DELETE` for `auth.uid() = user_id`.
    - [ ] Deny update access to `xp`, `level` columns for `service_role` (except Triggers).
- [ ] **Dependencies:**
    - [ ] Run `npm audit` on initialization.
    - [ ] Use `zod` for all API input validation.
