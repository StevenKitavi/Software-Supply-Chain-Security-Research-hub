---
layout: default
title: Experiments
nav_order: 6
has_children: true
permalink: /experiments/
---

# Experiments

Reproducible scripts, CI/CD workflows, and isolated test environments for supply chain security research.

## Index

| Directory | Description | Status |
|-----------|-------------|--------|
| [dependency-pinning/](dependency-pinning/) | Automated dependency pinning scripts (npm, pip, GitHub Actions) | ✅ Available |
| [container-signing/](container-signing/) | Cosign keyless signing and verification workflow | ✅ Available |
| [gitlab-ci-slsa/](gitlab-ci-slsa/) | GitLab CI pipeline achieving SLSA Level 2 with artifact attestation | ✅ Available |

## Ground Rules for All Experiments

1. **Isolated environment only** — Use your own GitHub/GitLab accounts and repositories
2. **No credentials in code** — Use environment variables or CI secrets
3. **Include cleanup** — Every experiment documents how to tear down the test environment
4. **Expected outputs** — Each README shows what success looks like

## Running Order (Recommended)

If you are new to this research, run experiments in this order:

1. `dependency-pinning/` — Understand how dependency pinning works in practice
2. `container-signing/` — Sign and verify a container image with Cosign
3. `gitlab-ci-slsa/` — Generate SLSA provenance in a real GitLab pipeline
