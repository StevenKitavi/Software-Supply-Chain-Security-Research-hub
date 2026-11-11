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

Syft writes SPDX and CycloneDX from the image that was just pushed, stores both as artifacts, and attests the SPDX document to the image digest.

{% raw %}
```yaml
- name: Generate SBOM (SPDX JSON)
  run: |
    syft ${{ inputs.image-ref }} \
      -o spdx-json=sbom.spdx.json \
      -o cyclonedx-json=sbom.cyclonedx.json

- name: Attest SBOM to image
  uses: actions/attest-sbom@c604332985a26aa8cf1bdc465b92731239ec6b9e # v4.1.0
  with:
    subject-name: ${{ steps.prep.outputs.subject-name }}
    subject-digest: ${{ steps.prep.outputs.subject-digest }}
    sbom-path: sbom.spdx.json
```
{% endraw %}

The attest step runs only on `main` or `master`, and only when both the image name and the digest are present. A tag is stripped from the subject name before the statement is written.

## Keyless Cosign

Cosign requests an OIDC token and signs the digest. The following verify step accepts a certificate only when GitHub Actions issued it for a workflow in this repository.

{% raw %}
```yaml
permissions:
  id-token: write

- name: Sign image with Cosign (keyless)
  run: cosign sign --yes "${{ inputs.image-digest }}"

- name: Verify signature
  run: |
    cosign verify \
      --certificate-identity-regexp="https://github.com/${{ github.repository }}/.github/workflows/" \
      --certificate-oidc-issuer="https://token.actions.githubusercontent.com" \
      "${{ inputs.image-digest }}"
```
{% endraw %}

There is no signing key in the repository. The signature is bound to the digest that was passed in. If the digest is missing, the workflow falls back to the tag, which is a weaker subject because a tag can move.

## SLSA provenance

The attestation action records the build for that same digest and pushes the statement to GHCR.

{% raw %}
```yaml
- name: Attest build provenance (SLSA)
  uses: actions/attest-build-provenance@4d101475d8b20a2381f78447822ac1eab6504dd8 # v4.2.2
  with:
    subject-name: ${{ steps.prep.outputs.subject-name }}
    subject-digest: ${{ steps.prep.outputs.subject-digest }}
    push-to-registry: true
```
{% endraw %}

## Verification before deploy

Stage 8 repeats the checks in a separate job that did not create the image. Deploy needs this job.

{% raw %}
```yaml
cosign verify \
  --certificate-identity-regexp="https://github.com/${{ github.repository }}/.github/workflows/" \
  --certificate-oidc-issuer="https://token.actions.githubusercontent.com" \
  "$TARGET"

gh attestation verify "$OCI_REF" --repo "${{ github.repository }}"
```
{% endraw %}

## Permissions

Signing and attestation jobs keep `contents: read` and add only what the step needs: `id-token` for OIDC, `packages: write` to push to GHCR, and `attestations: write` to publish the statement. The verify job can read packages and attestations. It does not get write access to the registry.
