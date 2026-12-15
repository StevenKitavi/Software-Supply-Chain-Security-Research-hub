---
layout: default
title: Build Credential Exposure
parent: Threat Analysis
nav_order: 15
permalink: /threats/build-credential-exposure/
---

# Threat: Credentials in the build and in the log

**Version:** 0.2.0  
**Date Added:** 2026-11-11  
**SLSA Threat Category:** D — Use a compromised build platform  
**Source:** August 2025 SLSA risk register

---

## Summary

Two rows. Both are about credentials that leave the secret store and become readable.

| Row | Impact | Likelihood | Inherent | Effectiveness |
|-----|--------|------------|----------|----------------|
| Exposed to the running build | Very high (5) | High (4) | 20 | Not adequate |
| Printed into build logs | High (4) | Moderate (3) | 12 | Satisfactory |

Owner of both: SecOps. The current process stores secrets in GitHub or Jenkins, then injects them into the job. GitHub Actions and Jenkins mask some values in logs. Custom scripts and third-party tools can still print them. The remediations are short-lived tokens, scoped to the operation, with a lifetime on the order of two hours, and log scrubbing that covers credential patterns the platform mask misses.

## What changes if the build is hostile

Anything the job can read, code that the job runs can read. That includes a dependency install and a pull request build. Limiting the lifetime and the scope of the token cuts off the value of a copy. It does not make it safe to hand a long-lived cloud key to an untrusted pull request. That case is [untrusted CI triggers](../untrusted-ci-triggers/).

Masking a log line is not a guarantee. A split token, an encoded token, or a tool that writes its own log file can miss the mask. Prefer not printing secrets, then scrub archived logs.

## Detection

- A secret older than the job that uses it, reused across repositories
- A log line that contains a credential prefix the mask did not catch
- A job that receives a production token and also checks out untrusted code

Committed secrets are the separate [secret management](../secret-management/) row.
