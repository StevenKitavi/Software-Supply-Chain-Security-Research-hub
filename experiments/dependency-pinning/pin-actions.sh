#!/usr/bin/env bash
# pin-actions.sh — Pins all mutable GitHub Actions tags to exact commit SHAs
# 
# Usage:
#   chmod +x pin-actions.sh
#   ./pin-actions.sh [workflow-dir]
#
# Prerequisites:
#   - gh CLI installed and authenticated (gh auth login)
#   - GNU sed (macOS: brew install gnu-sed, then use gsed)
#
# Threat addressed: Branch/tag redirection on third-party actions
# See: mitigations/dependency-pinning.md

set -euo pipefail

WORKFLOW_DIR="${1:-.github/workflows}"

if [[ ! -d "$WORKFLOW_DIR" ]]; then
  echo "ERROR: Workflow directory not found: $WORKFLOW_DIR" >&2
  exit 1
fi

if ! command -v gh &>/dev/null; then
  echo "ERROR: gh CLI not found. Install from https://cli.github.com/" >&2
  exit 1
fi

# macOS compatibility: use gsed if available
SED_CMD="sed"
if command -v gsed &>/dev/null; then
  SED_CMD="gsed"
fi

PINNED=0
SKIPPED=0
FAILED=0

for file in "$WORKFLOW_DIR"/*.yml "$WORKFLOW_DIR"/*.yaml; do
  [[ -f "$file" ]] || continue
  echo "Processing: $file"

  # Extract all 'uses: owner/action@ref' lines
  while IFS= read -r use_line; do
    action=$(echo "$use_line" | sed 's/uses: //' | cut -d@ -f1)
    tag=$(echo "$use_line" | cut -d@ -f2 | cut -d' ' -f1)  # strip inline comments

    # Skip if already pinned to a SHA (40 hex chars)
    if [[ ${#tag} -eq 40 ]] && [[ "$tag" =~ ^[0-9a-f]+$ ]]; then
      echo "  SKIP (already pinned): $action@${tag:0:7}..."
      ((SKIPPED++))
      continue
    fi

    # Try tag first, then branch
    sha=$(gh api "repos/$action/git/ref/tags/$tag" --jq '.object.sha' 2>/dev/null || \
          gh api "repos/$action/git/ref/heads/$tag" --jq '.object.sha' 2>/dev/null || \
          echo "")

    # If it's a tag object (not commit), get the pointed-to commit SHA
    if [[ -n "$sha" ]]; then
      obj_type=$(gh api "repos/$action/git/ref/tags/$tag" --jq '.object.type' 2>/dev/null || echo "commit")
      if [[ "$obj_type" == "tag" ]]; then
        sha=$(gh api "repos/$action/git/tags/$sha" --jq '.object.sha' 2>/dev/null || echo "$sha")
      fi
    fi

    if [[ -n "$sha" ]]; then
      echo "  PIN: $action@$tag -> $sha"
      $SED_CMD -i "s|$action@${tag}|$action@$sha  # $tag|g" "$file"
      ((PINNED++))
    else
      echo "  WARN: Could not resolve SHA for $action@$tag" >&2
      ((FAILED++))
    fi
  done < <(grep -oE 'uses: [a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+@[a-zA-Z0-9._-]+' "$file" 2>/dev/null || true)

done

echo ""
echo "Summary: $PINNED pinned, $SKIPPED already pinned, $FAILED failed"
