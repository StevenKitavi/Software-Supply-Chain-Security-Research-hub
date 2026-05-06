#!/usr/bin/env bash
# bulk-pin-python.sh — Generate hash-pinned requirements.txt from requirements.in
#
# Usage:
#   chmod +x bulk-pin-python.sh
#   ./bulk-pin-python.sh [requirements.in]
#
# Prerequisites:
#   pip install pip-tools
#
# Threat addressed: Dependency confusion, hash tampering
# See: mitigations/dependency-pinning.md

set -euo pipefail

INPUT="${1:-requirements.in}"
OUTPUT="${INPUT%.in}.txt"

if [[ ! -f "$INPUT" ]]; then
  echo "ERROR: Input file not found: $INPUT" >&2
  echo "Create a requirements.in with unpinned package names." >&2
  exit 1
fi

if ! command -v pip-compile &>/dev/null; then
  echo "Installing pip-tools..."
  pip install pip-tools
fi

echo "Compiling $INPUT -> $OUTPUT with integrity hashes..."
pip-compile \
  --generate-hashes \
  --allow-unsafe \
  --resolver=backtracking \
  "$INPUT" \
  -o "$OUTPUT"

echo ""
echo "Generated: $OUTPUT"
echo "Packages with hashes:"
grep -c "sha256:" "$OUTPUT" || true

echo ""
echo "To install with hash verification:"
echo "  pip install --require-hashes -r $OUTPUT"
