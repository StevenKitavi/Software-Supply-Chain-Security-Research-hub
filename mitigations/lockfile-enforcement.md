---
layout: default
title: Lockfile Enforcement
parent: Mitigations
nav_order: 3
permalink: /mitigations/lockfile-enforcement/
---

# Mitigation: Lockfile Enforcement

**Version:** 0.1.0  
**Date Added:** 2026-05-06  
**Mitigates:** Dependency drift, lockfile tampering, unauthorized dependency changes  
**SLSA Level Supported:** 2

---

## Overview

Lockfiles (`package-lock.json`, `poetry.lock`, `Cargo.lock`, `go.sum`) record the exact resolved
dependency graph including integrity hashes. Enforcing lockfiles in CI — rejecting builds where the
lockfile is absent, outdated, or diverges from the manifest — prevents silent dependency substitution
and drift from the approved dependency set.

---

## CI Enforcement by Ecosystem

### npm

```yaml
# .github/workflows/ci.yml
- name: Install (lockfile enforced)
  run: npm ci
  # npm ci fails if package-lock.json is missing or out of sync with package.json
  # It NEVER updates the lockfile
```

Fail the pipeline if someone committed a modified lockfile without corresponding manifest changes:
```yaml
- name: Check for unexpected lockfile changes
  run: |
    npm install --package-lock-only
    git diff --exit-code package-lock.json || \
      (echo "ERROR: package-lock.json is out of sync with package.json" && exit 1)
```

### Python (Poetry)

```yaml
- name: Install (lockfile enforced)
  run: poetry install --no-root --frozen
  # --frozen: fail if poetry.lock is out of date
```

### Python (pip + pip-compile)

```yaml
- name: Verify requirements are up to date
  run: |
    pip-compile --generate-hashes requirements.in -o requirements.check.txt
    diff requirements.txt requirements.check.txt || \
      (echo "ERROR: requirements.txt is out of sync. Run pip-compile." && exit 1)

- name: Install with hash verification
  run: pip install --require-hashes -r requirements.txt
```

### Rust (Cargo)

```yaml
- name: Build (lockfile enforced)
  run: cargo build --locked
  # --locked: fail if Cargo.lock is out of date
```

### Go

```yaml
- name: Verify go.sum
  run: |
    go mod verify
    go mod tidy
    git diff --exit-code go.sum go.mod || \
      (echo "ERROR: go.sum is out of sync. Run go mod tidy." && exit 1)
```

---

## GitHub Actions: Dependency Review

Block PRs that introduce dependency changes without review:

```yaml
# .github/workflows/dependency-review.yml
name: Dependency Review
on: [pull_request]

jobs:
  dependency-review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683  # v4.2.2
      - uses: actions/dependency-review-action@3b139cfc5fae8b618d3eae3675e383bb1769c019  # v4.5.0
        with:
          fail-on-severity: moderate
          deny-licenses: GPL-2.0, AGPL-3.0
          # Block if any new dependency lacks a lockfile entry
          fail-on-scopes: runtime
```

---

## Git Pre-Commit Hook (Local Enforcement)

Prevent developers from committing lockfile changes without corresponding manifest changes:

```bash
#!/usr/bin/env bash
# .git/hooks/pre-commit (make executable: chmod +x .git/hooks/pre-commit)

LOCKFILES=("package-lock.json" "poetry.lock" "Cargo.lock" "go.sum")
MANIFESTS=("package.json" "pyproject.toml" "Cargo.toml" "go.mod")

for i in "${!LOCKFILES[@]}"; do
  lockfile="${LOCKFILES[$i]}"
  manifest="${MANIFESTS[$i]}"
  
  lock_staged=$(git diff --cached --name-only | grep -c "^$lockfile$" || true)
  manifest_staged=$(git diff --cached --name-only | grep -c "^$manifest$" || true)
  
  if [[ "$lock_staged" -gt 0 && "$manifest_staged" -eq 0 ]]; then
    echo "WARNING: $lockfile changed without $manifest — verify this is intentional"
    echo "To bypass: git commit --no-verify (use only if you understand why)"
    # Uncomment to make this a hard block:
    # exit 1
  fi
done
```

---

## Repository Policy (Checklist)

- [ ] Lockfiles are committed to version control (`package-lock.json`, `poetry.lock`, etc.)
- [ ] `.gitignore` does NOT exclude lockfiles
- [ ] CI uses lock-mode install commands (`npm ci`, `poetry install --frozen`, `cargo build --locked`)
- [ ] CI has a step verifying the lockfile is in sync with the manifest
- [ ] Dependency Review Action is configured on all PRs
- [ ] Dependabot or Renovate is configured to automate lockfile updates with PRs

---

## References

1. npm Docs — [npm ci](https://docs.npmjs.com/cli/v10/commands/npm-ci)
2. Poetry Docs — [poetry install --frozen](https://python-poetry.org/docs/cli/#install)
3. Cargo Docs — [cargo build --locked](https://doc.rust-lang.org/cargo/commands/cargo-build.html)
4. GitHub — [Dependency Review Action](https://github.com/actions/dependency-review-action)
5. OpenSSF — [Dependency Update Tool check](https://securityscorecards.dev/#the-checks)
