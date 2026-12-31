#!/bin/bash
# Fails if files meant for the repository contain something that looks like personal data or a secret.
set -uo pipefail
cd "$(dirname "$0")/.."
bad=0
look() {
  local found
  found=$(git ls-files -z --cached --others --exclude-standard -- ':!scripts/check-privacy.sh' ':!THIRD-PARTY-NOTICES.md' | xargs -0 grep -nEI "$2" 2>/dev/null)
  [ -z "$found" ] || { echo "$1"; echo "$found"; bad=1; }
}
[ -n "$(git ls-files --cached --others --exclude-standard | head -1)" ] || { echo "Run this inside the git repository."; exit 1; }
look "Email address:" '[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}'
look "Home folder path:" '/(Users|home)/[a-z]'
look "Key or token:" 'BEGIN [A-Z ]*PRIVATE KEY|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|AKIA[A-Z0-9]{16}'
[ "$bad" = 0 ] && echo "No personal data or secrets found."
exit "$bad"
