---
layout: default
title: Insider Threat
parent: Threat Analysis
nav_order: 11
permalink: /threats/insider-threat/
---

# Threat: Insider with commit rights

**Version:** 0.2.0  
**Date Added:** 2026-11-11  
**SLSA Threat Category:** A — Submit an unauthorized change  
**Severity:** Moderate impact, low likelihood  
**Source:** August 2025 SLSA risk register

---

## Summary

A trusted developer can change the system on purpose. The register scores impact Moderate (3) and likelihood Low (2), inherent 6. Recorded controls are background checks, mandatory code review, and access logging, rated satisfactory. The remediation is to add automated review, specifically SAST, on top of the human review.

## What review does and does not do

Two-party review raises the number of people who must cooperate or be fooled. It does not detect a change that looks ordinary. SAST and secret scanning are the automation the register asks for. They sit beside review. They do not replace a second person. On the WebGoat pipeline that automation is CodeQL plus the secret and dependency scans, and the image still cannot be published until those jobs finish.

This is distinct from [multi-role manipulation](../multi-role-manipulation/), where one person holds enough roles that the second person never has to exist.
