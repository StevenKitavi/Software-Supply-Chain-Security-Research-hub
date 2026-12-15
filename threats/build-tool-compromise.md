---
layout: default
title: Build Tool Compromise
parent: Threat Analysis
nav_order: 10
permalink: /threats/build-tool-compromise/
---

# Threat: Build tool compromise

**Version:** 0.2.0  
**Date Added:** 2026-11-11  
**SLSA Threat Category:** D — Use a compromised build platform  
**Severity:** High impact, low likelihood  
**Source:** August 2025 SLSA risk register

---

## Summary

A compiler, SDK, or base image that is not the one the build thinks it is can change every artifact that tool produces. The register scores impact High (4) and likelihood Low (2), inherent 8. The recorded process is to trust GitHub-hosted runners and official images, with no check inside the pipeline, rated not adequate. The remediation is to verify build tools by checksum.

## Relation to build-system tampering

[Build system tampering](../build-system-tampering/) is the broader case: the runner itself is modified. This row is narrower. The runner may be honest and the tool it downloaded may still be the wrong bytes. Checksums or digest-pinned images make that substitution visible. They do not replace SLSA Level 3 isolation.

## Detection

- A setup action or base image referenced by a floating tag
- A published checksum for the SDK or compiler that does not match the bytes the job used
- A toolchain version that changed between two builds of the same commit
