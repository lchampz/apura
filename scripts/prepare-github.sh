#!/usr/bin/env bash
# prepare-github.sh — Apura hackathon repo bootstrap (no push until remote is set)
#
# Usage:
#   ./scripts/prepare-github.sh
#   ./scripts/prepare-github.sh --check-only
#
# Does NOT push. Set GITHUB_REPO_URL before running with --push (explicit opt-in).

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

CHECK_ONLY=false
DO_PUSH=false

for arg in "$@"; do
  case "$arg" in
    --check-only) CHECK_ONLY=true ;;
    --push) DO_PUSH=true ;;
    -h|--help)
      sed -n '2,8p' "$0"
      exit 0
      ;;
    *)
      echo "Unknown option: $arg (try --help)" >&2
      exit 1
      ;;
  esac
done

echo "== Apura — GitHub preparation =="
echo "Repo root: $ROOT"
echo

# --- 1. Local quality gate ---
echo ">> Quality gate (npm test && npm run eval -- --holdout)"
if [[ "$CHECK_ONLY" == true ]]; then
  npm test
  npm run eval -- --holdout
  echo ">> Check-only: gate passed."
  exit 0
fi

npm test
npm run eval -- --holdout
echo

# --- 2. Submodule URL template ---
VAULT_URL_TEMPLATE="${VAULT_URL:-https://github.com/YOUR_USER/apura-vault.git}"
SOLUTION_URL_TEMPLATE="${GITHUB_REPO_URL:-https://github.com/YOUR_USER/apura.git}"

echo ">> Submodule template (edit before public publish)"
echo "   Solution repo:  $SOLUTION_URL_TEMPLATE"
echo "   Obsidian vault: $VAULT_URL_TEMPLATE"
echo
echo "   After vault is on GitHub, point .gitmodules:"
echo "     [submodule \"docs\"]"
echo "       path = docs"
echo "       url = $VAULT_URL_TEMPLATE"
echo
echo "   Then:"
echo "     git submodule sync --recursive"
echo "     git submodule update --init --recursive"
echo

# --- 3. Init remote (instructions only) ---
if git remote get-url origin &>/dev/null; then
  echo ">> Remote 'origin' already set: $(git remote get-url origin)"
else
  echo ">> No 'origin' remote. To create (do not run until repos exist on GitHub):"
  echo
  echo "   # Solution repo"
  echo "   gh repo create YOUR_USER/apura --public --source=. --remote=origin"
  echo "   # or:"
  echo "   git remote add origin $SOLUTION_URL_TEMPLATE"
  echo
  echo "   # Obsidian vault (separate repo)"
  echo "   cd docs"
  echo "   gh repo create YOUR_USER/apura-vault --public --source=. --remote=origin"
  echo "   cd .."
  echo
fi

# --- 4. GitHub Pages enable steps ---
echo ">> GitHub Pages (after first push to main)"
echo "   1. Push solution repo to GitHub (only when origin is configured):"
echo "        git push -u origin main"
echo "   2. Repository → Settings → Pages"
echo "   3. Build and deployment → Source: **GitHub Actions**"
echo "   4. Workflow already in repo: .github/workflows/pages.yml"
echo "   5. On push to main, Actions deploys site/ →"
echo "        https://YOUR_USER.github.io/apura/"
echo "   6. Update README.md and SUBMISSION.md with the live Pages URL"
echo

# --- 5. Optional push (explicit) ---
if [[ "$DO_PUSH" == true ]]; then
  if ! git remote get-url origin &>/dev/null; then
    echo "ERROR: --push requested but no origin remote. Set remote first." >&2
    exit 1
  fi
  echo ">> Pushing to origin (submodules included)..."
  git push -u origin HEAD
  git submodule foreach 'git push -u origin HEAD || true'
  echo ">> Push complete. Enable Pages per steps above if not already."
else
  echo ">> Skipping push (default). To push after remote is set:"
  echo "     ./scripts/prepare-github.sh --push"
fi

echo
echo "Done. Next: record video per VIDEO.md, add URL to SUBMISSION.md."
