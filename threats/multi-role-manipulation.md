---
layout: default
title: Multi-Role Manipulation
parent: Threat Analysis
nav_order: 5
permalink: /threats/multi-role-manipulation/
---

# Threat: Multi-Role Manipulation

**Version:** 0.1.0  
**Date Added:** 2026-05-06  
**SLSA Threat Category:** A — Submit unauthorized change to source repository; F — Bypass CI/CD policy  
**Minimum SLSA Level to Mitigate:** Level 2 (two-party review requirement)  
**Severity:** High  
**Mitigation:** [branch-protection-hardening](../../mitigations/branch-protection-hardening/)

## Risk register

The August 2025 register scores two variants. Both list identity-provider access plus MFA as the current control, rated satisfactory, and neither lists a further remediation action.

| Actor | Impact | Likelihood | Inherent | Owner |
|-------|--------|------------|----------|-------|
| Repository admin who can self-approve | High (4) | Moderate (3) | 12 | IT |
| Organisation administrator who can bypass branch protection | Very high (5) | Low (2) | 10 | SecOps |

MFA reduces the chance that the account is stolen. It does not by itself stop the person who already holds both roles. The control that addresses the action is still two-party review with administrators included.

---

## Summary

Multi-role manipulation occurs when a single individual (or colluding pair) holds both the reviewer
and the merger roles, effectively neutralizing the two-person review control. A developer who can
approve their own pull requests, or a team where every member can review every other member's code
without organizational separation, can inject malicious changes without independent verification.

This threat is classified as both an insider threat and an organizational control failure.

---

## SLSA Mapping

| SLSA Aspect | Detail |
|-------------|--------|
| Threat | A: Unauthorized change; F: Bypass CI/CD policy |
| Requirement violated | Two-party review; separation of duties |
| SLSA Level | L2 requires that every change be reviewed by a different person than the author |
| Spec reference | [SLSA v1.2 Source Requirements §3.2 — Two-party review](https://slsa.dev/spec/v1.2/source-requirements#two-party-review) |

---

## Attack Scenarios

### Scenario 1: Developer Approves Own PR (Self-Review)

```
1. Developer with admin privileges removes the "Prevent self-review" restriction on their repo
2. Developer opens a PR containing malicious changes hidden in a large diff
3. Developer approves their own PR
4. Developer merges the PR
5. No independent reviewer ever examined the changes
```

**Enabling condition:** GitHub allows self-review if "Require review from code owners" 
or explicit "Prevent self-approval" is not enforced.

---

### Scenario 2: Collusion Between Two Insiders

```
1. Developer A and Developer B agree to rubber-stamp each other's changes
2. A submits PR with backdoor → B approves without review (quid pro quo)
3. B submits PR with malicious build step → A approves without review
4. Both changes are now on main with a compliant-looking approval trail
```

**Enabling condition:** No code ownership enforcement, no code review analytics,
no anomaly detection on review turnaround time.

---

### Scenario 3: CI/CD Pipeline Bypass via Workflow Modification

```
1. Developer holds both Developer and DevOps/CI-owner roles
2. Developer modifies `.github/workflows/release.yml` to skip security scans
3. Self-approves or has colluding reviewer approve the workflow change
4. All subsequent builds skip SAST, dependency review, and signing verification
5. Future malicious changes sail through a now-weakened pipeline
```

---

## Organizational Risk Factors

| Risk Factor | Why It Matters |
|-------------|----------------|
| Small team (< 5 engineers) | Everyone can review everything — true separation of duties is hard |
| Startup / early-stage | Access controls are permissive to "move fast" |
| High-trust insider access | Privileged insiders are a top supply chain risk vector |
| No code ownership file (CODEOWNERS) | No enforced domain expertise for sensitive components |
| No review SLA metrics | Rubber-stamping is undetectable without analytics |

---

## Detection Indicators

- Pull requests approved within seconds of opening (implausible review time)
- Reviewer and author are the same person (if self-review detection is missing)
- Reviewer is always the same person across many PRs (collusion indicator)
- CODEOWNERS file absent or not enforced
- Workflow file changes not routed to a separate security/DevOps reviewer
- Large diffs (> 500 lines) approved in < 5 minutes

---

## Mitigation

See [branch-protection-hardening](../../mitigations/branch-protection-hardening/).

**Quick summary:**
- Enable "Prevent self-approval" in GitHub Enterprise or enforce via CODEOWNERS
- Require minimum 2 reviewers for all protected branches
- Implement a `CODEOWNERS` file that routes `.github/workflows/` changes to a security team
- Use OpenSSF Scorecard to detect and flag review hygiene regressions
- Monitor review turnaround time — flag approvals < 60 seconds as anomalies

---

## References

1. SLSA v1.2 — [Source Requirements: Two-party review](https://slsa.dev/spec/v1.2/source-requirements#two-party-review)
2. CISA — [Insider Threat Mitigation Guide](https://www.cisa.gov/sites/default/files/publications/CISA-Insider-Threat-Mitigation-Guide-Final-508.pdf)
3. OpenSSF Scorecard — [Code Review check](https://securityscorecards.dev/#the-checks)
4. GitHub Docs — [CODEOWNERS](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners)
5. NIST SSDF — [RV.1: Review code changes](https://csrc.nist.gov/projects/ssdf)
