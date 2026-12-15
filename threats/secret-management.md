---
layout: default
title: Secret Management
parent: Threat Analysis
nav_order: 8
permalink: /threats/secret-management/
---

# Threat: Secret management

**Version:** 0.2.0  
**Date Added:** 2026-11-11  
**SLSA Threat Category:** D — Use a compromised build platform  
**Severity:** High  
**Source:** August 2025 SLSA risk register

---

## Summary

A compromised build can read the secrets that the job is allowed to use. The register scores impact High (4) and likelihood Moderate (3), inherent 12. Secrets are already stored in GitHub or Jenkins and scoped to environments, which the register rates satisfactory, and the jobs can still read them while they run. Owner: SecOps. The remediation is automated secret scanning in repositories.

## What the control changes

Scanning finds secrets that were committed. It does not remove a secret from a job that legitimately needs it. Those two problems are different:

- A secret in git history is [the Gitleaks control](../../devsecops/source-and-repo/).
- A secret injected into a running job, or printed in a log, is [build credential exposure](../build-credential-exposure/).

The register's current process already scopes secrets to environments. The gap it records is that scoping still hands the value to the job for the whole run, and that committed secrets are not scanned automatically.

## Detection

- A secret scanner finding on the default branch or in history
- A job `permissions` block or environment that is broader than the steps that use it
- The same credential reused by unrelated repositories
