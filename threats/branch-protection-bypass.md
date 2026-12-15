---
layout: default
title: Branch Protection Bypass
parent: Threat Analysis
nav_order: 2
permalink: /threats/branch-protection-bypass/
---

# Threat: Branch Protection Bypass

**Version:** 0.1.0  
**Date Added:** 2026-05-06  
**SLSA Threat Category:** A — Submit unauthorized change to source repository  
**Minimum SLSA Level to Mitigate:** Level 2  
**Severity:** Critical  
**Mitigation:** [branch-protection-hardening](../../mitigations/branch-protection-hardening/)

## Risk register

The August 2025 register splits this into two rows.

| Row | Impact | Likelihood | Inherent | Recorded control | Effectiveness |
|-----|--------|------------|----------|------------------|---------------|
| Inconsistent rules across repositories | High (4) | Moderate (3) | 12 | Enforce branch protection on every repository | Not adequate. Owner: SecOps |
| Organisation administrator bypass | Very high (5) | Moderate (3) | 15 | GitHub access via the identity provider, with MFA | Satisfactory |

The second row has no further remediation in the register. The first row's remediation is to measure and enforce the rules on every repository, including the "enforce for administrators" setting.

---

## Summary

Branch protection rules are the primary gate preventing direct, unreviewed pushes to critical branches
(e.g., `main`, `release/*`). Multiple documented bypass vectors exist, ranging from administrator
privilege abuse, to GitHub App token misuse, to organization-level policy gaps. When bypassed, an
attacker can commit directly to release branches, alter build pipelines, or modify workflow files
without triggering review processes.

---

## SLSA Mapping

| SLSA Aspect | Detail |
|-------------|--------|
| Threat | A: Submit unauthorized change to source |
| Requirement violated | Protected branches; human approval of all changes |
| SLSA Level | Level 2 requires branch-level integrity; bypass negates this entirely |
| Spec reference | [SLSA v1.2 Source Requirements §3.1](https://slsa.dev/spec/v1.2/source-requirements) |

---

## Attack Scenarios

### Scenario 1: Administrator Override
**Prerequisites:** Attacker has Organization Owner or Repository Admin role.

```
1. Organization Owner disables branch protection rules temporarily
2. Force-pushes malicious commit to `main`
3. Re-enables branch protection rules
4. Malicious commit is now part of branch history with no PR record
```

> SLSA Source Track Level 2 requires that even admins cannot bypass review requirements
> ("Strong" source track). Most GitHub free-tier setups do NOT enforce this.

---

### Scenario 2: Workflow File Injection via Forked PR
**Prerequisites:** Public repository with Actions enabled; workflow runs on `pull_request_target`.

```
1. Attacker forks the repository
2. Attacker modifies `.github/workflows/ci.yml` to exfiltrate GITHUB_TOKEN or secrets
3. Opens a PR targeting `main` from the fork
4. `pull_request_target` workflow runs with write permissions in the context of the BASE repo
5. Secrets are exfiltrated; attacker obtains a token with write access
6. Attacker uses token to push directly to protected branch or create a release
```

> This is a well-documented GitHub Actions vulnerability class.
> See: [GHSA: pwn-request attacks](https://securitylab.github.com/research/github-actions-preventing-pwn-requests/)

---

### Scenario 3: GitHub App Token Escalation
**Prerequisites:** A GitHub App installed on the repository has `contents: write` permission.

```
1. Attacker compromises the server hosting the GitHub App (e.g., a CI bot)
2. Uses the App's installation token to call the GitHub API directly:
   PUT /repos/{owner}/{repo}/git/refs/heads/main
   with a new SHA pointing to an attacker-controlled commit
3. Branch protection does NOT apply to GitHub App tokens by default on older configurations
```

---

## Detection Indicators

- Commits on a protected branch with no associated pull request
- Force-push events in the audit log on protected branches
- Workflow runs triggered by `pull_request_target` with elevated permissions touching secrets
- GitHub App activity log showing `refs/heads/main` update without PR association
- Discrepancy between `git log --first-parent` and expected merge commit list

---

## Mitigation

See [branch-protection-hardening](../../mitigations/branch-protection-hardening/).

**Quick summary:**
- Enable "Restrict who can dismiss pull request reviews"
- Require "Include administrators" in branch protection — prevents Scenario 1
- Never use `pull_request_target` with code from untrusted forks — prevents Scenario 2
- Audit GitHub App permissions; scope to minimum required — prevents Scenario 3
- Enable branch protection for GitHub Apps explicitly (GitHub Enterprise feature)

---

## References

1. GitHub Security Lab — [Preventing pwn requests](https://securitylab.github.com/research/github-actions-preventing-pwn-requests/)
2. SLSA v1.2 — [Source Requirements](https://slsa.dev/spec/v1.2/source-requirements)
3. OpenSSF — [SCM Best Practices: Branch Protection](https://best.openssf.org/SCM-BestPractices/github/repository/branch_protection_rules.html)
4. CISA — [Top Routinely Exploited Vulnerabilities](https://www.cisa.gov/news-events/cybersecurity-advisories/aa22-117a)
5. GitHub Docs — [About protected branches: Include administrators](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches#include-administrators)
