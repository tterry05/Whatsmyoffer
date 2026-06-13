#!/usr/bin/env bash
# scripts/check-security-env.sh
set -euo pipefail

# Check for NEXT_PUBLIC_ vars that might leak service role keys
if grep -rq 'NEXT_PUBLIC_.*SERVICE_ROLE' --include='*.ts' --include='*.tsx' --include='*.js' --include='*.json' --include='*.env*' --include='*.md' . 2>/dev/null; then
  echo "FAIL: Found NEXT_PUBLIC_*SERVICE_ROLE* in repo"
  exit 1
fi

echo "OK: security env checks passed"
