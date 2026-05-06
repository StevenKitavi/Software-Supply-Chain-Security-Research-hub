---
layout: default
title: Methodology
parent: Documentation
nav_order: 1
permalink: /docs-hub/methodology/
---

# Research Methodology

**Version:** 0.1.0  
**Date:** 2026-05-06

---

## Research Philosophy

This research is:
- **Evidence-based** — all claims cite authoritative sources (SLSA spec, CISA, NIST, peer-reviewed or vendor research)
- **Reproducible** — every threat and mitigation includes step-by-step setup/verification in isolated environments
- **Incremental** — version-controlled with semantic versioning; changes are logged in CHANGELOG.md
- **Ethical** — no unauthorized testing; all experiments use self-owned isolated environments

---

## Scope

| In Scope | Out of Scope |
|----------|-------------|
| SLSA v1.2 threat model | Attacking real production systems |
| GitHub Actions, GitLab CI | Social engineering / phishing |
| Sigstore / Cosign / TUF / in-toto | Hardware supply chain |
| npm, PyPI, Go, Cargo ecosystems | Physical security |
| SBOM generation and verification | Attribution / nation-state actor profiling |

---

## Research Process

### 1. Threat Identification
Sources consulted for each threat:
- SLSA v1.2 [Threats and Mitigations](https://slsa.dev/spec/v1.2/threats) — primary reference
- CISA Advisories and Supply Chain Guidance
- Real-world incident reports (SolarWinds, XZ Utils, npm compromises)
- Academic and vendor security research (Google Project Zero, GitHub Security Lab)

### 2. Documentation Standard (per threat)
Each threat document must include:
- [ ] Threat summary (≤ 2 sentences)
- [ ] SLSA threat category (A–H) with spec citation
- [ ] Attack scenario (numbered steps, prerequisites)
- [ ] Real-world analogues where applicable
- [ ] Detection indicators (observable signals)
- [ ] Mitigation pointer (link to `/mitigations/`)
- [ ] Minimum 2 references (authoritative sources)
- [ ] Version and date

### 3. Mitigation Validation
Each mitigation is validated by:
- Implementing the control in an isolated environment (own GitHub/GitLab account)
- Running the associated verification command/tool
- Confirming the control addresses the stated threat
- Documenting expected outputs and failure modes

### 4. Reproducibility Requirements
All experiments in `/experiments/` include:
- **Setup** — exact commands to create the test environment from scratch
- **Execution** — numbered steps to reproduce the scenario
- **Expected output** — what a successful test looks like
- **Cleanup** — how to tear down the environment (no persistent side effects)
- **Environment isolation** — all tests in Docker containers, GitHub Actions, or isolated VM

### 5. Versioning
- Documents: `0.MINOR.PATCH` format
  - MINOR: new content (new threat, new mitigation section)
  - PATCH: corrections, additional references, clarifications
- Repository: tagged releases at significant milestones
- CHANGELOG.md updated with every committed change

---

## Tools and Frameworks Used

| Tool | Purpose |
|------|---------|
| [SLSA v1.2 Specification](https://slsa.dev/spec/v1.2/) | Primary threat model and level definitions |
| [OpenSSF Scorecard](https://securityscorecards.dev/) | Repository security posture measurement |
| [Cosign (Sigstore)](https://docs.sigstore.dev/) | Container and artifact signing/verification |
| [GitHub Dependency Review Action](https://github.com/actions/dependency-review-action) | Dependency change analysis in PRs |
| [Syft](https://github.com/anchore/syft) | SBOM generation (CycloneDX, SPDX) |
| [Grype](https://github.com/anchore/grype) | Vulnerability scanning against SBOMs |
| [pip-compile](https://pip-tools.readthedocs.io/) | Python dependency hash pinning |
| [glab](https://gitlab.com/gitlab-org/cli) | GitLab CLI for attestation verification |
| [gh](https://cli.github.com/) | GitHub CLI for branch protection audit |

---

## Ethical Guidelines

1. All testing is performed on repositories and systems I own or have explicit authorization to test
2. No exploit code is published in "ready to use against production" form
3. Any real vulnerability discovered during research follows responsible disclosure:
   - Contact vendor privately
   - Allow 90 days for fix
   - Coordinate public disclosure
4. Sensitive findings are marked as `[RESTRICTED]` and handled per SECURITY.md
