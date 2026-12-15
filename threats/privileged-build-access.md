---
layout: default
title: Privileged Build Access
parent: Threat Analysis
nav_order: 17
permalink: /threats/privileged-build-access/
---

# Threat: Privileged build identity

**Version:** 0.2.0  
**Date Added:** 2026-11-11  
**SLSA Threat Category:** F — Bypass CI/CD policy  
**Severity:** Very high impact, moderate likelihood  
**Source:** August 2025 SLSA risk register

---

## Summary

The identity the build uses can write to the repository, publish a release, or administer the organisation. If that identity is broader than the job, a compromised build can change source or grant itself lasting access. The register scores impact Very high (5) and likelihood Moderate (3), inherent 15. The recorded process gives build accounts repository write for automated commits and releases, and the scope is not minimised, rated not adequate. Owner: SecOps. The remediation is least privilege on every build identity.

## What least privilege means here

A job that only tests needs `contents: read`. A job that pushes an image needs package write, not repository administration. A job that signs needs an OIDC token, not a long-lived personal access token that can edit branch protection. Permissions set on the workflow are the audit trail. A default `permissions: write-all`, or a personal access token stored as a secret and used for everything, is the gap this row describes.

The WebGoat reusable workflows set permissions per job. The verify job can read packages and attestations. It cannot push. See [artifact integrity](../../devsecops/artifacts/).

## Detection

- A workflow with no `permissions` key, inheriting a wide default
- A personal access token used where `GITHUB_TOKEN` or OIDC would do
- A build identity that can change branch protection or invite administrators
