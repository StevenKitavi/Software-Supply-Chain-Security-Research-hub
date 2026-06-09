---
layout: default
title: Container Signing
parent: Experiments
nav_order: 2
permalink: /experiments/container-signing/
---

# Experiment: Container Signing with Cosign (Keyless) - Prefered to eliminate Key management overhead 

**Purpose:** Sign a container image using Sigstore's keyless signing and verify the signature.  
**Threat addressed:** [Build System Tampering](../../threats/build-system-tampering/) — detect post-build image modification  
**Time to complete:** ~30 minutes  
**Environment:** macOS or Linux, Docker required, GitHub account for OIDC

---

## Prerequisites

```bash
# Install Cosign
brew install cosign       # macOS
# OR
curl -O -L "https://github.com/sigstore/cosign/releases/latest/download/cosign-linux-amd64"
mv cosign-linux-amd64 /usr/local/bin/cosign
chmod +x /usr/local/bin/cosign

# Verify installation
cosign version

# Install Docker (if not already installed)
docker --version
```

---

## Experiment 1: Build, Sign, and Verify a Test Image (Keyless)

### Step 1 — Create a minimal test image

```bash
mkdir cosign-demo && cd cosign-demo

cat > Dockerfile << 'EOF'
FROM alpine:3.19@sha256:c5b1261d6d3e43071626931fc004f70149baeba2c8ec672bd4f27761f8e1ad6b
RUN echo "supply-chain-security-research" > /app/README.txt
CMD ["cat", "/app/README.txt"]
EOF
```

### Step 2 — Build and push to a registry

```bash
# You need a registry you control. Options:
# - GitHub Container Registry (ghcr.io) — recommended, free
# - Docker Hub

# For GitHub Container Registry:
# gh auth token | docker login ghcr.io -u YOUR_GITHUB_USERNAME --password-stdin

REGISTRY="ghcr.io/YOUR_GITHUB_USERNAME"
IMAGE_NAME="$REGISTRY/cosign-demo"
TAG="test-$(date +%Y%m%d)"

docker build -t "$IMAGE_NAME:$TAG" .
docker push "$IMAGE_NAME:$TAG"

# Capture the immutable digest
DIGEST=$(docker inspect --format='{{index .RepoDigests 0}}' "$IMAGE_NAME:$TAG" | cut -d@ -f2)
echo "Image digest: $DIGEST"
```

### Step 3 — Sign with Cosign (keyless via browser OIDC)

```bash
# Interactive OIDC flow — opens browser for GitHub/Google/Microsoft login
cosign sign --yes "$IMAGE_NAME@$DIGEST"
```

**What happens:**
1. Cosign requests a short-lived certificate from Sigstore's Fulcio CA, bound to your identity
2. Cosign signs the image digest with the ephemeral key
3. The signature is pushed to the OCI registry alongside the image
4. The certificate + signature are recorded in the Rekor transparency log

**Expected output:**
```
Generating ephemeral keys...
Retrieving signed certificate...
Successfully verified SCT...
tlog entry created with index: 12345678
Pushing signature to: ghcr.io/YOUR_GITHUB_USERNAME/cosign-demo
```

### Step 4 — Verify the signature

```bash
# Verify using the OIDC identity
cosign verify \
  --certificate-identity="YOUR_EMAIL@example.com" \
  --certificate-oidc-issuer="https://accounts.google.com" \
  "$IMAGE_NAME@$DIGEST" | jq .
```

Or if you signed with GitHub OIDC (in Actions):
```bash
cosign verify \
  --certificate-identity-regexp="https://github.com/YOUR_ORG/YOUR_REPO/.*" \
  --certificate-oidc-issuer="https://token.actions.githubusercontent.com" \
  "$IMAGE_NAME@$DIGEST"
```

**Expected output:**
```
Verification for ghcr.io/YOUR_USERNAME/cosign-demo@sha256:... --
The following checks were performed on each of these signatures:
  - The cosign claims were validated
  - Existence of the claims in the transparency log was verified offline
  - The code-signing certificate was verified using trusted certificate authority roots
[
  {
    "critical": {
      "identity": { "docker-reference": "ghcr.io/..." },
      "image": { "docker-manifest-digest": "sha256:..." },
      "type": "cosign container image signature"
    },
    "optional": {
      "Issuer": "https://accounts.google.com",
      "Subject": "your@email.com"
    }
  }
]
```

### Step 5 — Simulate tampering detection

```bash
# Pull by digest (immutable)
docker pull "$IMAGE_NAME@$DIGEST"

# Simulate a tampered image (different digest)
FAKE_DIGEST="sha256:0000000000000000000000000000000000000000000000000000000000000000"

cosign verify \
  --certificate-identity="YOUR_EMAIL@example.com" \
  --certificate-oidc-issuer="https://accounts.google.com" \
  "$IMAGE_NAME@$FAKE_DIGEST"

# Expected: FAILS — no signature found for this digest
# Output: Error: no signatures found
```

---

## Experiment 2: GitHub Actions Keyless Signing (Automated)

Create a repository and add this workflow to automate the sign + verify cycle:

```yaml
# .github/workflows/sign-and-verify.yml
name: Build, Sign, and Verify Container

on:
  push:
    branches: [main]

permissions:
  contents: read
  packages: write
  id-token: write   # Required for keyless OIDC signing

jobs:
  build-sign-verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683  # v4.2.2

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@b5730b0fa6b6a3c1e4f8c0b7e6d3e5c1f8a4d2b6  # v3.9.0

      - name: Log in to GitHub Container Registry
        uses: docker/login-action@9780b0c442fbb1117ed29e0efdff1e18412f7567  # v3.3.0
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Build and push
        id: build-push
        uses: docker/build-push-action@ca052bb54ab0790a636c9b5f226502c73d547a25  # v5.4.0
        with:
          context: .
          push: true
          tags: ghcr.io/${{ github.repository }}:${{ github.sha }}

      - name: Install Cosign
        uses: sigstore/cosign-installer@dc72c7d5c4d10cd6bcb8cf6e3fd625a9e5e537da  # v3.7.0

      - name: Sign the image (keyless — uses workflow OIDC token)
        run: |
          cosign sign --yes \
            ghcr.io/${{ github.repository }}@${{ steps.build-push.outputs.digest }}

      - name: Verify the signature (sanity check in same pipeline)
        run: |
          cosign verify \
            --certificate-identity-regexp="https://github.com/${{ github.repository }}/.*" \
            --certificate-oidc-issuer="https://token.actions.githubusercontent.com" \
            ghcr.io/${{ github.repository }}@${{ steps.build-push.outputs.digest }}
```

---

## Cleanup

```bash
# Delete test images from registry (via GitHub UI or gh CLI)
gh api -X DELETE "user/packages/container/cosign-demo/versions/VERSION_ID"

# Remove local Docker images
docker rmi "$IMAGE_NAME:$TAG" || true

# Remove local test directory
rm -rf cosign-demo
```

---

## What You Learned

- Container image signing creates a verifiable link between image digest and signer identity
- Keyless signing eliminates long-lived key management (no private key to steal)
- The Rekor transparency log provides an independent, immutable audit trail
- Verification fails when the image digest is tampered — this is the security guarantee

---

## Next Experiment

→ [gitlab-ci-slsa/](../gitlab-ci-slsa/) — Generate SLSA provenance in a GitLab pipeline
