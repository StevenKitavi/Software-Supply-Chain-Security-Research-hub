---
layout: default
title: Artifact integrity
parent: DevSecOps
nav_order: 4
permalink: /devsecops/artifacts/
---

# Artifact integrity

After the image is in GHCR, three jobs describe it and one job checks those descriptions before deploy. Signing and attestation run only on `main` and `master`, and they use the image digest rather than a floating tag.

## Syft SBOM

`syft.yml` generates a Syft SBOM for the pushed image, uploads it as an artifact, and attaches an SBOM attestation with `actions/attest-sbom`. The attestation is bound to the image name and digest returned by the Docker build. That gives a consumer a list of components and a signed statement that this workflow produced that list for those bytes.

## Keyless Cosign

`cosign.yml` signs with Sigstore keyless signing. The job requests `id-token: write` so GitHub Actions can mint an OIDC identity. There is no long-lived signing key in the repository. Verification later checks that identity:

- OIDC issuer `https://token.actions.githubusercontent.com`
- certificate identity matching this repository's workflow path

The digest is the subject. A tag can move. The signature is only meaningful for the digest that was signed.

## SLSA provenance

`slsa.yml` normalizes the image name (no tag) and the digest (`sha256:…`), logs in to GHCR, and runs `actions/attest-build-provenance` with `push-to-registry: true`. The predicate records how the image was built. This is the same GitHub-native provenance path described in the hub's SLSA level notes, applied here to the WebGoat image.

## Verification before deploy

Stage 8 runs only after both Cosign and the SLSA job have finished. It:

1. runs `cosign verify` against the digest, restricted to this repository's workflow identity and the GitHub OIDC issuer
2. runs `gh attestation verify` against the same image, restricted to this repository

Deploy needs that job. A published image without a matching signature and provenance attestation does not reach the deploy stage.

## Permissions

Signing and attestation jobs keep `contents: read` and add only what the step needs: `id-token` for OIDC, `packages: write` to push to GHCR, and `attestations: write` to publish the statement. The verify job can read packages and attestations. It does not get write access to the registry.
