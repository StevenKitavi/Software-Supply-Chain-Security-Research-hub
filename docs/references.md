---
layout: default
title: References
parent: Documentation
nav_order: 4
permalink: /docs-hub/references/
---

# References

Curated bibliography of authoritative sources for this research. Organized by category.

---

## Primary Specifications and Standards

| Source | URL | Relevance |
|--------|-----|-----------|
| SLSA v1.2 Specification | https://slsa.dev/spec/v1.2/ | Primary framework |
| SLSA Threats and Mitigations | https://slsa.dev/spec/v1.2/threats | Threat model basis |
| SLSA Build Track Requirements | https://slsa.dev/spec/v1.2/build-requirements | Level requirements |
| SLSA Source Track Requirements | https://slsa.dev/spec/v1.2/source-requirements | Source integrity |
| in-toto Specification | https://github.com/in-toto/docs | Attestation framework |
| in-toto Attestation Framework | https://github.com/in-toto/attestation | Predicate formats |
| NIST SSDF (SP 800-218) | https://csrc.nist.gov/publications/detail/sp/800/218/final | Secure development |
| SPDX Specification | https://spdx.dev/specifications/ | SBOM format |
| CycloneDX Specification | https://cyclonedx.org/specification/overview/ | SBOM format |
| TUF Specification | https://theupdateframework.github.io/specification/latest/ | Update security |

---

## Government and Regulatory Guidance

| Source | URL | Relevance |
|--------|-----|-----------|
| CISA — Securing the Software Supply Chain (Developer) | https://www.cisa.gov/resources-tools/resources/securing-software-supply-chain-recommended-practices-guide-developers | Developer practices |
| CISA — Defending CI/CD Environments | https://www.cisa.gov/resources-tools/resources/defending-continuous-integrationcontinuous-delivery-cicd-environments | CI/CD hardening |
| CISA / ODNI / NSA — ESF Supply Chain Security | https://www.cisa.gov/sites/default/files/publications/ESF_SECURING_THE_SOFTWARE_SUPPLY_CHAIN_DEVELOPERS.PDF | Comprehensive guide |
| US Executive Order 14028 | https://www.whitehouse.gov/briefing-room/presidential-actions/2021/05/12/executive-order-on-improving-the-nations-cybersecurity/ | SBOM mandate |
| NSA/CISA — Top Routinely Exploited Vulnerabilities | https://www.cisa.gov/news-events/cybersecurity-advisories/aa22-117a | Attack context |

---

## Platform Documentation

| Source | URL | Relevance |
|--------|-----|-----------|
| GitLab — SLSA Overview | https://docs.gitlab.com/ee/user/application_security/policies/slsa/ | GitLab SLSA |
| GitLab — SLSA Level 3 Provenance | https://docs.gitlab.com/ee/ci/runners/provenance/ | Level 3 implementation |
| GitLab — Configure Runners: Artifact Metadata | https://docs.gitlab.com/ee/ci/runners/configure_runners.html#artifact-provenance-metadata | Level 2 setup |
| GitLab — SLSA CI/CD Component | https://gitlab.com/explore/catalog/components/slsa | Signing component |
| GitHub — Security Hardening for Actions | https://docs.github.com/en/actions/security-guides/security-hardening-for-github-actions | Actions hardening |
| GitHub — actions/attest-build-provenance | https://github.com/actions/attest-build-provenance | GitHub provenance |
| GitHub — Protected Branches | https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches | Source control |

---

## Tools and Libraries

| Tool | URL | Purpose |
|------|-----|---------|
| Cosign (Sigstore) | https://docs.sigstore.dev/cosign/overview/ | Artifact/container signing |
| Rekor | https://docs.sigstore.dev/logging/overview/ | Transparency log |
| SLSA GitHub Generator | https://github.com/slsa-framework/slsa-github-generator | Level 3 on GitHub Actions |
| OpenSSF Scorecard | https://securityscorecards.dev/ | Repository security audit |
| Syft | https://github.com/anchore/syft | SBOM generation |
| Grype | https://github.com/anchore/grype | Vulnerability scanning |
| Kyverno | https://kyverno.io/ | Kubernetes policy enforcement |
| Dependabot | https://docs.github.com/en/code-security/dependabot | Automated dependency updates |
| pip-tools | https://pip-tools.readthedocs.io/ | Python hash pinning |
| Notation (CNCF) | https://notaryproject.dev/ | OCI artifact signing |

---

## Research Papers and Incident Reports

| Source | URL | Relevance |
|--------|-----|-----------|
| Birsan, A. (2021) — Dependency Confusion | https://medium.com/@alex.birsan/dependency-confusion-4a5d60fec610 | Dependency confusion attack |
| CISA — SolarWinds Alert AA20-352A | https://www.cisa.gov/news-events/cybersecurity-advisories/aa20-352a | Build system tampering |
| GitHub Security Lab — Preventing pwn requests | https://securitylab.github.com/research/github-actions-preventing-pwn-requests/ | Actions pwn-request |
| OpenSSF — Source Code Management Best Practices | https://best.openssf.org/SCM-BestPractices/ | SCM hardening |
| Sigstore Paper (2022) | https://dl.acm.org/doi/10.1145/3548606.3560596 | Sigstore academic reference |

---

## Community Resources

| Source | URL |
|--------|-----|
| OpenSSF | https://openssf.org/ |
| SLSA GitHub Organization | https://github.com/slsa-framework |
| in-toto GitHub Organization | https://github.com/in-toto |
| Sigstore Community | https://github.com/sigstore |
| CNCF Supply Chain Security Whitepaper | https://github.com/cncf/tag-security/blob/main/supply-chain-security/supply-chain-security-paper/CNCF_SSCP_v1.pdf |
| OWASP Top 10 CI/CD Security Risks | https://owasp.org/www-project-top-10-ci-cd-security-risks/ |
