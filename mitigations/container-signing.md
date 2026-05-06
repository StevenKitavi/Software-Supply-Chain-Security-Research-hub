# Mitigation: Container Image Signing

**Version:** 0.1.0  
**Date Added:** 2026-05-06  
**Mitigates:** [Build System Tampering](../threats/build-system-tampering.md), container registry attacks, image substitution  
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

## Approach 2: GitLab CI — SLSA Level 2 Container Attestation

Per the [GitLab SLSA Level 3 documentation](https://docs.gitlab.com/ee/ci/runners/provenance/):

```yaml
# .gitlab-ci.yml — container build with SLSA attestation (Level 3 experimental)
build-dockerhub:
  stage: build
  variables:
    ATTEST_CONTAINER_IMAGES: "true"    # Enable container attestation
    CI_REGISTRY: docker.io
    DOCKER_IMAGE_NAME: youruser/yourapp:stable
  script:
    - echo $DOCKER_REGISTRY_PASSWORD | docker login $CI_REGISTRY -u $DOCKER_REGISTRY_USER --password-stdin
    - docker build -t $DOCKER_IMAGE_NAME .
    - docker push $DOCKER_IMAGE_NAME
    - IMAGE_DIGEST="$(docker inspect --format='{{index .Id}}' "$DOCKER_IMAGE_NAME")"
    - echo "IMAGE_DIGEST=$IMAGE_DIGEST" >> build.env
  artifacts:
    reports:
      dotenv: build.env

# Prerequisites:
# - Project must be public
# - Must use the 'build' stage
# - slsa_provenance_statement feature flag must be enabled (GitLab 18.3+)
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
