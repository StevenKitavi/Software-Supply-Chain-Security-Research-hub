---
layout: default
title: Third-Party Actions
parent: Threat Analysis
nav_order: 9
permalink: /threats/third-party-actions/
---

# Threat: Third-party Actions

**Version:** 0.2.0  
**Date Added:** 2026-11-11  
**SLSA Threat Category:** D — Use a compromised build platform; E — Use a compromised dependency  
**Severity:** Moderate  
**Source:** August 2025 SLSA risk register

---

## Summary

A GitHub Action is code that runs inside the build and can read what that job can read. A compromised or malicious action can take secrets, change files, or influence the artifact. The register scores impact Moderate (3) and likelihood Moderate (3), inherent 9. The recorded process is a manual review that is not enforced organisation-wide, rated not adequate. The remediation is an organisation rule that actions are pinned to a commit SHA, with the version kept only as a label.

## Why a tag is not a pin

A tag such as `@v1` moves when the publisher moves it. The job then runs different code without a commit in the repository that uses it. A SHA pin changes only when someone updates the workflow. Dependabot can still propose that update as a reviewable pull request.

The WebGoat workflows pin third-party actions to SHAs and leave the version in a trailing comment. See [source and repository controls](../../devsecops/source-and-repo/).

## Detection

- Workflows that reference an action by tag or by branch
- A pin that changed in a pull request without a dependency-review or code-owner check
- Scorecard's pinned-dependencies check failing
