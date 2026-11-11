---
layout: default
title: Source and repository
parent: DevSecOps
nav_order: 2
permalink: /devsecops/source-and-repo/
---

# Source and repository controls

These controls run before or beside the build. They limit what can land on the default branch and what secrets or vulnerable dependencies can ride in with a change.

## Secret scanning

Stage 0 calls `gitleaks.yml` and must succeed before build or infrastructure jobs start. The same scanner is also a pre-commit hook (Gitleaks v8.30.1) in `.pre-commit-config.yaml`, next to shellcheck, eslint, trailing-whitespace, and end-of-file checks. The hook catches a secret on the developer machine. The workflow catches one that was committed anyway, including history checked out with full fetch depth.

## Dependency review

`dependency-review.yml` runs on pull requests. It diffs dependency manifests and reports known-vulnerable versions introduced by the change. When the check is required, that pull request cannot merge. This is separate from the later Grype and Trivy scans, which look at the tree after it is already on the branch.

## Dependabot

`.github/dependabot.yml` opens update pull requests for four ecosystems:

| Ecosystem | Path | Cadence |
|-----------|------|---------|
| NuGet | `WebGoat.NET/` | daily |
| .NET SDK | repository root | weekly, patch only |
| GitHub Actions | repository root | daily |
| Docker | repository root | daily |

SDK updates ignore major and minor bumps so the language version moves only on patch. Actions and Docker base images move daily because those are the usual place a pinned digest or action tag goes stale.

## Branch protection

`.github/protector.yml` is applied by `enforce-protection.yml` through `m19c/protector`. The intended rules:

- no force-push and no branch deletion
- two approving reviews, including code owners
- stale reviews dismissed when new commits arrive
- rules enforced for administrators
- required status checks must be strict (branch up to date)
- linear history

That directly matches the stale-approval and branch-protection threats already documented in this hub. The status-check context in the file has to match the real job name or the rule protects nothing.

## OpenSSF Scorecard

`scorecard.yml` runs on the default branch, on branch-protection events, and weekly. It publishes a SARIF result to code scanning. The README badge points at the public Scorecard viewer for this repository. Scorecard is a posture check (branch protection, maintenance, pinned dependencies, dangerous workflows). It does not replace the scanners in the main pipeline.

## Pinned actions

Workflows pin third-party actions to a commit SHA and keep the version in a trailing comment. Dependabot can still propose updates. A tag such as `@v1` is not what the pipeline runs.
