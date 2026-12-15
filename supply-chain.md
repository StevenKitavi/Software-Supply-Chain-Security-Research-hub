---
layout: home
title: Overview
nav_order: 1
permalink: /supply-chain/
---

<div class="home-hero">
  <h1>Software Supply Chain <span class="gradient-text">Security</span> Research Hub</h1>
  <p class="home-subtitle">Independent, verifiable research on the SLSA framework, supply chain attack patterns, and practical mitigations — spanning GitHub Actions, GitLab CI/CD, container signing, dependency integrity, and the DevSecOps pipeline around VulnerableWebGoat.NET.</p>
  <div class="home-meta">
    <span>Last updated: <strong>November 2026</strong></span>
    <a href="https://github.com/StevenKitavi/Software-Supply-Chain-Security-Research-hub" class="home-btn">GitHub ↗</a>
  </div>
</div>

<div class="home-cards">

  <div class="home-card" style="border-left-color:#ff2d78">
    <div class="home-card-label" style="color:#ff2d78">Threat Analysis</div>
    <h3><a href="{{ '/threats/' | relative_url }}">SLSA Threats A–H</a></h3>
    <p>Write-ups for each SLSA threat category, plus the August 2025 risk register: scores, the control already in place, and the remediation named for each row.</p>
    <a href="{{ '/threats/' | relative_url }}" class="card-link">Explore threats →</a>
  </div>

  <div class="home-card" style="border-left-color:#fbbf24">
    <div class="home-card-label" style="color:#fbbf24">DevSecOps</div>
    <h3><a href="{{ '/devsecops/' | relative_url }}">Controls on VulnerableWebGoat.NET</a></h3>
    <p>The pipeline added around the WebGoat.NET learning app: Gitleaks, Dependency Review, Grype and Trivy, CodeQL, Syft SBOMs, keyless Cosign, SLSA provenance, and host hardening with Ansible and Docker CIS.</p>
    <a href="{{ '/devsecops/' | relative_url }}" class="card-link">Open DevSecOps →</a>
  </div>

  <div class="home-card" style="border-left-color:#38bdf8">
    <div class="home-card-label" style="color:#38bdf8">Mitigations</div>
    <h3><a href="{{ '/mitigations/' | relative_url }}">Reproducible Hardening Configs</a></h3>
    <p>Branch protection rules, dependency pinning strategies, lockfile enforcement, and container signing — each with tested, copy-paste configurations.</p>
    <a href="{{ '/mitigations/' | relative_url }}" class="card-link">See mitigations →</a>
  </div>

  <div class="home-card" style="border-left-color:#a855f7">
    <div class="home-card-label" style="color:#a855f7">Assessments</div>
    <h3><a href="{{ '/assessments/' | relative_url }}">SLSA Level Analysis</a></h3>
    <p>Platform-by-platform SLSA Level 1–3 compliance analysis for GitHub Actions and GitLab CI/CD, with gap analysis and upgrade paths.</p>
    <a href="{{ '/assessments/' | relative_url }}" class="card-link">Read assessments →</a>
  </div>

  <div class="home-card" style="border-left-color:#c084fc">
    <div class="home-card-label" style="color:#c084fc">Documentation</div>
    <h3><a href="{{ '/docs-hub/' | relative_url }}">Methodology, Threat Model &amp; Glossary</a></h3>
    <p>Research methodology, the full SLSA threat model mapping, glossary of terms, curated references, and SBOM examples.</p>
    <a href="{{ '/docs-hub/' | relative_url }}" class="card-link">Open docs →</a>
  </div>

  <div class="home-card" style="border-left-color:#34d399">
    <div class="home-card-label" style="color:#34d399">Experiments</div>
    <h3><a href="{{ '/experiments/' | relative_url }}">Hands-on Labs</a></h3>
    <p>Runnable pipelines for dependency pinning, container signing with Cosign/Sigstore, and GitLab CI SLSA provenance — clone and try them yourself.</p>
    <a href="{{ '/experiments/' | relative_url }}" class="card-link">Run experiments →</a>
  </div>

</div>

<div class="home-findings">
  <h2>Key Findings</h2>

  <div class="home-finding">
    <div class="home-finding-dot"></div>
    <p><strong>SLSA Level 2 is achievable today on both platforms</strong> — GitLab with <code>RUNNER_GENERATE_ARTIFACTS_METADATA: "true"</code> and GitHub Actions with <code>actions/attest-build-provenance</code>. No additional tooling required beyond a standard runner.</p>
  </div>

  <div class="home-finding">
    <div class="home-finding-dot" style="background:#38bdf8"></div>
    <p><strong>Keyless Sigstore signing eliminates long-lived key management risk.</strong> GitLab's official Cosign template signs images by SHA-256 digest via an ephemeral OIDC-bound certificate recorded in the Rekor public transparency log.</p>
  </div>

  <div class="home-finding">
    <div class="home-finding-dot" style="background:#a855f7"></div>
    <p><strong>Tags are mutable; digests are not.</strong> Signing <code>registry/image:latest</code> provides no tamper evidence — the tag can be repointed. Signing <code>registry/image@sha256:…</code> cryptographically binds the signature to specific bytes.</p>
  </div>

  <div class="home-finding">
    <div class="home-finding-dot" style="background:#fbbf24"></div>
    <p><strong>Dependency confusion (Threat E) remains under-controlled.</strong> Most teams pin versions but not registries. Scoped npm packages, explicit <code>--index-url</code> for pip, and the GitHub Dependency Review Action close the gap.</p>
  </div>

  <div class="home-finding">
    <div class="home-finding-dot" style="background:#34d399"></div>
    <p><strong>Deploy on WebGoat.NET waits on both the image and the host.</strong> The image must be scanned, signed with keyless Cosign, attested with SLSA provenance, and verified. In parallel the host runs OS hardening, a plain Docker install, then a CIS Docker pass. Either path failing stops the deploy job.</p>
  </div>
</div>
