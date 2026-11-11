---
layout: default
title: Untrusted CI Triggers
parent: Threat Analysis
nav_order: 14
permalink: /threats/untrusted-ci-triggers/
---

# Threat: Untrusted CI triggers

**Version:** 0.2.0  
**Date Added:** 2026-11-11  
**SLSA Threat Category:** F — Bypass CI/CD policy  
**Severity:** Very high impact  
**Source:** August 2025 SLSA risk register  
**Public report:** Wiz CodeBreach (webhook filter bypass)

---

## Summary

Four rows in the register are one trust problem: CI that treats an outsider's code or identity as if it were the maintainer's. All four are rated not adequate. Owner of each row: SecOps.

| Row | Impact | Likelihood | Inherent | Recorded gap |
|-----|--------|------------|----------|----------------|
| Webhook filter bypass | Very high (5) | High (4) | 20 | Filters are reviewed by hand. Patterns are not checked for being unanchored |
| External pull request builds | Very high (5) | High (4) | 20 | Forks and outside contributors trigger builds. Some repos filter on actor ID, unevenly |
| User ID matching | High (4) | Moderate (3) | 12 | The check is a pattern, not an exact ID, and it does not distinguish humans from bots |
| Fork workflows | Very high (5) | High (4) | 20 | Some workflows use `pull_request_target` without a review of what that trigger can see |

## What these rows mean

Code from a fork is untrusted. A workflow that builds it must not receive the repository's secrets. `pull_request_target` is the dangerous variant of that mistake: the workflow runs in the base repository's context, so a checkout of the pull request's code in that job mixes untrusted files with privileged credentials.

Separately, an allow-list that searches for a trusted ID as a substring can accept a different account whose ID merely contains that value. CodeBreach is the public name for that class of filter bug. The register's remediation is to find those filters and require an exact match, including start and end, and to stop automatic builds of external pull requests.

This page does not describe how to construct a matching identity or a workflow that reads secrets. The defensive check is equality against an allow-list, and the absence of secrets on any job that builds untrusted code.

## Remediation from the register

1. Inventory webhook filters and reject unanchored patterns.
2. Turn off automatic builds for forked and other external pull requests.
3. Match actor IDs by exact equality.
4. Inventory every workflow whose trigger is `pull_request_target` and remove secrets from any job that checks out the pull request.

## Detection

- A workflow on `pull_request` or `pull_request_target` whose job has `secrets` and checks out the pull request ref
- An actor or user-id condition written as a search or a regular expression without anchors
- A fork pull request that produced a deployment, a package publish, or a cloud credential use
