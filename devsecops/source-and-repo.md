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

Gitleaks checks out full history, so a secret that was committed and later deleted is still in scope. The workflow is stage 0 of the main pipeline.

{% raw %}
```yaml
- name: Checkout (full history)
  uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
  with:
    fetch-depth: 0

- name: Run Gitleaks
  uses: gitleaks/gitleaks-action@e0c47f4f8be36e29cdc102c57e68cb5cbf0e8d1e # v3.0.0
  env:
    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```
{% endraw %}

The same scanner is a local hook, so the developer sees it before the push.

```yaml
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.30.1
    hooks:
      - id: gitleaks
```

## Dependency review

The pull-request workflow diffs manifests and reports known-vulnerable versions added by that change. It blocks the merge only when the check is required.

```yaml
- name: Dependency Review
  uses: actions/dependency-review-action@a1d282b36b6f3519aa1f3fc636f609c47dddb294 # v5.0.0
```

## Dependabot

NuGet in the application project is updated daily. The SDK manifest is weekly and ignores major and minor bumps, so language upgrades stay intentional.

```yaml
- package-ecosystem: nuget
  directory: /WebGoat.NET
  schedule:
    interval: daily

- package-ecosystem: "dotnet-sdk"
  directory: "/"
  schedule:
    interval: "weekly"
    day: "monday"
  ignore:
    - dependency-name: "*"
      update-types:
        - "version-update:semver-major"
        - "version-update:semver-minor"
```

## Branch protection

`protector.yml` is the desired ruleset: no force-push, two reviews including code owners, stale reviews dismissed, and administrators included. `enforce-protection.yml` applies that file when it changes.

```yaml
allowsDeletions: false
allowsForcePushes: false
requiresApprovingReviews: true
requiredApprovingReviewCount: 2
requiresCodeOwnerReviews: true
dismissesStaleReviews: true
isAdminEnforced: true
requiresStatusChecks: true
requiresStrictStatusChecks: true
```

{% raw %}
```yaml
- name: Apply branch protection
  uses: m19c/protector@v1
  with:
    token: ${{ secrets.PROTECTOR_TOKEN }}
```
{% endraw %}

The status-check name in `protector.yml` has to match a real job. A rule that names a check the pipeline never reports does not gate anything.

## OpenSSF Scorecard

Scorecard publishes a SARIF result and, on a public repository, the score that backs the README badge. Checkout does not persist credentials.

```yaml
- name: Run analysis
  uses: ossf/scorecard-action@f49aabe0b5af0936a0987cfb85d86b75731b0186 # v2.4.1
  with:
    results_file: results.sarif
    results_format: sarif
    publish_results: true
```

## Pinned actions

Third-party actions are pinned to a commit SHA. The version tag is only a comment so a reader can see which release that SHA came from. Dependabot can still open an update. A floating tag is not what the job runs.

Pre-commit also runs shellcheck, eslint, trailing-whitespace, and end-of-file checks. Dependabot updates GitHub Actions and Docker daily as well as NuGet. Dependency Review on a pull request is separate from the later Grype and Trivy jobs: those scan the tree after it is already on the branch. Scorecard runs on the default branch, on branch-protection events, and weekly. It is a posture check. It does not replace the scanners in the main pipeline. The branch-protection rules match the [stale approval]({{ '/threats/stale-approval-exploitation/' | relative_url }}) and [branch protection bypass]({{ '/threats/branch-protection-bypass/' | relative_url }}) write-ups.
