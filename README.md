# Software Supply Chain Security — Research Hub

> **Independent security research** on software supply chain threats, mitigations, and attestation frameworks.  
> Maintained by Steven Kitavi · Started May 2026 · Version 0.1.0

---

## Overview

This repository is a structured, version-controlled research hub documenting independent work on **Software Supply Chain Security (SSCS)** with a primary focus on:

- **SLSA** (Supply-chain Levels for Software Artifacts) — threat models, level-by-level analysis, and compliance walkthroughs
- **The Update Framework (TUF)** — metadata signing, key compromise resilience, and delegation models
- **in-toto** — link metadata, supply chain layouts, and integration with SLSA
- **Sigstore / Cosign** — keyless signing, transparency logs, and container attestation
- **SBOM generation and verification** (CycloneDX, SPDX)
- **DevSecOps pipeline controls** on [VulnerableWebGoat.NET](https://github.com/StevenKitavi/VulnerableWebGoat.NET) — secret scanning, SCA, CodeQL, image signing, SLSA provenance, and host hardening

Research is grounded in real-world CI/CD ecosystems (GitHub Actions, GitLab CI) and informed by authoritative references: CISA/NSA guidance, NIST SSDF (SP 800-218), OpenSSF Scorecard, and SLSA v1.2 specification.

---

## Repository Structure

```
.
├── README.md                    # This file — overview, goals, navigation
├── CHANGELOG.md                 # Versioned research log
├── CONTRIBUTING.md              # How to contribute or engage
├── SECURITY.md                  # Responsible disclosure policy
├── LICENSE                      # CC BY 4.0
│
├── devsecops/                   # Controls implemented on VulnerableWebGoat.NET
│   ├── README.md
│   ├── pipeline.md
│   ├── source-and-repo.md
│   ├── scanning.md
│   ├── artifacts.md
│   └── infrastructure.md
│
├── threats/                     # One file per threat scenario
│   ├── README.md
│   ├── stale-approval-exploitation.md
│   ├── branch-protection-bypass.md
│   ├── dependency-confusion.md
│   ├── build-system-tampering.md
│   └── multi-role-manipulation.md
│
├── mitigations/                 # Practical defensive strategies
│   ├── README.md
│   ├── dependency-pinning.md
│   ├── lockfile-enforcement.md
│   ├── container-signing.md
│   └── branch-protection-hardening.md
│
├── assessments/                 # Analysis of tools, platforms, incidents
│   ├── README.md
│   ├── slsa-levels-analysis.md
│   ├── gitlab-slsa-compliance.md
│   └── github-actions-assessment.md
│
├── docs/                        # Methodology, references, glossary
│   ├── README.md
│   ├── methodology.md
│   ├── slsa-threat-model.md
│   ├── glossary.md
│   ├── references.md
│   └── sbom-examples.md
│
└── experiments/                 # Reproducible scripts and CI/CD workflows
    ├── README.md
    ├── dependency-pinning/
    ├── container-signing/
    └── gitlab-ci-slsa/
```

---

## Research Goals

| Goal | Status |
|------|--------|
| Map known supply chain threats to SLSA levels | 🟡 In Progress |
| Document PoC mitigations for each threat | 🟡 In Progress |
| Produce SLSA Level 2 compliant CI/CD pipeline example | 🟡 In Progress |
| Analyze SLSA Level 3 isolation requirements | 🟡 In Progress |
| Integrate in-toto layout with GitHub Actions | 🔴 Planned |
| Generate and verify SBOMs (CycloneDX/SPDX) | 🔴 Planned |
| Publish research blog series | 🔴 Planned |

---

## Key Findings (Summary)

1. **Stale Approval Exploitation** — Approved PRs can be merged after malicious commits are added post-approval when branch protection rules lack "dismiss stale reviews." Maps to SLSA threat: *Source Integrity — D: Use compromised package*.

2. **Dependency Confusion** — Private package names resolved against public registries can silently pull attacker-controlled code. Maps to SLSA threat: *Dependency — E: Use compromised dependency*.

3. **Build System Tampering** — A compromised CI runner can modify build outputs without altering source. Directly targeted by SLSA Level 3 isolation requirements.

4. **Multi-Role Manipulation** — When a single developer holds reviewer + merger roles, human review controls are effectively bypassed.

---

## References

- [SLSA Specification v1.2](https://slsa.dev/spec/v1.2/)
- [NIST SSDF — SP 800-218](https://csrc.nist.gov/publications/detail/sp/800/218/final)
- [CISA Defending Continuous Integration/Continuous Delivery (CI/CD) Environments](https://www.cisa.gov/resources-tools/resources/defending-continuous-integrationcontinuous-delivery-cicd-environments)
- [OpenSSF Scorecard](https://securityscorecards.dev/)
- [in-toto Specification](https://github.com/in-toto/docs)
- [Sigstore Documentation](https://docs.sigstore.dev/)
- [GitLab SLSA Provenance](https://docs.gitlab.com/ee/ci/runners/configure_runners.html#artifact-provenance-metadata)

---

## License

Content is licensed under [Creative Commons Attribution 4.0 International (CC BY 4.0)](LICENSE).  
Code and scripts are licensed under [Apache 2.0](LICENSE).

---

*This repository represents independent academic/professional research. No unauthorized systems were tested. All experiments use isolated, self-owned environments.*

