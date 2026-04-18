# Security Protocol & Incident Response Plan

> **Objective:** Define the standard operating procedure for handling security events in the Optima ecosystem.

## 1. Incident Severity Levels

| Level | Description | Example | Response Time |
|:---|:---|:---|:---|
| **Critical** | Data breach, active exploitation, or unauthorized access to production database. | SQL Injection found, RLS bypass. | **Immediate (1 hr)** |
| **High** | Significant vulnerability reachable by users, but requires specific conditions. | Stored XSS in Task Description. | **< 24 hrs** |
| **Medium** | Configuration issues or bugs that could lead to exposure. | Missing CSP header, weak password policy. | **3 days** |
| **Low** | Best practice improvements. | Outdated dependency (non-critical). | **Next Sprint** |

## 2. Response Workflow

### Phase 1: Identification
*   **Detection:** Automated alerts (Snyk, Supabase Logs) or manual reports.
*   **Triage:** Security Engineer validates the finding and assigns Severity Level.

### Phase 2: Containment
*   **Immediate Action:**
    *   If RLS Bypass: **PAUSE THE PROJECT** (or revoke compromised API keys).
    *   If XSS: Revert recent frontend deployments.
*   **Communication:** Notify stakeholders immediately for Critical/High issues.

### Phase 3: Eradication & Recovery
1.  **Fix:** Implement the patch (hotfix branch).
2.  **Verify:** Run regression tests and specific exploit attempts to confirm the fix.
3.  **Deploy:** Push to production.
4.  **Monitor:** Watch logs for 24h to ensure stability.

## 3. Continuous Security Practices

### 3.1. Code Reviews
*   All PRs affecting `app/api/` or Supabase Migrations **MUST** require a Security Review.
*   Checklist:
    *   [ ] Input Validation (Zod) present?
    *   [ ] RLS policies updated?
    *   [ ] No secrets committed?

### 3.2. Automated Scanning
*   Run `npm audit` before every major release.
*   Run `snyk test` (or equivalent) in CI/CD pipeline.

### 3.3. Secrets Management
*   **Prohibited:** Hardcoding secrets in `*.ts`, `*.tsx`, `*.md`.
*   **Required:** Use `.env.local` for local dev.
*   **Required:** Use GitHub Actions Secrets for CI/CD.
*   **Rotation:** Rotate API keys every 90 days or immediately upon suspected compromise.
