---
docs_section: "devsecops"
nav_exclude: true
layout: default
title: "Sample DevSecOps Pipeline"
permalink: /devsecops/sample-pipeline/
---

# Sample DevSecOps Pipeline

A push starts `pipeline.yml`. Secret scanning is the first gate. The run then splits three ways: repository hygiene, the pre-build security gates, and the host path that installs and hardens Docker.

The application build follows the pre-build gates. Artifact signing, tests, and binary verification come before the image is built and pushed. Image scanning, the SBOM, image signing, and SLSA provenance join the hardened host path at image verification. Kyverno is the admission gate in front of deploy.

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
    classDef buildsec fill:#1a2a4a,stroke:#5dade2,stroke-width:2px,color:#fff
    classDef reposec fill:#2a1a3a,stroke:#e67e22,stroke-width:2px,color:#fff

    %% Trigger
    Trigger(["pipeline.yml<br/>on: push"]) --> Secret

    %% Stage 0 - Early gates + Repo Security
    Secret["0. Secret Scanning<br/>15s"]:::success

    Secret --> Ansible
    Secret --> PreBuildSec
    Secret --> RepoSecurity

    %% Parallel infrastructure path (top)
    Ansible["9. Ansible + CINC Audit<br/>23m 45s"]:::success
    Ansible --> DockerInstall["9. Docker Install + CI Setup<br/>7m 46s"]:::success
    DockerInstall --> DockerCIS["9. Docker CIS Hardening<br/>2m 40s"]:::success

    %% Repo Security Hygiene (independent / scheduled + PR)
    subgraph RepoSecurity["Repo Security Hygiene"]
        direction TB
        BranchProtect["0. Apply Branch Protection<br/>10s"]:::success
        Scorecard["OpenSSF Scorecard<br/>Repo Security Posture"]:::reposec
        DepReviewEarly["Dependency Review (PR)"]:::sca
    end

    class RepoSecurity group

    %% Pre-Build Security (SCA first, then SAST)
    subgraph PreBuildSec["Pre-Build Security Gates"]
        direction TB
        Grype["1b. Grype SCA<br/>2m 23s"]:::sca
        TrivyFS["1c. Trivy Filesystem SCA<br/>51s"]:::sca
        CodeQL["3. CodeQL Analyze (C#) - SAST<br/>2m 11s"]:::sast
    end

    PreBuildSec --> Build
    PreBuildSec --> BuildSecurity

    %% Main application path
    Build["1. Build<br/>39s"]:::success

    %% Parallel Build Security path
    subgraph BuildSecurity["Build Security (parallel)"]
        direction TB
        HardenRunner["StepSecurity Harden Runner<br/>• Least Privileged GITHUB_TOKEN<br/>• Pinned Dependencies<br/>• Credential exfiltration prevention<br/>• Source tampering detection<br/>• No-sudo job support"]:::buildsec
        Dependabot["Dependabot Version Updates"]:::success
        SecureDocker["Secure Dockerfiles<br/>(digest-pinned)"]:::success
        PreCommit["Pre-Commit Hooks<br/>Code Quality & Security"]:::success
    end

    class BuildSecurity group

    %% Artifact Signing after Build
    Build --> ArtifactSign["1a. Artifact Signing<br/>(JAR / binaries with Cosign)"]:::cosign
    BuildSecurity --> ArtifactSign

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
