---
layout: default
title: SBOM Examples
parent: Documentation
nav_order: 5
permalink: /docs-hub/sbom-examples/
---

# SBOM Examples and Generation Guide

**Version:** 0.1.0  
**Date:** 2026-05-06  
**Formats Covered:** CycloneDX v1.6, SPDX 2.3  
**Tools:** Syft, Trivy, CycloneDX CLI

---

## What is an SBOM?

A Software Bill of Materials (SBOM) is a machine-readable inventory of all software components,
libraries, and their metadata in a software artifact or application. SBOMs are required by:
- US Executive Order 14028 (May 2021)
- CISA guidance on software transparency
- FDA medical device software guidance
- EU Cyber Resilience Act (CRA)

An SBOM answers: "What software is in this artifact, where did it come from, and what version is it?"

---

## SBOM Formats

| Format | Maintainer | License | Primary Use |
|--------|-----------|---------|-------------|
| CycloneDX | OWASP | Apache 2.0 | Security-focused, supports VEX, attestations |
| SPDX | Linux Foundation | CC0 | Compliance-focused, ISO standard (ISO 5962:2021) |

Both formats are accepted by the US government and major tooling. CycloneDX is generally
preferred for security use cases; SPDX for license compliance.

---

## Generating an SBOM with Syft

[Syft](https://github.com/anchore/syft) is an open-source SBOM generator from Anchore.
It supports containers, directories, and common package ecosystems.

### Install Syft

```bash
# macOS
brew install syft

# Linux (curl install)
curl -sSfL https://raw.githubusercontent.com/anchore/syft/main/install.sh | sh -s -- -b /usr/local/bin
```

### Generate CycloneDX SBOM for a Container Image

```bash
# Generate CycloneDX JSON SBOM for a container
syft ghcr.io/your-org/your-app:latest -o cyclonedx-json > sbom.cdx.json

# Generate SPDX JSON SBOM
syft ghcr.io/your-org/your-app:latest -o spdx-json > sbom.spdx.json

# Generate for a local directory (source scan)
syft dir:./src -o cyclonedx-json > sbom-source.cdx.json
```

### Generate SBOM for a Python Project

```bash
syft dir:. --scope all-layers -o cyclonedx-json > sbom.cdx.json
```

---

## CycloneDX SBOM Example (abbreviated)

```json
{
  "bomFormat": "CycloneDX",
  "specVersion": "1.6",
  "serialNumber": "urn:uuid:3e671687-395b-41f5-a30f-a58921a69b79",
  "version": 1,
  "metadata": {
    "timestamp": "2026-05-06T10:00:00Z",
    "tools": [
      {
        "vendor": "anchore",
        "name": "syft",
        "version": "1.4.1"
      }
    ],
    "component": {
      "type": "application",
      "name": "your-app",
      "version": "1.0.0",
      "purl": "pkg:oci/your-app@sha256:abc123..."
    }
  },
  "components": [
    {
      "type": "library",
      "name": "express",
      "version": "4.18.2",
      "purl": "pkg:npm/express@4.18.2",
      "licenses": [
        { "license": { "id": "MIT" } }
      ],
      "hashes": [
        {
          "alg": "SHA-256",
          "content": "3e671687395b41f5a30fa58921a69b79..."
        }
      ]
    },
    {
      "type": "library",
      "name": "lodash",
      "version": "4.17.21",
      "purl": "pkg:npm/lodash@4.17.21",
      "licenses": [
        { "license": { "id": "MIT" } }
      ]
    }
  ]
}
```

---

## SPDX SBOM Example (abbreviated)

```
SPDXVersion: SPDX-2.3
DataLicense: CC0-1.0
SPDXID: SPDXRef-DOCUMENT
DocumentName: your-app-1.0.0
DocumentNamespace: https://your-org.com/sbom/your-app-1.0.0

PackageName: express
SPDXID: SPDXRef-Package-express
PackageVersion: 4.18.2
PackageDownloadLocation: https://registry.npmjs.org/express/-/express-4.18.2.tgz
FilesAnalyzed: false
PackageChecksum: SHA256: 3e671687...
PackageLicenseConcluded: MIT
PackageLicenseDeclared: MIT
PackageCopyrightText: NOASSERTION

Relationship: SPDXRef-DOCUMENT DESCRIBES SPDXRef-Package-express
```

---

## Scan SBOM for Vulnerabilities with Grype

```bash
# Install Grype
brew install grype   # macOS

# Scan a container image directly, fast

grype ghcr.io/your-org/your-app:latest

# Scan from an SBOM (faster, offline capable)
grype sbom:./sbom.cdx.json

# Output as JSON for CI integration
grype sbom:./sbom.cdx.json -o json > vulnerability-report.json

# Fail CI if HIGH or CRITICAL vulnerabilities found
grype sbom:./sbom.cdx.json --fail-on high
```

---

## GitHub Actions: SBOM Generation in CI

```yaml
# .github/workflows/sbom.yml
name: Generate and Attest SBOM

on:
  push:
    branches: [main]

permissions:
  contents: read
  id-token: write
  attestations: write

jobs:
  sbom:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683  # v4.2.2

      - name: Install Syft
        uses: anchore/sbom-action/download-syft@ab5d7b5f48981941c4c5d6bf33aeb98fe3bae38c  # v0.17.9

      - name: Generate CycloneDX SBOM
        run: syft dir:. -o cyclonedx-json > sbom.cdx.json

      - name: Scan SBOM for vulnerabilities
        uses: anchore/scan-action@3343887d815d7b07465f6fdcd395bd66508d486a  # v4.6.4
        with:
          sbom: sbom.cdx.json
          fail-build: false   # Set to true to enforce
          severity-cutoff: high

      - name: Attest SBOM
        uses: actions/attest-sbom@f19ab44411e02574a74181cec8eb584319d0f779  # v2.1.0
        with:
          subject-path: dist/
          sbom-path: sbom.cdx.json

      - name: Upload SBOM as artifact
        uses: actions/upload-artifact@v4
        with:
          name: sbom
          path: sbom.cdx.json
```

---

## GitLab CI: SBOM Generation

```yaml
# .gitlab-ci.yml
generate-sbom:
  stage: build
  image: anchore/syft:latest
  script:
    - syft dir:. -o cyclonedx-json > sbom.cdx.json
    - syft dir:. -o spdx-json > sbom.spdx.json
  artifacts:
    paths:
      - sbom.cdx.json
      - sbom.spdx.json
    expire_in: 90 days
  # Optional: scan for vulnerabilities
  after_script:
    - grype sbom:./sbom.cdx.json --fail-on high || echo "Vulnerability scan failed"
```

---

## References

1. CycloneDX — [Specification](https://cyclonedx.org/specification/overview/)
2. SPDX — [Specification](https://spdx.dev/specifications/)
3. Syft — [GitHub](https://github.com/anchore/syft)
4. Grype — [GitHub](https://github.com/anchore/grype)
5. CISA — [SBOM at a Glance](https://www.cisa.gov/sbom)
6. NTIA — [SBOM Minimum Elements](https://www.ntia.doc.gov/report/2021/minimum-elements-software-bill-materials-sbom)
7. GitHub — [actions/attest-sbom](https://github.com/actions/attest-sbom)
