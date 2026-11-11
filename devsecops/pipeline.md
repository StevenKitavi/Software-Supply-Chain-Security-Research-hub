---
layout: default
title: Pipeline
parent: DevSecOps
nav_order: 1
permalink: /devsecops/pipeline/
---

# Main pipeline

`Main Pipeline` (`.github/workflows/pipeline.yml`) is the orchestrator. It runs on push and pull request to `main` or `master`, on a Monday schedule, and on manual dispatch. Reusable workflows keep each control in its own file.

Every job starts with `step-security/harden-runner` in audit mode, so outbound calls from the runner are recorded even when the job only builds or scans.

## Stage order

```
0   Secret scan (Gitleaks)          blocks everything else
1   Build (.NET 8 and 9)
1b  Grype SCA                       parallel with 1c, 2, 3, and the host path
1c  Trivy filesystem SCA
2   Test
3   CodeQL
9a  OS hardening + Fail2ban         default branch only, parallel with the build path
9a-i  Docker install
9a-ii Docker CIS harden + InSpec

4   Docker build and push           waits for build, test, CodeQL, Grype, Trivy SCA
5   Trivy image scan
5b  Syft SBOM + SBOM attestation
6   Cosign (keyless, digest)
7   SLSA build provenance
8   Verify signature and attestation
9   Deploy                          waits for image scan, SBOM, verify, and the host path
```

Pull requests stop before registry publish, signing, attestation, host changes, and deploy. Those jobs are limited to `main` and `master`.

## Snippets

Secret scanning is a required predecessor. Nothing else in the pipeline is allowed to start until that reusable workflow finishes.

```yaml
secrets:
  name: "0. Secret Scan"
  uses: ./.github/workflows/gitleaks.yml
  secrets: inherit
  permissions:
    contents: read

build:
  name: "1. Build"
  runs-on: ubuntu-latest
  needs: secrets
```

The image is published only after compile, test, CodeQL, and both filesystem scans have finished. Deploy waits on the image path and the host path together.

```yaml
docker:
  name: "4. Docker Build"
  needs: [build, test, codeql, grype, trivy-sca]

deploy:
  name: "9. Deploy"
  needs:
    - trivy
    - verify
    - syft
    - infrastructure-hardening
    - docker-install
    - docker-cis-harden
  if: github.ref == 'refs/heads/master' || github.ref == 'refs/heads/main'
  environment: deployment
```

Every job audits outbound calls from the runner before it does any other work. Audit mode records destinations. It does not block them.

```yaml
- name: Harden the runner (Audit all outbound calls)
  uses: step-security/harden-runner@e14015d583714f6e62063499dc959a02595150a1 # v2.21.1
  with:
    egress-policy: audit
```

## Gates

Docker build does not start until the build, tests, CodeQL, and both filesystem SCA jobs have finished. Deploy does not start until four independent results exist:

- the image scan (Trivy)
- the SBOM (Syft)
- signature and provenance verification
- the host path: OS hardening, Docker install, and Docker CIS

A green compile is not enough to reach deploy. The image has to be scanned, signed, attested, and checked, and the destination host has to have passed the hardening jobs.

## Related hub notes

The same ideas appear in this hub's SLSA write-ups: [container signing]({{ '/mitigations/container-signing/' | relative_url }}), [branch protection]({{ '/mitigations/branch-protection-hardening/' | relative_url }}), and the [GitHub Actions assessment]({{ '/assessments/github-actions-assessment/' | relative_url }}). The WebGoat pipeline is the place those controls run together on one .NET service.
