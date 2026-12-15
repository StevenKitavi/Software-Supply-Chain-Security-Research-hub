---
layout: default
title: Dependency Install Scripts
parent: Threat Analysis
nav_order: 16
permalink: /threats/dependency-install-scripts/
---

# Threat: Install scripts on a pull request

**Version:** 0.2.0  
**Date Added:** 2026-11-11  
**SLSA Threat Category:** E — Use a compromised dependency  
**Severity:** Very high impact, high likelihood  
**Source:** August 2025 SLSA risk register

---

## Summary

A pull request can add a dependency whose install step runs as soon as the build restores packages. The register scores impact Very high (5) and likelihood High (4), inherent 20. Scanning exists and is rated not adequate because it runs after install, and an install script has already executed by then. Owner: SecOps. The remediation is to disable automatic install scripts (`npm ci --ignore-scripts`, and the equivalent for other ecosystems) and to review dependency changes before they merge.

## Why scan-after-install is late

Restore is the moment the new package's code runs, if the ecosystem allows install scripts. A vulnerability report produced after that step can still block the merge. It cannot unwind a script that already ran in that job. The job that restores untrusted dependency changes should have no secrets. [Dependency Review](../../devsecops/source-and-repo/) looks at the manifest diff before merge, which is the earlier gate. Grype and Trivy remain the later gate for known vulnerabilities. See [vulnerable dependencies](../vulnerable-dependencies/).

## Detection

- A pull request that changes a lockfile and a workflow that restores it with secrets present
- An ecosystem whose default install runs package scripts, with no ignore-scripts setting in CI
- A dependency-review result that appears only after the restore job has already succeeded
