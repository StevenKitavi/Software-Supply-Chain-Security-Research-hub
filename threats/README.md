---
layout: default
title: Threat Analysis
nav_order: 2
has_children: true
permalink: /threats/
---

# Threats

This directory documents individual software supply chain threat scenarios. Each file follows a
standardized format: threat summary, SLSA mapping, attack scenario, prerequisites, detection, and mitigations.

## Index

| File | Threat | SLSA Category | SLSA Level Required |
|------|--------|--------------|---------------------|
| [stale-approval-exploitation.md](stale-approval-exploitation.md) | Stale Approval Exploitation | Source Integrity | L2+ |
| [branch-protection-bypass.md](branch-protection-bypass.md) | Branch Protection Bypass | Source Integrity | L2+ |
| [dependency-confusion.md](dependency-confusion.md) | Dependency Confusion | Dependency Integrity | L2+ |
| [build-system-tampering.md](build-system-tampering.md) | Build System Tampering | Build Integrity | L3 |
| [multi-role-manipulation.md](multi-role-manipulation.md) | Multi-Role Manipulation | Source Integrity | L2+ |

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
