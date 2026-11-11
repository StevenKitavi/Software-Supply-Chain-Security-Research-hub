---
layout: default
title: Threat Analysis
nav_order: 2
has_children: true
permalink: /threats/
---

# Threats

This directory documents software supply chain threat scenarios. The original five write-ups use a full scenario format. The later pages come from the August 2025 SLSA risk register (Stephen Nzau) and record the workbook score, the control already in place, and the remediation the register names. The full score table is the [risk register](risk-register/).

## Index

| File | Threat | SLSA Category |
|------|--------|----------------|
| [stale-approval-exploitation](stale-approval-exploitation/) | Stale approval exploitation | A — Source |
| [branch-protection-bypass](branch-protection-bypass/) | Branch protection bypass | A — Source |
| [dependency-confusion](dependency-confusion/) | Dependency confusion | E — Dependency |
| [build-system-tampering](build-system-tampering/) | Build system tampering | D — Build platform |
| [multi-role-manipulation](multi-role-manipulation/) | Multi-role manipulation | A / F |
| [risk-register](risk-register/) | Scores for all 21 register rows | — |
| [artifact-integrity](artifact-integrity/) | Missing signing and verification | G / H |
| [secret-management](secret-management/) | Secrets available to a compromised build | D |
| [third-party-actions](third-party-actions/) | Unpinned or compromised Actions | D / E |
| [build-tool-compromise](build-tool-compromise/) | Unverified compiler, SDK, or base image | D |
| [insider-threat](insider-threat/) | Trusted developer acting with intent | A |
| [vulnerable-dependencies](vulnerable-dependencies/) | Known-vulnerable dependencies | E |
| [build-isolation](build-isolation/) | Shared or persistent build agents | D |
| [untrusted-ci-triggers](untrusted-ci-triggers/) | Fork builds, `pull_request_target`, CodeBreach filters | F |
| [build-credential-exposure](build-credential-exposure/) | Tokens in the job and in the log | D |
| [dependency-install-scripts](dependency-install-scripts/) | Install scripts that run before the scan | E |
| [privileged-build-access](privileged-build-access/) | Over-scoped build identity | F |
| [artifact-tampering-window](artifact-tampering-window/) | Change between build and signature | D |

## SLSA Threat Categories (v1.2)

Per the [SLSA Threat Model](https://slsa.dev/spec/v1.2/threats), threats are organized as:

- **A** — Submit unauthorized change to source repo
- **B** — Compromise source control platform
- **C** — Build with unofficial build instructions
- **D** — Use a compromised build platform
- **E** — Use compromised dependencies
- **F** — Bypass CI/CD policy
- **G** — Compromise the package registry
- **H** — Use a compromised package
