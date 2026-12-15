---
layout: default
title: Artifact Tampering Window
parent: Threat Analysis
nav_order: 18
permalink: /threats/artifact-tampering-window/
---

# Threat: Tampering between build and signature

**Version:** 0.2.0  
**Date Added:** 2026-11-11  
**SLSA Threat Category:** D — Use a compromised build platform  
**Severity:** Very high impact, moderate likelihood  
**Source:** August 2025 SLSA risk register

---

## Summary

An artifact can be changed after it is built and before it is signed. The signature then covers the substituted bytes, and consumers who only check the signature accept them. The register scores impact Very high (5) and likelihood Moderate (3), inherent 15. Artifacts are generated and signed, rated not adequate, because of the gap and because integrity is not checked continuously. Owner: SecOps. The remediation is to build, sign, and publish as one operation, with no unsigned copy sitting in between.

## What the WebGoat pipeline does

The image is pushed, then signed and attested in later jobs, then verified before deploy. That closes the gap for anyone who only trusts a verified digest. It does not make the unsigned tag safe during the jobs in between. The register's point stands: the bytes that get signed must be the bytes that were just built, identified by digest, and deploy must refuse an image that fails verification. See [artifact controls](../../devsecops/artifacts/) and [artifact integrity](../artifact-integrity/).

A provenance statement produced by the same trusted platform, rather than by a later step the build can influence, is the SLSA Level 3 version of closing this window. See [build system tampering](../build-system-tampering/).

## Detection

- A tag that moves between the build job and the sign job
- A signature whose subject is a tag rather than a digest
- A deploy that does not depend on the verify job
