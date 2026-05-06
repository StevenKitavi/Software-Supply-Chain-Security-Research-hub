---
layout: default
title: Mitigations
nav_order: 3
has_children: true
permalink: /mitigations/
---

# Mitigations

This directory contains practical, reproducible mitigation strategies for supply chain threats.
Each document includes implementation steps, code examples, and verification procedures.

## Index

| File | Mitigates | Primary Threats |
|------|-----------|-----------------|
| [branch-protection-hardening.md](branch-protection-hardening.md) | Unauthorized code changes | Stale Approval Exploitation, Branch Protection Bypass, Multi-Role Manipulation |
| [dependency-pinning.md](dependency-pinning.md) | Dependency integrity failures | Dependency Confusion, typosquatting |
| [lockfile-enforcement.md](lockfile-enforcement.md) | Lockfile tampering / drift | Dependency Confusion, cache poisoning |
| [container-signing.md](container-signing.md) | Container image tampering | Build System Tampering, registry attacks |

## Defense-in-Depth Approach

No single mitigation is sufficient. Apply controls at multiple layers:

```
Source layer:    Branch protection + code review + CODEOWNERS
Dependency layer: Pinning + lockfile + private registry scoping
Build layer:     Ephemeral runners + no secrets in build steps
Artifact layer:  Signing + SLSA provenance + SBOM generation
Distribution:    Registry admission control + cosign verify
Consumer layer:  Verify provenance before use
```
