---
layout: default
title: GitLab SLSA Compliance
parent: Assessments
nav_order: 2
permalink: /assessments/gitlab-slsa-compliance/
---

# Assessment: GitLab CI/CD — SLSA Compliance Walkthrough

**Version:** 0.1.0  
**Date Added:** 2026-05-06  
**Platform:** GitLab.com (SaaS) and self-managed GitLab 18.3+  
**Sources:** GitLab Documentation, attached research materials, SLSA v1.2 specification

---

## Overview

GitLab supports SLSA Level 1, Level 2, and experimental Level 3 compliance. This assessment
documents the specific configuration required for each level, the verification process, and
current limitations based on the GitLab 18.x documentation.

---

## GitLab SLSA Level 1 — Basic Provenance

### How It Works
GitLab Runner can automatically generate a provenance metadata file alongside any build artifact.
The provenance records: builder identity, source URI + commit SHA, pipeline parameters, and
output artifact digests.

### Configuration

```yaml
# .gitlab-ci.yml
build:
  stage: build
  variables:
    RUNNER_GENERATE_ARTIFACTS_METADATA: "true"
  script:
    - make build
  artifacts:
    paths:
      - dist/
```

### Output
The pipeline produces two files in the artifact zip:
1. `dist/output-file` — the actual artifact
2. `artifacts-metadata.json` — SLSA provenance predicate (JSON-LD format)

### Sample Provenance (abbreviated)
```json
{
  "_type": "https://in-toto.io/Statement/v0.1",
  "subject": [
    {
      "name": "output-file",
      "digest": { "sha256": "abc123..." }
    }
  ],
  "predicateType": "https://slsa.dev/provenance/v1",
  "predicate": {
    "buildDefinition": {
      "buildType": "https://gitlab.com/gitlab-org/gitlab-runner/-/blob/main/PROVENANCE.md",
      "externalParameters": {
        "source": "https://gitlab.com/org/project",
        "ref": "refs/heads/main",
        "jobId": "12345678"
      },
      "resolvedDependencies": [
        { "uri": "git+https://gitlab.com/org/project@refs/heads/main",
          "digest": { "gitCommit": "deadbeef..." } }
      ]
    },
    "runDetails": {
      "builder": { "id": "https://gitlab.com/gitlab-org/gitlab-runner" },
      "metadata": {
        "invocationId": "https://gitlab.com/org/project/-/jobs/12345678",
        "startedOn": "2026-05-06T10:00:00Z",
        "finishedOn": "2026-05-06T10:05:00Z"
      }
    }
  }
}
```

---

## GitLab SLSA Level 2 — Signed Provenance

### How It Works
Level 2 requires the provenance to be signed by the build platform. GitLab Runner signs the
provenance metadata using a key managed by GitLab infrastructure — not by the user's job.

### Configuration

Same as Level 1. GitLab's signed provenance is produced by:

1. Setting `RUNNER_GENERATE_ARTIFACTS_METADATA: "true"`
2. Using GitLab.com shared runners (these are the "hosted build platform")

The GitLab Runner signs the provenance using its signing key before the artifact is uploaded.
The signature is embedded in or alongside the `artifacts-metadata.json`.

### Signing via GitLab SLSA CI/CD Component (Level 2+)

For additional signing and Verification Summary Attestation (VSA) generation:

```yaml
include:
  - component: gitlab.com/components/slsa/sign@~latest

build:
  stage: build
  script:
    - make build
  artifacts:
    paths:
      - dist/
```

