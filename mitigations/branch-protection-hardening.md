---
layout: default
title: Branch Protection Hardening
parent: Mitigations
nav_order: 1
permalink: /mitigations/branch-protection-hardening/
---

# Mitigation: Branch Protection Hardening

**Version:** 0.1.0  
**Date Added:** 2026-05-06  
**Mitigates:**  
- [Stale Approval Exploitation](../../threats/stale-approval-exploitation/)  
- [Branch Protection Bypass](../../threats/branch-protection-bypass/)  
- [Multi-Role Manipulation](../../threats/multi-role-manipulation/)  
**SLSA Level Supported:** 2 (Source Track — Strong)

---

## Overview

Branch protection rules are the primary source-level control preventing unauthorized code from
entering release branches. This document covers the full hardening configuration for GitHub,
GitLab, and provides a verification checklist.

---

## GitHub Branch Protection — Recommended Configuration

### Via GitHub UI (Settings → Branches → Branch protection rules)

| Setting | Recommended Value | Reason |
|---------|-------------------|--------|
| Require a pull request before merging | ✅ Enabled | All changes must go through PR |
| Required approvals | **2** minimum | Two-party review (SLSA L2) |
| Dismiss stale pull request approvals when new commits are pushed | ✅ Enabled | Prevents stale approval exploitation |
| Require review from code owners | ✅ Enabled | Routes sensitive file changes to owners |
| Require status checks to pass before merging | ✅ Enabled | Requires CI to pass |
| Require branches to be up to date before merging | ✅ Enabled | Prevents merge of outdated branches |
| Require conversation resolution before merging | ✅ Enabled | All review comments addressed |
| Require signed commits | ✅ Enabled | Commit authenticity |
| Do not allow bypassing the above settings | ✅ Enabled | Prevents admin override — critical for SLSA L2 |
| Restrict who can push to matching branches | ✅ Enabled | Limit to CI service account only |
| Allow force pushes | ❌ Disabled | Prevents history rewriting |
| Allow deletions | ❌ Disabled | Prevents branch deletion |

### Via GitHub API (Infrastructure as Code)

```bash
# Set branch protection via GitHub REST API
# Replace ORG, REPO, BRANCH, TOKEN with actual values
curl -X PUT \
  -H "Authorization: Bearer $GITHUB_TOKEN" \
  -H "Accept: application/vnd.github+json" \
  https://api.github.com/repos/ORG/REPO/branches/BRANCH/protection \
  -d '{
    "required_pull_request_reviews": {
      "required_approving_review_count": 2,
      "dismiss_stale_reviews": true,
      "require_code_owner_reviews": true,
      "dismissal_restrictions": {}
    },
    "required_status_checks": {
      "strict": true,
      "contexts": ["ci/build", "ci/test", "security/dependency-review"]
    },
    "enforce_admins": true,
    "required_linear_history": true,
    "allow_force_pushes": false,
    "allow_deletions": false,
    "required_signatures": true,
    "restrictions": null
  }'
```

---

## Branch Protection as code

The same rules can live in a file and apply to every `release-*` branch. Change the status-check name to the check your workflow actually reports.

```yaml
# Branch protection as code
patterns:
  - release-*

# Tier 1
allowsDeletions: false
allowsForcePushes: false

# Tier 2 + Tier 4 + Tier 5
requiresApprovingReviews: true
requiredApprovingReviewCount: 2          # Tier 4 (covers Tier 2's "at least 1")
requiresCodeOwnerReviews: true           # Tier 4
dismissesStaleReviews: true              # Tier 5
isAdminEnforced: true                    # Tier 5 - administrators cannot bypass

# Tier 2 + Tier 3
requiresStatusChecks: true
requiresStrictStatusChecks: true         # "Require branch to be up to date"
requiredStatusCheckContexts:
  - ci / build                           # change to your actual status check name(s)

# Optional but recommended
requiresLinearHistory: true
requiresCommitSignatures: false          # set to true if you want signed commits
restrictsPushes: false
restrictsReviewDismissals: false
```

---

## CODEOWNERS Configuration

Create `.github/CODEOWNERS` to enforce domain-specific reviewers:

```
# Global default: any two engineers
*                   @org/engineering

# Workflow changes: require security team approval
.github/workflows/  @org/security-team

# Infrastructure / CI configuration
Dockerfile          @org/devops-team
docker-compose*.yml @org/devops-team
.gitlab-ci.yml      @org/devops-team

# Dependency manifests: require security review
package.json        @org/security-team
requirements*.txt   @org/security-team
go.mod              @org/security-team
Cargo.toml          @org/security-team
```

---

## GitLab Branch Protection — Recommended Configuration

```yaml
# .gitlab-ci.yml (enforce merge request policy)
# Set in GitLab UI: Settings → Repository → Protected Branches

# Recommended GitLab protected branch settings:
# - Allowed to merge: Maintainers
# - Allowed to push and merge: No one (force CI path)
# - Require approval before merge: true
# - Prevent approval by merge request author: true (GitLab Premium)
# - Require all threads to be resolved: true
# - Pipelines must succeed: true
```

---

## Verification Checklist

After configuring, verify the following using [OpenSSF Scorecard](https://securityscorecards.dev/):

```bash
# Install scorecard
go install sigs.k8s.io/scorecard/v5/cmd/scorecard@latest

# Run against your repository
scorecard --repo=github.com/ORG/REPO --checks=Branch-Protection,Code-Review,Signed-Releases

# Expected passing checks:
# ✅ Branch-Protection: score 10/10
# ✅ Code-Review: score 10/10
```

### Manual Verification

```bash
# Confirm branch protection is enforced (GitHub CLI)
gh api repos/ORG/REPO/branches/main/protection \
  --jq '{
    enforce_admins: .enforce_admins.enabled,
    dismiss_stale: .required_pull_request_reviews.dismiss_stale_reviews,
    required_approvals: .required_pull_request_reviews.required_approving_review_count,
    require_codeowners: .required_pull_request_reviews.require_code_owner_reviews,
    signed_commits: .required_signatures.enabled
  }'

# Expected output:
# {
#   "enforce_admins": true,
#   "dismiss_stale": true,
#   "required_approvals": 2,
#   "require_codeowners": true,
#   "signed_commits": true
# }
```

---

## Limitations

- **GitHub Free tier:** `enforce_admins` is available, but some granular controls require GitHub Enterprise
- **Self-managed GitHub/GitLab:** Administrators can change protection rules at the platform level — L3 trust requires an external audit log
- **CODEOWNERS:** Does not prevent colluding reviewers — pair with mandatory review analytics

---

## References

1. GitHub Docs — [Protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
2. SLSA v1.2 — [Source Requirements](https://slsa.dev/spec/v1.2/source-requirements)
3. OpenSSF Scorecard — [Branch-Protection check](https://securityscorecards.dev/#the-checks)
4. GitHub Docs — [CODEOWNERS](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners)
