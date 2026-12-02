---
layout: default
title: DevSecOps
nav_order: 3
has_children: true
permalink: /devsecops/
---

# DevSecOps controls

These pages introduce the defensive controls added around [VulnerableWebGoat.NET](https://github.com/StevenKitavi/VulnerableWebGoat.NET). The application itself is an OWASP learning target. The controls live in GitHub Actions, Dependabot, pre-commit, and Ansible, and they are the subject of this section.

The pipeline treats the app as an untrusted workload. A change is scanned before it is built, the image is scanned and attested before it is trusted, and the host is hardened before deploy is allowed to finish.

# DevSecOps Pipeline

```mermaid
flowchart LR
    %% Styling
    classDef success fill:#1a3a2a,stroke:#2ecc71,stroke-width:2px,color:#fff
    classDef parallel fill:#1e2a3a,stroke:#3498db,stroke-width:1px,color:#fff
    classDef group fill:#16213e,stroke:#0f3460,stroke-width:2px,color:#e0e0e0
    classDef kyverno fill:#2c1a3a,stroke:#9b59b6,stroke-width:2px,color:#fff
    classDef cosign fill:#1a2a3a,stroke:#f1c40f,stroke-width:2px,color:#fff
    classDef sast fill:#3a1a1a,stroke:#e74c3c,stroke-width:2px,color:#fff
    classDef sca fill:#1a3a3a,stroke:#1abc9c,stroke-width:2px,color:#fff

    %% Trigger
    Trigger(["pipeline.yml<br/>on: push"]) --> Secret

    %% Stage 0 - Early gates
    Secret["0. Secret Scanning<br/>15s"]:::success

    Secret --> Ansible
    Secret --> PreBuildSec
    Secret --> BranchProtect

    %% Parallel infrastructure path (top)
    Ansible["9. Ansible + CINC Audit<br/>23m 45s"]:::success
    Ansible --> DockerInstall["9. Docker Install + CI Setup<br/>7m 46s"]:::success
    DockerInstall --> DockerCIS["9. Docker CIS Hardening<br/>2m 40s"]:::success

    BranchProtect["0. Apply Branch Protection<br/>10s"]:::success

    %% Pre-Build Security (SCA first, then SAST)
    subgraph PreBuildSec["Pre-Build Security Gates"]
        direction TB
        Grype["1b. Grype SCA<br/>2m 23s"]:::sca
        TrivyFS["1c. Trivy Filesystem SCA<br/>51s"]:::sca
        CodeQL["3. CodeQL Analyze (C#) - SAST<br/>2m 11s"]:::sast
    end

    PreBuildSec --> Build

    %% Main application path
    Build["1. Build<br/>39s"]:::success

    %% Artifact Signing after Build
    Build --> ArtifactSign["1a. Artifact Signing<br/>(JAR / binaries with Cosign)"]:::cosign

    ArtifactSign --> Test["2. Test<br/>42s"]:::success

    %% Binary Artifact Verification before Build & Push
    Test --> ArtifactVerify["3b. Application Binary<br/>Artifact Verification<br/>(Cosign)"]:::cosign

    ArtifactVerify --> BuildPush["4. Build & Push Image<br/>1m 3s"]:::success

    %% Post-image security
    BuildPush --> TrivyImg["5. Trivy Image Scan<br/>1m 26s"]:::success
    BuildPush --> Syft["5b. Syft → Generate SBOM<br/>39s"]:::success
    BuildPush --> Sign["6. Sign Image (keyless)<br/>18s"]:::success
    BuildPush --> SLSA["7. Generate SLSA Provenance<br/>20s"]:::success

    %% Convergence to Image Verification
    DockerCIS --> Verify
    TrivyImg --> Verify
    Syft --> Verify
    Sign --> Verify
    SLSA --> Verify

    Verify["8. Image Verification<br/>18s"]:::success

    %% Kyverno Deployment Gateway (right before Deploy)
    Verify --> Kyverno

    subgraph Kyverno["Kyverno Security Gateway<br/>(Deployment Admission Gate)"]
        direction TB
        K1["• Image signature & attestation verification (Cosign)"]
        K2["• Require resource requests/limits"]
        K3["• Disallow privileged / root containers"]
        K4["• Enforce Pod Security Standards (restricted)"]
        K5["• Block :latest tags & untrusted registries"]
        K6["• Require non-root + readOnlyRootFilesystem"]
        K7["• NetworkPolicy / Ingress restrictions"]
        K8["• Mandatory labels & securityContext"]
    end

    class Kyverno kyverno

    Kyverno --> Deploy["9. Deploy<br/>10s"]:::success

    %% Visual grouping
    class PreBuildSec group
```

## Where to start

| Page | What it covers |
|------|----------------|
| [Pipeline](pipeline/) | Stage order in `Main Pipeline`, from secrets through deploy |
| [Source and repository](source-and-repo/) | Gitleaks, pre-commit, Dependency Review, branch protection, Dependabot, Scorecard |
| [Scanning](scanning/) | Grype, Trivy filesystem and image scans, CodeQL |
| [Artifact integrity](artifacts/) | Syft SBOMs, keyless Cosign, SLSA provenance, verification |
| [Infrastructure](infrastructure/) | OS hardening, Fail2ban, Docker CIS, Active Directory GPO |

## Control map

| Layer | Control | Workflow or config |
|-------|---------|--------------------|
| Runner | Egress audit on every job | `step-security/harden-runner` |
| Secrets | History and working-tree secret scan | `gitleaks.yml`, `.pre-commit-config.yaml` |
| Source | Required reviews, stale-review dismissal, admin enforcement | `.github/protector.yml` |
| Dependencies | PR diff of known-vulnerable packages | `dependency-review.yml` |
| Dependencies | Scheduled version updates | `.github/dependabot.yml` |
| Build | .NET restore, build, and test on 8 and 9 | `pipeline.yml`, `dotnet.yml` |
| SCA | Filesystem vulnerability scan | `grype.yml`, `trivy-sca.yml` |
| SAST | CodeQL for the .NET codebase | `codeql.yml` |
| Image | Container vulnerability scan after push | `trivy.yml` |
| SBOM | Syft plus an SBOM attestation | `syft.yml` |
| Signing | Keyless Cosign on the image digest | `cosign.yml` |
| Provenance | SLSA build provenance pushed to GHCR | `slsa.yml` |
| Admission | Cosign and `gh attestation verify` before deploy | stage 8 in `pipeline.yml` |
| Host | Fail2ban and dev-sec OS hardening | `infrastructure-hardening.yml` |
| Runtime | Docker install, then CIS daemon hardening and InSpec | `docker-install.yml`, `docker-cis-harden.yml` |
| Posture | OpenSSF Scorecard on a schedule | `scorecard.yml` |

Source repository: [StevenKitavi/VulnerableWebGoat.NET](https://github.com/StevenKitavi/VulnerableWebGoat.NET).