See: [SLSA CI/CD Component](https://gitlab.com/explore/catalog/components/slsa)

---

## GitLab SLSA Level 3 — Experimental (GitLab 18.3+)

### Prerequisites
Per the GitLab documentation (attached):
1. Project must be **public** (enforced to prevent accidental Rekor disclosure)
2. Build must use the **`build` stage
3. `slsa_provenance_statement` feature flag must be enabled for the project

### Configuration for Artifact Attestation

```yaml
# .gitlab-ci.yml
build-job:
  stage: build                         # REQUIRED: must be 'build' stage
  variables:
    ATTEST_BUILD_ARTIFACTS: "true"     # Enable Level 3 artifact attestation
  script:
    - echo "Hello, $GITLAB_USER_LOGIN!"
    - echo "Hello, $GITLAB_USER_LOGIN!" > test.txt
  artifacts:
    paths:
      - test.txt
  # Artifact limit: 100 MB maximum
```

### Configuration for Container Attestation

```yaml
# .gitlab-ci.yml
build-dockerhub:
  stage: build                         # REQUIRED: must be 'build' stage
  variables:
    ATTEST_CONTAINER_IMAGES: "true"   # Enable container attestation
    CI_REGISTRY: docker.io
    DOCKER_IMAGE_NAME: user/project:stable
  script:
    - echo $DOCKER_REGISTRY_PASSWORD | docker login $CI_REGISTRY -u $DOCKER_REGISTRY_USER --password-stdin
    - docker build -t $DOCKER_IMAGE_NAME .
    - docker push $DOCKER_IMAGE_NAME
    - IMAGE_DIGEST="$(docker inspect --format='{{index .Id}}' "$DOCKER_IMAGE_NAME")"
    - echo "IMAGE_DIGEST=$IMAGE_DIGEST" >> build.env
  artifacts:
    reports:
      dotenv: build.env
```

### Viewing Attestations

After a successful build:
1. Navigate to **Build → Attestations** in the GitLab project sidebar
2. Attestations are also accessible via the [GitLab Attestations API](https://docs.gitlab.com/ee/api/attestations.html)

### Verification via glab CLI

```bash
# Successful verification
glab attestation verify ~/artifact-file -p org/project-name
# Output: Artifact provenance successfully verified. Signatures confirm artifact was attested by org/project-name

# Failed verification
glab attestation verify ~/artifact-file -p org/project-name
# Output: ERROR — Unable to find a provenance statement for [hash]
```

---

## Level 3 Architecture: Why It Is Harder to Tamper With

The key differentiator between Level 2 and Level 3 in GitLab's implementation:

```
Level 2 (Runner-signed):
  User Job Container ──► Runner Agent ──► Signs with runner key ──► Uploads attestation
  [User build steps have access to same process space as runner agent]

Level 3 (Control Plane-signed):
  User Job Container  ─────────────────────────────────────► Artifact output
                             │
  Separate Attestation ──────┘─► Computes digest independently
  Service (isolated)            ► Signs with key NOT accessible to user job
                                ► Publishes to Rekor transparency log
```

---

## Compliance Gap Analysis

| SLSA Requirement | GitLab L1 | GitLab L2 | GitLab L3 (Exp.) |
|------------------|-----------|-----------|-----------------|
| Provenance generated | ✅ | ✅ | ✅ |
| Provenance signed | ❌ | ✅ | ✅ |
| Hosted platform | ✅ (shared runners) | ✅ | ✅ |
| Isolated build | ❌ | ❌ | ✅ |
| Control plane provenance | ❌ | ❌ | ✅ |
| Secret isolation | ❌ | ❌ | ✅ |
| Rekor transparency | ❌ | ⚠️ (via component) | ✅ |

---

## Known Limitations (as of GitLab 18.3)

1. **Level 3 is experimental** — not production-ready; API/config may change
2. **Public project requirement** — private projects cannot use Level 3 (Rekor transparency log is public)
3. **Artifact size limit** — 100 MB maximum for Level 3 artifact attestation
4. **Feature flag dependency** — must be enabled per-project by GitLab admin or GitLab.com team
5. **`build` stage requirement** — attestation only works in jobs assigned to the `build` stage

---

## References

1. GitLab — [SLSA Level 3 Provenance (Experimental)](https://docs.gitlab.com/ee/ci/runners/provenance/)
2. GitLab — [SLSA Overview](https://docs.gitlab.com/ee/user/application_security/policies/slsa/)
3. GitLab — [Configure Runners: Artifact Provenance Metadata](https://docs.gitlab.com/ee/ci/runners/configure_runners.html#artifact-provenance-metadata)
4. GitLab — [SLSA CI/CD Component](https://gitlab.com/explore/catalog/components/slsa)
5. GitLab — [Attestations API](https://docs.gitlab.com/ee/api/attestations.html)
6. SLSA — [Build Track Requirements v1.2](https://slsa.dev/spec/v1.2/build-requirements)
