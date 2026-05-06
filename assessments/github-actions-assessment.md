---
layout: default
title: GitHub Actions Assessment
parent: Assessments
nav_order: 3
permalink: /assessments/github-actions-assessment/
---

# Assessment: GitHub Actions — Supply Chain Security Analysis

**Version:** 0.1.0  
**Date Added:** 2026-05-06  
**Platform:** GitHub Actions (github.com SaaS)  
**SLSA Alignment:** Level 1–2 natively; Level 3 via slsa-github-generator

---

## Overview

GitHub Actions is the world's most widely used CI/CD platform. Its popularity makes it a high-value
target for supply chain attacks. This assessment covers the platform's attack surface, built-in
security controls, SLSA alignment, and recommended hardening configuration.

---

## GitHub Actions Attack Surface

### 1. Workflow Files as Code (`.github/workflows/`)

Workflow files define the entire CI/CD pipeline, including what secrets are accessed, what code
is executed, and what artifacts are produced. They are:
- Subject to the same branch protection rules as source code (when configured)
- Executed with elevated permissions (GITHUB_TOKEN, repository secrets)
- Able to exfiltrate secrets if compromised

**Risk:** An attacker who can modify workflow files controls the build pipeline.

### 2. Third-Party Actions (`uses:`)

GitHub Actions workflows compose functionality by referencing third-party actions:
```yaml
- uses: actions/checkout@v4                    # GitHub official
- uses: some-vendor/upload-artifact@v1         # Third-party
- uses: random-dev/obscure-tool@main           # High risk
```

**Risks:**
- Mutable tags (`@v4`, `@main`) can be redirected to different commits
- Compromised action repository → all consumers affected
- Actions execute with the same permissions as the workflow job

### 3. `pull_request_target` Privilege Escalation

This trigger runs with write permissions in the context of the *base* repository,
even for PRs from forks — creating a vector for secret exfiltration:

```yaml
# DANGEROUS pattern
on: pull_request_target
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          ref: ${{ github.event.pull_request.head.sha }}  # Checking out attacker code
      - run: make build   # Attacker-controlled code runs with base repo permissions
```

### 4. Self-Hosted Runner Persistence

Self-hosted runners can be compromised and used to:
- Inject malicious code into artifacts between compilation and packaging
- Exfiltrate secrets from the runner environment
- Poison the build cache

---

## GitHub Actions SLSA Alignment

### Native SLSA Level 2 (Provenance API)

GitHub provides a native provenance attestation API for artifacts and containers:

```yaml
# .github/workflows/build.yml
name: Build with SLSA Provenance

permissions:
  contents: read
  id-token: write         # Required for attestation
  attestations: write     # Required to write to GitHub's attestation store

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683  # v4.2.2

      - name: Build artifact
        run: |
          make build
          sha256sum dist/output.tar.gz > dist/output.tar.gz.sha256

      - name: Attest build provenance
        uses: actions/attest-build-provenance@1c608d11d69870c2092266b3f9a6f3abbf17002c  # v2.2.3
        with:
          subject-path: dist/output.tar.gz
```

**Verification:**
```bash
gh attestation verify dist/output.tar.gz \
  --owner YOUR_ORG \
  --repo YOUR_REPO
```

### SLSA Level 3 via slsa-github-generator

The [SLSA GitHub Generator](https://github.com/slsa-framework/slsa-github-generator) by the
OpenSSF SLSA team implements Level 3 requirements on GitHub Actions using isolated,
reusable workflows:

```yaml
# .github/workflows/build.yml
name: SLSA Level 3 Build

on:
  push:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    outputs:
      hashes: ${{ steps.hash.outputs.hashes }}
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683  # v4.2.2
      - name: Build
        run: make dist
      - name: Generate hashes
        id: hash
        run: |
          set -euo pipefail
          hashes=$(sha256sum dist/*.tar.gz | base64 -w0)
          echo "hashes=$hashes" >> "$GITHUB_OUTPUT"

  provenance:
    needs: [build]
    permissions:
      actions: read
      id-token: write
      contents: write
    # This reusable workflow runs in an ISOLATED GitHub-managed environment
    # It has its own OIDC token scope; the signing key is NOT accessible to the build job
    uses: slsa-framework/slsa-github-generator/.github/workflows/generator_generic_slsa3.yml@v2.1.0
    with:
      base64-subjects: "${{ needs.build.outputs.hashes }}"
      upload-assets: true   # Upload provenance to GitHub Release
```

**Why this achieves Level 3:**
- The `provenance` job runs in a separate, GitHub-managed isolated environment
- The `build` job's secrets and environment are not accessible to the provenance job
- The provenance job generates its own OIDC token and signs independently

---

## Hardening Checklist

### Permissions

```yaml
# Minimum permissions at workflow level
permissions:
  contents: read         # Default; scope down further per job

jobs:
  build:
    permissions:
      contents: read     # Only read access
      packages: write    # Only if pushing to registry
      id-token: write    # Only if using OIDC signing
```

### Pin all actions to commit SHA

```yaml
# Use commit SHAs, not tags
- uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683  # v4.2.2
```

Use [Dependabot for GitHub Actions](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/keeping-your-actions-up-to-date-with-dependabot):

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
    groups:
      github-actions:
        patterns: ["*"]
```

### Restrict GITHUB_TOKEN Permissions

```yaml
# .github/workflows/ci.yml — global default
permissions: read-all   # Deny all by default; grant per job
```

Or in repository settings: **Settings → Actions → General → Workflow permissions → Read repository contents and packages permissions**

### Prevent pull_request_target Exploits

```yaml
# SAFE pattern: never check out untrusted code in pull_request_target
on: pull_request_target
jobs:
  safe-job:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683  # v4.2.2
        # No 'ref:' override — checks out base branch (trusted code only)
      - name: Comment PR stats (no code execution from PR)
        run: echo "PR number ${{ github.event.pull_request.number }}"
```

### Secret Management

```yaml
# Reference secrets via environment, not inline
- name: Deploy
  env:
    DEPLOY_KEY: ${{ secrets.DEPLOY_KEY }}
  run: ./deploy.sh
  # NEVER: run: ./deploy.sh ${{ secrets.DEPLOY_KEY }}  (leaked in logs)
```

---

## OpenSSF Scorecard Results (Example Baseline)

```
Results for github.com/example/project:

Check                  Score  Reason
Branch-Protection      10/10  Branch protection configured
Code-Review            10/10  PRs require 2 reviewers
Pinned-Dependencies    10/10  All actions pinned to commit SHA
Token-Permissions       9/10  Minimal token permissions
Dangerous-Workflow      0/10  WARNING: pull_request_target with unsafe checkout
SAST                   10/10  CodeQL enabled
Dependency-Update-Tool 10/10  Dependabot configured
Signed-Releases        10/10  Releases signed with cosign
```

---

## References

1. GitHub Security Lab — [Preventing pwn requests](https://securitylab.github.com/research/github-actions-preventing-pwn-requests/)
2. GitHub Docs — [Security hardening for GitHub Actions](https://docs.github.com/en/actions/security-guides/security-hardening-for-github-actions)
3. SLSA GitHub Generator — [slsa-framework/slsa-github-generator](https://github.com/slsa-framework/slsa-github-generator)
4. GitHub — [actions/attest-build-provenance](https://github.com/actions/attest-build-provenance)
5. OpenSSF Scorecard — [All checks](https://securityscorecards.dev/#the-checks)
6. GitHub Docs — [Dependabot for Actions](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/keeping-your-actions-up-to-date-with-dependabot)
