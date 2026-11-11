---
layout: default
title: Changelog
nav_order: 7
permalink: /changelog/
---

# Changelog

All notable research updates, new documents, and experiment additions are documented here.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).  
Research versioning follows [Semantic Versioning](https://semver.org/): MAJOR.MINOR.PATCH  
- MAJOR: Significant new research area or framework added  
- MINOR: New threat, mitigation, or assessment document  
- PATCH: Corrections, clarifications, additional references

---

## [0.2.0] — 2026-11-11

### Added
- `/devsecops/` section introducing the controls on [VulnerableWebGoat.NET](https://github.com/StevenKitavi/VulnerableWebGoat.NET): pipeline stages, source and repository controls, scanning, artifact integrity, and infrastructure hardening, with snippets from those workflows
- Home page card and finding for that pipeline
- Threat pages for the August 2025 SLSA risk register (Stephen Nzau): artifact integrity, secrets, third-party actions, build tools, insider threat, vulnerable dependencies, build isolation, untrusted CI triggers, credential exposure, install scripts, privileged build identity, and the gap between build and signature
- Risk-register index of all 21 scored rows, and register scores on the five original threat write-ups

---

## [0.1.0] — 2026-05-06

### Added
- Initial repository structure with README, SECURITY, CONTRIBUTING, LICENSE
- `/threats/` directory with five threat write-ups:
  - Stale Approval Exploitation
  - Branch Protection Bypass
  - Dependency Confusion
  - Build System Tampering
  - Multi-Role Manipulation
- `/mitigations/` directory covering dependency pinning, lockfile enforcement, container signing, branch protection hardening
- `/assessments/` directory: SLSA levels analysis, GitLab compliance walkthrough, GitHub Actions assessment
- `/docs/` directory: methodology, SLSA threat model mapping, glossary, references, SBOM examples
- `/experiments/` directory with reproducible CI/CD workflow examples and scripts

### Research Scope
- Primary framework: SLSA v1.2
- Secondary frameworks: TUF, in-toto, Sigstore
- Platforms assessed: GitLab CI, GitHub Actions
