---
layout: default
title: Build Isolation
parent: Threat Analysis
nav_order: 13
permalink: /threats/build-isolation/
---

# Threat: Build environment isolation

**Version:** 0.2.0  
**Date Added:** 2026-11-11  
**SLSA Threat Category:** D — Use a compromised build platform  
**Severity:** Moderate impact, low likelihood  
**Source:** August 2025 SLSA risk register

---

## Summary

Jobs that share a machine, a workspace, or a cache can read each other's files and secrets. The register scores impact Moderate (3) and likelihood Low (2), inherent 6. GitHub-hosted ephemeral runners are the recorded control, rated very strong. Owner: SecOps. The remediation is to confirm the same isolation for self-hosted executors such as Jenkins, where a persistent agent is the default unless someone configured otherwise.

## What to verify

On a hosted runner, the job's workspace is destroyed with the VM. On a self-hosted agent, the workspace, tool cache, and credentials can survive the job. Isolation there means a clean workspace, no shared checkout of unrelated repositories, and credentials that are not left on disk. SLSA Level 3 asks for a stronger form of this: the build steps cannot influence the provenance the platform records. See [build system tampering](../build-system-tampering/).

## Detection

- A self-hosted runner label on a job that also receives production secrets
- A workspace or cache restored from a previous unrelated build
- Two repositories configured to use the same long-lived agent
