---
layout: home
title: Home
nav_order: 1
permalink: /
---

# Software Supply Chain Security Research Hub

Independent, verifiable research on the [SLSA framework](https://slsa.dev), supply chain attack patterns, and practical mitigations — spanning GitHub Actions, GitLab CI/CD, container signing, and dependency integrity.

---

## What's Here

| Section | Description |
|---------|-------------|
| [Threat Analysis](threats/) | Write-ups for SLSA threats A–F with real-world analogues |
| [Mitigations](mitigations/) | Reproducible configurations for branch protection, pinning, lockfiles, and container signing |
| [Assessments](assessments/) | SLSA Level 1–3 analysis for GitHub Actions and GitLab CI/CD |
| [Documentation](docs-hub/) | Methodology, threat model, glossary, and references |
| [Experiments](experiments/) | Hands-on labs — run the pipelines yourself |

---

## Key Findings

**SLSA Level 2 is achievable today on both platforms** — GitLab with `RUNNER_GENERATE_ARTIFACTS_METADATA: "true"` and GitHub Actions with `actions/attest-build-provenance`. No additional tooling required beyond a standard runner.

**Keyless Sigstore signing eliminates long-lived key management risk.** GitLab's official [Cosign.gitlab-ci.yml](https://gitlab.com/gitlab-org/gitlab/-/blob/master/lib/gitlab/ci/templates/Cosign.gitlab-ci.yml) template signs images by immutable SHA-256 digest via an ephemeral OIDC-bound certificate. The certificate and signature are recorded in the Rekor public transparency log.

**Tags are mutable; digests are not.** Signing `registry/image:latest` provides no tamper evidence — the tag can be silently repointed. Signing `registry/image@sha256:abc…` cryptographically binds the signature to specific bytes.

**Dependency confusion (Threat E) remains under-controlled.** Most teams pin versions but not registries. Using scoped npm packages (`@org/package`), explicit `--index-url` for pip, and GitHub Dependency Review Action closes the gap.

---

## Research Scope

- **Framework:** SLSA v1.2 (Threats A–H)
- **Platforms:** GitHub Actions, GitLab CI/CD 18.x
- **Tools:** Cosign/Sigstore, in-toto, Syft, Grype, OpenSSF Scorecard, Kyverno, TUF
- **Date:** May 2026

---

## Quick Start

Clone and browse locally, or run any experiment:

```bash
git clone https://github.com/StevenKitavi/Software-Supply-Chain-Security-Research-hub.git
cd Software-Supply-Chain-Security-Research-hub

# (Optional) serve the docs site locally
bundle install
bundle exec jekyll serve
# → http://localhost:4000/Software-Supply-Chain-Security-Research-hub/
```

Or jump straight to a hands-on lab → [Experiments](experiments/).

---

## License

- **Documentation:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Code / Scripts:** [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0)
