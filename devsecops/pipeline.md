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

## Gates

Docker build does not start until the build, tests, CodeQL, and both filesystem SCA jobs have finished. Deploy does not start until four independent results exist:

- the image scan (Trivy)
- the SBOM (Syft)
- signature and provenance verification
- the host path: OS hardening, Docker install, and Docker CIS

A green compile is not enough to reach deploy. The image has to be scanned, signed, attested, and checked, and the destination host has to have passed the hardening jobs.

## Related hub notes

The same ideas appear in this hub's SLSA write-ups: [container signing]({{ '/mitigations/container-signing/' | relative_url }}), [branch protection]({{ '/mitigations/branch-protection-hardening/' | relative_url }}), and the [GitHub Actions assessment]({{ '/assessments/github-actions-assessment/' | relative_url }}). The WebGoat pipeline is the place those controls run together on one .NET service.
