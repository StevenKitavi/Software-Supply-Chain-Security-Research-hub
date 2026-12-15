---
layout: default
title: Artifact Integrity
parent: Threat Analysis
nav_order: 7
permalink: /threats/artifact-integrity/
---

# Threat: Artifact integrity

**Version:** 0.2.0  
**Date Added:** 2026-11-11  
**SLSA Threat Category:** G — Compromise the package registry; H — Use a compromised package  
**Minimum SLSA Level to Mitigate:** Level 2, with signed provenance a consumer can check  
**Severity:** High  
**Source:** August 2025 SLSA risk register

---

## Summary

Without a required signature, provenance, and a check at release, a consumer cannot tell a legitimate artifact from a substitute that carries the same name or tag. The register scores impact High (4) and likelihood High (4), inherent 16. No current process is recorded. Effectiveness is not adequate. The remediation is artifact signing with Cosign.

## What has to be true

A name or a tag is not an integrity check. The statement that matters names the digest, says who built it, and can be checked by someone who does not trust the registry alone. This hub's container-signing notes and the [WebGoat artifact controls](../../devsecops/artifacts/) are that control: keyless Cosign on the digest, an SLSA provenance attestation, and a verify job before deploy.

## Detection

- A release tag with no signature and no provenance attestation
- A signature whose identity is not the expected workflow or identity provider
- A consumer install that resolves a tag rather than a digest

## Related

[artifact-tampering-window](../artifact-tampering-window/) is the gap after the bytes exist and before they are signed. This page is the absence of signing and verification altogether.
