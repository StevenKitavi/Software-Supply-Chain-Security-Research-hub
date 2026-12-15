---
layout: default
title: Dependency Confusion
parent: Threat Analysis
nav_order: 3
permalink: /threats/dependency-confusion/
---

# Threat: Dependency Confusion (Namespace Confusion Attack)

**Version:** 0.1.0  
**Date Added:** 2026-05-06  
**SLSA Threat Category:** E — Use compromised dependency  
**Minimum SLSA Level to Mitigate:** Level 2 (dependency pinning + verification)  
**Severity:** Critical  
**CVE Reference:** Widely demonstrated in 2021 by Alex Birsan (35+ companies affected)  
**Mitigation:** [dependency-pinning](../../mitigations/dependency-pinning/)

## Risk register

This page is the namespace-confusion case. The August 2025 register's "Supply Chain Dependency Risk" is the broader case of shipping known-vulnerable dependencies, scored impact High (4) × likelihood High (4) = 16, with scanning, SBOMs, Dependabot, and merge blocking already rated strong. That write-up is [vulnerable dependencies](../vulnerable-dependencies/). The remediation still listed there is dependency pinning, which is the control on this page.

---

## Summary

Dependency confusion (also called namespace confusion or substitution attack) exploits package
manager resolution order: when an internal/private package name is also registered on a public
registry (npm, PyPI, RubyGems) with a **higher version number**, the build system silently downloads
the attacker-controlled public version instead of the intended private one.

---

## SLSA Mapping

| SLSA Aspect | Detail |
|-------------|--------|
| Threat | E: Use compromised dependency |
| Requirement violated | Dependency integrity — build must use exact, verified dependencies |
| SLSA Level | L1/L2 do not prevent this without additional controls; pinning + verification needed |
| Spec reference | [SLSA v1.2 Threats: E](https://slsa.dev/spec/v1.2/threats#e-use-compromised-dependency) |

---

## Attack Scenario

### Prerequisites
- Target organization uses private package registry (Artifactory, GitHub Packages, Azure Artifacts)
- Internal package names are discoverable (e.g., in `package.json`, error logs, job listings, GitHub repos)
- Package manager resolves public registry before or alongside private registry

### Steps

```
1. Attacker discovers internal package name, e.g., `@acme/auth-utils` (npm) or `acme-data-client` (PyPI)
2. Attacker registers the same name on the public registry (npmjs.com / pypi.org)
3. Attacker publishes a malicious version with a HIGHER version number (e.g., 9.9.9)
   — payload: reverse shell, credential exfiltration, persistence mechanism
4. Developer or CI pipeline runs `npm install` or `pip install`
5. Package manager resolves public registry first (or in parallel) and selects version 9.9.9
6. Malicious package executes in build environment:
   - Access to CI secrets / environment variables
   - Access to source code, keys, credentials
   - Potential artifact modification before signing
```

### Notable Real-World Incident

Alex Birsan (2021) demonstrated this against 35 organizations including Apple, Microsoft, PayPal,
Shopify, Netflix, Tesla, and Uber. The research was conducted ethically with coordinated disclosure.
Birsan earned over **$130,000 in bug bounties**.

> Source: Birsan, A. (2021). *Dependency Confusion: How I Hacked Into Apple, Microsoft, and Dozens of Other Companies.*
> Medium / Snyk Blog. https://medium.com/@alex.birsan/dependency-confusion-4a5d60fec610

---

## Variants

| Variant | Mechanism |
|---------|-----------|
| Classic name squatting | Higher public version number beats private |
| Typosquatting | `reqeusts` vs `requests` in Python |
| Combo squatting | `@company/package-utils` — legitimate namespace but unused package slot |
| Lockfile poisoning | Tampered lockfile points to malicious resolved URL |

---

## Detection Indicators

- CI pipeline resolving package from unexpected registry (check `npm install --verbose`)
- Package version in lockfile (`package-lock.json`, `poetry.lock`, `Pipfile.lock`) does not match private registry version
- New package appearing on public registry with same name as an internal package
- Outbound network calls during build to unexpected IP/hostname
- Build artifact contains strings or behaviors not present in source

---

## Mitigation

See [dependency-pinning](../../mitigations/dependency-pinning/) for full implementation.

**Quick summary:**
- Pin all dependencies to exact versions AND commit hashes / integrity hashes
- Use a private registry proxy that scopes internal names and blocks public resolution for them
- Configure `.npmrc` / `pip.conf` to use `--index-url` (PyPI) or `registry=` (npm) exclusively for known scopes
- Enable lockfile enforcement in CI — reject builds with lockfile changes
- Use dependency review GitHub Action to flag newly added or version-changed packages
- Consider `npm config set prefer-offline true` for CI builds from cache

---

## References

1. Birsan, A. (2021) — [Dependency Confusion: How I Hacked Into Apple, Microsoft…](https://medium.com/@alex.birsan/dependency-confusion-4a5d60fec610)
2. SLSA v1.2 — [Threats: E](https://slsa.dev/spec/v1.2/threats#e-use-compromised-dependency)
3. CISA — [Securing the Software Supply Chain](https://www.cisa.gov/resources-tools/resources/securing-software-supply-chain-recommended-practices-guide-developers)
4. GitHub — [Dependency Review Action](https://github.com/actions/dependency-review-action)
5. npm Docs — [Scoped packages and private registry configuration](https://docs.npmjs.com/using-npm/scope)
6. Snyk — [Dependency Confusion: When Upstream Kills Downstream](https://snyk.io/blog/detect-prevent-dependency-confusion-attacks-npm-supply-chain-security/)
