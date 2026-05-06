---
layout: default
title: Dependency Pinning
parent: Experiments
nav_order: 1
permalink: /experiments/dependency-pinning/
---

# Experiment: Automated Dependency Pinning

**Purpose:** Demonstrate and automate dependency pinning across npm and Python projects.  
**Threat addressed:** [Dependency Confusion](../../threats/dependency-confusion.md)  
**Time to complete:** ~20 minutes  
**Environment:** macOS or Linux, Docker optional

---

## Setup

```bash
# Clone/enter this directory
cd experiments/dependency-pinning

# Install required tools
npm install -g npm@latest
pip install pip-tools

# Optional: use Docker to keep environment clean
docker run -it --rm -v $(pwd):/workspace -w /workspace node:20-alpine sh
```

---

## Experiment 1: npm Pinning Demo

### Step 1 — Create a test project with mutable dependencies

```bash
mkdir npm-demo && cd npm-demo
npm init -y

# Add dependencies with range specifiers (insecure)
npm install express@^4.18.0 lodash@^4.17.0

cat package.json | grep dependencies
# Output: "express": "^4.18.0"  ← allows ANY 4.x.y
```

### Step 2 — Observe the problem

```bash
# Simulate what happens if a newer patch is published
# (In a real attack, 4.18.99 would be attacker-controlled)
npm install express@4.18.2 --save-exact
cat package.json | grep express
# Output: "express": "4.18.2"  ← exact pin, no range
```

### Step 3 — Generate and commit the lockfile

```bash
npm install
cat package-lock.json | python3 -m json.tool | grep -A3 '"express"' | head -10
# Output shows: "resolved": "...", "integrity": "sha512-..."
git add package-lock.json package.json
git commit -m "chore: pin all dependencies to exact versions"
```

### Step 4 — Enforce lockfile in CI (simulation)

```bash
# npm ci reads lockfile exactly — fails if out of sync
npm ci
# Expected: installs exact versions from lockfile, does not modify it

# Simulate lockfile tampering
echo "{}" >> package-lock.json
npm ci
# Expected: FAILS with "npm ci can only install packages when your package.json..."
```

**Expected output:** `npm ci` succeeds cleanly when lockfile matches; fails when tampered.

---

## Experiment 2: Python Hash Pinning with pip-compile

### Step 1 — Create test requirements

```bash
mkdir python-demo && cd python-demo

# Create input requirements (unpinned)
cat > requirements.in << 'EOF'
requests
cryptography
EOF
```

### Step 2 — Compile with integrity hashes

```bash
pip-compile --generate-hashes requirements.in -o requirements.txt
cat requirements.txt
```

**Expected output (abbreviated):**
```text
cryptography==41.0.7 \
    --hash=sha256:... \
    --hash=sha256:...
    # via -r requirements.in
requests==2.31.0 \
    --hash=sha256:58cd2187423d6b9e3a0b7... \
    --hash=sha256:942c5a758f98d790eaed1a...
    # via -r requirements.in
```

### Step 3 — Install with hash verification

```bash
pip install --require-hashes -r requirements.txt
# Expected: installs successfully, verifying each hash

# Simulate tampering: modify a hash
sed -i 's/sha256:58cd/sha256:TAMPERED/' requirements.txt
pip install --require-hashes -r requirements.txt
# Expected: FAILS with "THESE PACKAGES DO NOT MATCH THE HASHES"
```

---

## Experiment 3: Pin GitHub Actions to Commit SHA (Automation Script)

```bash
# Run pin-actions.sh against a test workflow file
mkdir -p .github/workflows

cat > .github/workflows/test.yml << 'EOF'
name: Test
on: push
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
EOF

# Run the pinning script (from mitigations/dependency-pinning.md)
cat > pin-actions.sh << 'SCRIPT'
#!/usr/bin/env bash
set -euo pipefail
WORKFLOW_DIR=".github/workflows"
for file in "$WORKFLOW_DIR"/*.yml; do
  echo "Processing: $file"
  grep -oE 'uses: [a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+@[a-zA-Z0-9._-]+' "$file" | while read -r use_line; do
    action=$(echo "$use_line" | sed 's/uses: //' | cut -d@ -f1)
    tag=$(echo "$use_line" | cut -d@ -f2)
    if [[ ${#tag} -eq 40 ]]; then continue; fi
    sha=$(gh api "repos/$action/git/ref/tags/$tag" --jq '.object.sha' 2>/dev/null || echo "")
    if [[ -n "$sha" ]]; then
      echo "  Pinning $action@$tag -> $sha"
      sed -i "s|$action@$tag|$action@$sha  # $tag|g" "$file"
    fi
  done
done
echo "Done."
SCRIPT
chmod +x pin-actions.sh

# Requires: gh CLI authenticated
# gh auth login
# ./pin-actions.sh
```

**Expected output:** Workflow file updated with SHA pins instead of mutable tags.

---

## Cleanup

```bash
# Remove test directories
rm -rf npm-demo python-demo .github
rm -f pin-actions.sh
```

---

## What You Learned

- `npm ci` enforces lockfile integrity; `npm install` does not
- `pip install --require-hashes` verifies integrity of every package
- Pinning GitHub Actions to commit SHAs prevents tag redirection attacks
- All three controls together cover the dependency resolution attack surface

---

## Next Experiment

→ [container-signing/](../container-signing/) — Sign and verify a container image with Cosign
