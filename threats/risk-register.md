---
layout: default
title: Risk Register
parent: Threat Analysis
nav_order: 6
permalink: /threats/risk-register/
---

# SLSA risk register

**Source:** *SLSA Risks* workbook by Stephen Nzau, completed 14 August 2025  
**File:** `Proper Supply Chain Security using SLSA.xlsx`  
**Scoring:** Impact and likelihood are 1–5. Inherent score is impact × likelihood. Control effectiveness is the workbook's label for the process that was already in place.

The register has 21 risks. Five already had write-ups in this hub. The rest are documented from the same rows. Scores below are the workbook's inherent ratings, not a new measurement.

| Risk | Inherent | Effectiveness | Owner | Write-up |
|------|----------|---------------|-------|----------|
| Stale approval exploitation | 16 | Not adequate | Software teams | [stale-approval-exploitation](../stale-approval-exploitation/) |
| Artifact integrity | 16 | Not adequate | — | [artifact-integrity](../artifact-integrity/) |
| Branch protection, inconsistent rules | 12 | Not adequate | SecOps | [branch-protection-bypass](../branch-protection-bypass/) |
| Branch protection, org administrator | 15 | Satisfactory | — | [branch-protection-bypass](../branch-protection-bypass/) |
| Multi-role, repository admin | 12 | Satisfactory | IT | [multi-role-manipulation](../multi-role-manipulation/) |
| Multi-role, org administrator | 10 | Satisfactory | SecOps | [multi-role-manipulation](../multi-role-manipulation/) |
| Secret management | 12 | Satisfactory | SecOps | [secret-management](../secret-management/) |
| Third-party actions | 9 | Not adequate | — | [third-party-actions](../third-party-actions/) |
| Build tool compromise | 8 | Not adequate | — | [build-tool-compromise](../build-tool-compromise/) |
| Insider threat | 6 | Satisfactory | — | [insider-threat](../insider-threat/) |
| Vulnerable dependencies | 16 | Strong | — | [vulnerable-dependencies](../vulnerable-dependencies/) |
| Build environment isolation | 6 | Very strong | SecOps | [build-isolation](../build-isolation/) |
| Webhook filter bypass (CodeBreach) | 20 | Not adequate | SecOps | [untrusted-ci-triggers](../untrusted-ci-triggers/) |
| External pull request builds | 20 | Not adequate | SecOps | [untrusted-ci-triggers](../untrusted-ci-triggers/) |
| GitHub user ID matching | 12 | Not adequate | SecOps | [untrusted-ci-triggers](../untrusted-ci-triggers/) |
| Fork workflows and `pull_request_target` | 20 | Not adequate | SecOps | [untrusted-ci-triggers](../untrusted-ci-triggers/) |
| Credentials exposed to the build | 20 | Not adequate | SecOps | [build-credential-exposure](../build-credential-exposure/) |
| Credentials printed to build logs | 12 | Satisfactory | SecOps | [build-credential-exposure](../build-credential-exposure/) |
| Dependency install scripts on a pull request | 20 | Not adequate | SecOps | [dependency-install-scripts](../dependency-install-scripts/) |
| Privileged build identity | 15 | Not adequate | SecOps | [privileged-build-access](../privileged-build-access/) |
| Tampering between build and signature | 15 | Not adequate | SecOps | [artifact-tampering-window](../artifact-tampering-window/) |

Namespace confusion is a separate dependency failure mode and stays on [dependency-confusion](../dependency-confusion/). The workbook's dependency row is the known-vulnerability case.
