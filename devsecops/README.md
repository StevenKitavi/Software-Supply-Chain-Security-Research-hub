---
layout: default
title: DevSecOps
nav_order: 3
has_children: true
permalink: /devsecops/
---

# DevSecOps controls

These pages introduce the defensive controls added around [VulnerableWebGoat.NET](https://github.com/StevenKitavi/VulnerableWebGoat.NET). The application itself is an OWASP learning target. The controls live in GitHub Actions, Dependabot, pre-commit, and Ansible, and they are the subject of this section.

The pipeline treats the app as an untrusted workload. A change is scanned before it is built, the image is scanned and attested before it is trusted, and the host is hardened before deploy is allowed to finish.


## Where to start

| Page | What it covers |
|------|----------------|
| [Pipeline](pipeline/) | Stage order in `Main Pipeline`, from secrets through deploy |
| [Source and repository](source-and-repo/) | Gitleaks, pre-commit, Dependency Review, branch protection, Dependabot, Scorecard |
| [Scanning](scanning/) | Grype, Trivy filesystem and image scans, CodeQL |
| [Artifact integrity](artifacts/) | Syft SBOMs, keyless Cosign, SLSA provenance, verification |
| [Infrastructure](infrastructure/) | OS hardening, Fail2ban, Docker CIS, Active Directory GPO |

## Control map

| Layer | Control | Workflow or config |
|-------|---------|--------------------|
| Runner | Egress audit on every job | `step-security/harden-runner` |
| Secrets | History and working-tree secret scan | `gitleaks.yml`, `.pre-commit-config.yaml` |
| Source | Required reviews, stale-review dismissal, admin enforcement | `.github/protector.yml` |
| Dependencies | PR diff of known-vulnerable packages | `dependency-review.yml` |
| Dependencies | Scheduled version updates | `.github/dependabot.yml` |
| Build | .NET restore, build, and test on 8 and 9 | `pipeline.yml`, `dotnet.yml` |
| SCA | Filesystem vulnerability scan | `grype.yml`, `trivy-sca.yml` |
| SAST | CodeQL for the .NET codebase | `codeql.yml` |
| Image | Container vulnerability scan after push | `trivy.yml` |
| SBOM | Syft plus an SBOM attestation | `syft.yml` |
| Signing | Keyless Cosign on the image digest | `cosign.yml` |
| Provenance | SLSA build provenance pushed to GHCR | `slsa.yml` |
| Admission | Cosign and `gh attestation verify` before deploy | stage 8 in `pipeline.yml` |
| Host | Fail2ban and dev-sec OS hardening | `infrastructure-hardening.yml` |
| Runtime | Docker install, then CIS daemon hardening and InSpec | `docker-install.yml`, `docker-cis-harden.yml` |
| Posture | OpenSSF Scorecard on a schedule | `scorecard.yml` |

Source repository: [StevenKitavi/VulnerableWebGoat.NET](https://github.com/StevenKitavi/VulnerableWebGoat.NET).
