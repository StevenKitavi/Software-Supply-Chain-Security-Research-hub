---
layout: default
title: Dependency Pinning
parent: Mitigations
nav_order: 2
permalink: /mitigations/dependency-pinning/
---

# Mitigation: Dependency Pinning

**Version:** 0.1.0  
**Date Added:** 2026-05-06  
**Mitigates:** [Dependency Confusion](../../threats/dependency-confusion/), typosquatting, transitive dependency attacks  
**SLSA Level Supported:** 2 (Dependency integrity)

---

## Overview

Dependency pinning ensures that build tooling resolves the exact dependency version (and optionally
integrity hash) that was explicitly approved by the development team — not the latest published
version. When combined with private registry scoping and lockfile enforcement, pinning eliminates
the most common dependency substitution attack vectors.

---

## npm / Node.js

### 1. Use exact versions in `package.json`

```json
{
  "dependencies": {
    "express": "4.18.2",
    "lodash": "4.17.21"
  }
}
```

Avoid `^` (caret) and `~` (tilde) prefixes in production manifests — they allow minor/patch version drift.

### 2. Commit `package-lock.json`

```bash
# Generate lockfile
npm install

# Always commit the lockfile
git add package-lock.json
git commit -m "chore: pin dependencies"
```

### 3. Use `npm ci` in CI (not `npm install`)

```yaml
# .github/workflows/build.yml
- name: Install dependencies (CI mode)
  run: npm ci   # Reads package-lock.json exactly; fails if lockfile is out of sync
```

### 4. Scope private packages to internal registry

```ini
# .npmrc — committed to repository
@acme:registry=https://npm.pkg.github.com/
//npm.pkg.github.com/:_authToken=${NPM_TOKEN}

# All @acme/* packages resolve ONLY from GitHub Packages, never npmjs.com
```

### 5. Enable subresource integrity checking

```bash
# npm supports integrity hashes in lockfile (enabled by default in npm v7+)
# Verify:
npm audit signatures
```

---

## Python / pip

### 1. Pin all dependencies in `requirements.txt`

```text
# requirements.txt
requests==2.31.0
cryptography==41.0.3
boto3==1.28.15
```

Generate from your active environment:
```bash
pip freeze > requirements.txt
```

### 2. Use `pip-compile` for dependency resolution with hash pinning

```bash
# Install pip-tools
pip install pip-tools

# Compile with hashes
pip-compile --generate-hashes requirements.in -o requirements.txt
```

Output:
```text
requests==2.31.0 \
    --hash=sha256:58cd2187423d6b9e3a0b7... \
    --hash=sha256:942c5a758f98d790eaed1a...
```

### 3. Install with hash verification in CI

```bash
pip install --require-hashes -r requirements.txt
```

### 4. Restrict index URL (prevent public fallback)

```ini
# pip.conf or CI environment variable
[install]
index-url = https://pypi.company.internal/simple/
no-index = false
extra-index-url =   # leave empty to prevent fallback
```

Or via environment:
```bash
PIP_INDEX_URL=https://pypi.company.internal/simple/ pip install -r requirements.txt
```

---

## Go Modules

```bash
# Go modules pin by default using go.sum
# Verify go.sum is committed and complete
go mod verify

# In CI: use GONOSUMCHECK="" and GONOSUMDB="" to enforce sum DB
GONOSUMCHECK="" go build ./...
```

---

## GitHub Actions — Pin Actions to Commit SHA

Avoid using mutable tags like `@v3` — pin to the exact commit SHA:

```yaml
# INSECURE — mutable tag
- uses: actions/checkout@v4

# SECURE — pinned to exact commit SHA
- uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683  # v4.2.2
```

Use [Dependabot](https://docs.github.com/en/code-security/dependabot) or
[Renovate](https://docs.renovatebot.com/) to keep pinned SHAs up to date automatically.

### Bulk Pin GitHub Actions (automation script)

```bash
#!/usr/bin/env bash
# pin-actions.sh — pins all @vN tags in workflow files to their commit SHA
# Requires: gh CLI, jq

set -euo pipefail

WORKFLOW_DIR=".github/workflows"

for file in "$WORKFLOW_DIR"/*.yml; do
  echo "Processing: $file"
  # Extract all 'uses: owner/action@tag' lines
  grep -oE 'uses: [a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+@[a-zA-Z0-9._-]+' "$file" | while read -r use_line; do
    action=$(echo "$use_line" | sed 's/uses: //' | cut -d@ -f1)
    tag=$(echo "$use_line" | cut -d@ -f2)
    # Skip if already a SHA
    if [[ ${#tag} -eq 40 ]]; then
      continue
    fi
    sha=$(gh api "repos/$action/git/ref/tags/$tag" --jq '.object.sha' 2>/dev/null || \
          gh api "repos/$action/git/ref/heads/$tag" --jq '.object.sha' 2>/dev/null || echo "")
    if [[ -n "$sha" ]]; then
      echo "  Pinning $action@$tag -> $sha"
      sed -i '' "s|$action@$tag|$action@$sha  # $tag|g" "$file"
    fi
  done
done
echo "Done."
```

---

## Verification

```bash
# npm: verify all packages match their lockfile hashes
npm audit signatures

# Python: verify hashes match at install time
pip install --require-hashes -r requirements.txt

# Go: verify module checksums
go mod verify

# OpenSSF Scorecard — Pinned-Dependencies check
scorecard --repo=github.com/ORG/REPO --checks=Pinned-Dependencies
```

---

## Limitations

- Pinning does not protect against a compromised version that was already pinned before the compromise was discovered — pair with continuous vulnerability scanning (Dependabot, Snyk, OSV-Scanner)
- Hash pinning for compiled dependencies (native extensions) may vary by platform — test across target architectures
- Private registry proxying requires infrastructure investment

---

## References

1. OpenSSF — [Pinned Dependencies check](https://securityscorecards.dev/#the-checks)
2. SLSA v1.2 — [Threats: E](https://slsa.dev/spec/v1.2/threats#e-use-compromised-dependency)
3. npm Docs — [npm ci](https://docs.npmjs.com/cli/v10/commands/npm-ci)
4. Python Packaging — [pip hash checking mode](https://pip.pypa.io/en/stable/topics/secure-installs/#hash-checking-mode)
5. GitHub — [Security hardening for GitHub Actions](https://docs.github.com/en/actions/security-guides/security-hardening-for-github-actions)
