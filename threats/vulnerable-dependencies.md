---
layout: default
title: Vulnerable Dependencies
parent: Threat Analysis
nav_order: 12
permalink: /threats/vulnerable-dependencies/
---

# Threat: Known-vulnerable dependencies

**Version:** 0.2.0  
**Date Added:** 2026-11-11  
**SLSA Threat Category:** E — Use a compromised dependency  
**Severity:** High  
**Source:** August 2025 SLSA risk register

---

## Summary

Third-party packages with known vulnerabilities become part of the product. The register scores impact High (4) and likelihood High (4), inherent 16. The recorded process is dependency scanning, SBOM generation, Dependabot alerts, and blocking vulnerable dependencies, rated strong. The remaining remediation is to enforce dependency pinning.

## How this differs from dependency confusion

[Dependency confusion](../dependency-confusion/) is resolving the right name to the wrong registry. This row is resolving a real package that already has a known defect. Pinning decides which version is allowed. Scanning decides whether that version is still acceptable. An SBOM is the list a consumer can re-check later.

The WebGoat pipeline runs Dependency Review on pull requests, Grype and Trivy on the tree, Trivy again on the image, and Syft for the SBOM. See [scanning](../../devsecops/scanning/) and [artifact integrity](../../devsecops/artifacts/).

## Detection

- A dependency-review failure on a pull request
- A high or critical finding in Grype or Trivy after restore
- An SBOM that contains a component newer scans flag, after the image was already published
