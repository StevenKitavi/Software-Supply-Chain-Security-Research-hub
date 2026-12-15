---
layout: default
title: Container Signing
parent: Mitigations
nav_order: 4
permalink: /mitigations/container-signing/
---

# Mitigation: Container Image Signing

**Version:** 0.1.0  
**Date Added:** 2026-05-06  
**Mitigates:** [Build System Tampering](../../threats/build-system-tampering/), container registry attacks, image substitution  
**SLSA Level Supported:** 2–3  
**Tools:** Cosign (Sigstore), Notation (CNCF), Docker Content Trust

---

## Overview

Container image signing creates a cryptographic attestation that a specific image digest was produced
by a known build system and has not been modified in transit or at rest. Combined with SLSA provenance
attestations, signing allows consumers to verify both authenticity (who signed it) and integrity
(it is unchanged from when it was signed) and provenance (how it was built).

---

## Approach 1: Cosign (Sigstore) — Recommended

[Cosign](https://docs.sigstore.dev/cosign/overview/) is the CNCF standard for container signing.
It supports **keyless signing** using OIDC identity (GitHub Actions, GitLab CI), eliminating the
need to manage long-lived private keys.

### Keyless Signing in GitHub Actions

```yaml
# .github/workflows/build-and-sign.yml
name: Build, Push, and Sign Container

on:
  push:
    branches: [main]

permissions:
  contents: read
  id-token: write       # Required for keyless OIDC signing
  packages: write

jobs:
  build-sign:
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
          # Store digest for signing
          outputs: type=image,name=target,push=true

      - name: Install Cosign
        uses: sigstore/cosign-installer@dc72c7d5c4d10cd6bcb8cf6e3fd625a9e5e537da  # v3.7.0

      - name: Sign the container image (keyless)
        env:
          COSIGN_EXPERIMENTAL: "1"   # Enable keyless / Rekor
        run: |
          cosign sign --yes \
            ghcr.io/${{ github.repository }}@${{ steps.build-push.outputs.digest }}
        # Keyless signing: cosign obtains a short-lived cert from Sigstore CA
        # bound to the GitHub Actions OIDC token (workflow identity)
        # The signature + cert are published to the Rekor transparency log

      - name: Attach SLSA provenance attestation
        uses: actions/attest-build-provenance@1c608d11d69870c2092266b3f9a6f3abbf17002c  # v2.2.3
        with:
          subject-name: ghcr.io/${{ github.repository }}
          subject-digest: ${{ steps.build-push.outputs.digest }}
          push-to-registry: true
```

### Verification (Consumer Side)

```bash
# Verify the image signature using Sigstore public infrastructure
cosign verify \
  --certificate-identity-regexp="https://github.com/YOUR_ORG/YOUR_REPO/.github/workflows/.*" \
  --certificate-oidc-issuer="https://token.actions.githubusercontent.com" \
  ghcr.io/YOUR_ORG/YOUR_REPO:latest

# Verify SLSA provenance attestation
cosign verify-attestation \
  --type slsaprovenance \
  --certificate-identity-regexp="https://github.com/YOUR_ORG/YOUR_REPO/.github/workflows/.*" \
  --certificate-oidc-issuer="https://token.actions.githubusercontent.com" \
  ghcr.io/YOUR_ORG/YOUR_REPO:latest | jq .payload | base64 -d | jq .
```

---

## Approach 2: GitLab CI — Official Cosign Template (Recommended for GitLab)

Use GitLab's official [`Cosign.gitlab-ci.yml`](https://gitlab.com/gitlab-org/gitlab/-/blob/master/lib/gitlab/ci/templates/Cosign.gitlab-ci.yml)
template. It extends `Docker.gitlab-ci.yml` and signs the image **by digest** after pushing,
using a short-lived Sigstore ID token (`SIGSTORE_ID_TOKEN`) for keyless OIDC signing.

```yaml
# .gitlab-ci.yml — Official GitLab Cosign template
# Source: https://gitlab.com/gitlab-org/gitlab/-/blob/master/lib/gitlab/ci/templates/Cosign.gitlab-ci.yml
# Docs:   https://docs.gitlab.com/ci/yaml/signing_examples/

include:
  - template: Docker.gitlab-ci.yml    # Handles docker build + push, sets DOCKER_IMAGE_NAME

docker-build:
  variables:
    COSIGN_YES: "true"                # Skip confirmation prompts for non-destructive operations
  id_tokens:
    SIGSTORE_ID_TOKEN:                # Short-lived OIDC token for Fulcio certificate issuance
      aud: sigstore
  after_script:
    - apk add --update cosign
    # Resolve the immutable digest — signs the exact content, not a mutable tag
    - IMAGE_DIGEST="$(docker inspect --format='{{index .RepoDigests 0}}' "$DOCKER_IMAGE_NAME")"
    - cosign sign "$IMAGE_DIGEST"
    # Cosign:
    #   1. Presents SIGSTORE_ID_TOKEN to Fulcio → receives short-lived signing cert
    #   2. Signs IMAGE_DIGEST with ephemeral key
    #   3. Pushes signature to OCI registry alongside image
    #   4. Records cert + signature in Rekor transparency log
```

**Why sign by digest, not by tag?**  
Tags are mutable — `latest` can be updated to point to a different image at any time.  
A digest (`sha256:abc123...`) is immutable: it uniquely identifies the exact bytes of the image.  
Signing the digest guarantees the signature is bound to a specific image content, not a name.

### Verification (Consumer Side — GitLab)

```bash
# Verify using the GitLab CI OIDC issuer identity
cosign verify \
  --certificate-identity-regexp="https://gitlab.com/YOUR_ORG/YOUR_PROJECT/.*" \
  --certificate-oidc-issuer="https://gitlab.com" \
  "$IMAGE_DIGEST"

# Or using glab (if SLSA attestation is also enabled)
glab attestation verify "$IMAGE_DIGEST" -p YOUR_ORG/YOUR_PROJECT
```

### SLSA Level 3 Container Attestation (GitLab 18.3+, Experimental)

```yaml
# Combine Cosign signing with SLSA Level 3 attestation
include:
  - template: Docker.gitlab-ci.yml

docker-build:
  stage: build                         # REQUIRED for SLSA L3
  variables:
    COSIGN_YES: "true"
    ATTEST_CONTAINER_IMAGES: "true"   # Enable GitLab L3 attestation alongside cosign signing
  id_tokens:
    SIGSTORE_ID_TOKEN:
      aud: sigstore
  after_script:
    - apk add --update cosign
    - IMAGE_DIGEST="$(docker inspect --format='{{index .RepoDigests 0}}' "$DOCKER_IMAGE_NAME")"
    - cosign sign "$IMAGE_DIGEST"

# Prerequisites for ATTEST_CONTAINER_IMAGES:
# - Project must be public
# - Must use the 'build' stage
# - slsa_provenance_statement feature flag enabled (GitLab 18.3+)
```

---

## Approach 3: Kubernetes Admission Control (Policy Enforcement)

Enforce that only signed images from approved registries can be deployed:

```yaml
# Using Kyverno policy to require cosign signatures
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: require-signed-images
spec:
  validationFailureAction: Enforce
  rules:
    - name: check-image-signature
      match:
        any:
          - resources:
              kinds: [Pod]
      verifyImages:
        - imageReferences: ["ghcr.io/your-org/*"]
          attestors:
            - entries:
                - keyless:
                    subject: "https://github.com/your-org/your-repo/.github/workflows/build.yml@refs/heads/main"
                    issuer: "https://token.actions.githubusercontent.com"
```

---

## Signing Key Management (If NOT Using Keyless)

If keyless OIDC signing is not available, use key-based signing with strict key management:

```bash
# Generate signing keypair
cosign generate-key-pair

# Store cosign.key securely (GitHub Secrets, Vault, KMS)
# Commit cosign.pub to the repository

# Sign
COSIGN_PASSWORD=${{ secrets.COSIGN_PASSWORD }} cosign sign \
  --key cosign.key \
  ghcr.io/org/image@sha256:...

# Verify
cosign verify --key cosign.pub ghcr.io/org/image@sha256:...
```

> **Prefer keyless signing** — key rotation, storage, and revocation add significant operational overhead.

---

## Verification Checklist

- [ ] Images are signed with cosign before being pushed to production registry
- [ ] Signatures are stored in the OCI registry alongside the image (not a separate system)
- [ ] Consumers verify signatures before pulling/running (in Kubernetes: via admission controller)
- [ ] Keyless signing identity is scoped to the specific workflow (not the entire org)
- [ ] SLSA provenance attestation is attached and verifiable
- [ ] Transparency log (Rekor) entries are present for all production images

---

## References

1. Sigstore — [Cosign Documentation](https://docs.sigstore.dev/cosign/overview/)
2. GitHub — [actions/attest-build-provenance](https://github.com/actions/attest-build-provenance)
3. GitLab — [SLSA Level 3 Provenance](https://docs.gitlab.com/ee/ci/runners/provenance/)
4. Kyverno — [Verify Images Policy](https://kyverno.io/docs/writing-policies/verify-images/)
5. SLSA — [Threats: D (Build Platform)](https://slsa.dev/spec/v1.2/threats#d-use-compromised-build-platform)
6. CNCF — [Notary Project (Notation)](https://notaryproject.dev/)
