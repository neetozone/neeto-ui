#!/bin/bash

install_gh() {
  type -p curl >/dev/null || sudo apt install curl -y
  curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg | sudo dd of=/usr/share/keyrings/githubcli-archive-keyring.gpg
  sudo chmod go+r /usr/share/keyrings/githubcli-archive-keyring.gpg
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | sudo tee /etc/apt/sources.list.d/github-cli.list >/dev/null
  sudo apt update
  sudo apt install gh -y
}

# NeetoCI's own token pushes the branch, so this one only reads the repo and opens the PR.
mint_token() {
  : "${GH_REPO_FULL_NAME:?is not set, so the token cannot be limited to this repo}"
  GITHUB_APP_TOKEN_REPOSITORIES="${GH_REPO_FULL_NAME#*/}" \
    GITHUB_APP_TOKEN_PERMISSIONS="contents:read,pull_requests:write" \
    bash .scripts/mint_github_app_token.sh --print
}

handle_error() {
  if [ $? -ne 0 ]; then
    echo "Error: $1 failed. Please check the logs and resolve the issue before retrying."
    exit 1
  fi
}

bump_package() {
  echo "== Bump the NPM package version =="
  yarn install
  handle_error "yarn install"
  yarn bundle
  handle_error "yarn bundle"
  yarn version "$VERSION_LABEL"
  echo "//registry.npmjs.org/:_authToken=${NPM_TOKEN:?is not set. Add it as a NeetoCI variable}" >~/.npmrc
  bash "$(git rev-parse --show-toplevel)/.scripts/stage_and_approve.sh"
  handle_error "npm stage publish"
}

raise_pr() {
  git config user.name "neeto-automation-bot[bot]"
  git config user.email "329654883+neeto-automation-bot[bot]@users.noreply.github.com"
  git config core.hooksPath /dev/null
  git push origin --delete bump-version
  git checkout -b bump-version
  git add -A
  git commit -m "Bump version"
  git push --set-upstream origin bump-version
  gh pr create -B main -H bump-version -t "Bump version" -b "This is an automated PR." -l instant-mergepr
}

install_gh
# Requested once, before anything is published. It lasts an hour, as long as NeetoCI lets this job run.
GH_TOKEN="$(mint_token)" || exit 1
export GH_TOKEN
# Dependency and build code runs after this and must not inherit the App's signing key.
unset GITHUB_BOT_PRIVATE_KEY

LATEST_COMMIT_SHA=$(git log -1 --pretty=format:"%H")
echo "Latest commit SHA: $LATEST_COMMIT_SHA"

PR_NUMBER=$(gh pr list --state merged --search "$LATEST_COMMIT_SHA" --json number --jq ".[0].number")
echo "Last merged PR number: $PR_NUMBER"

PR_LABELS=$(gh pr view $PR_NUMBER --json labels --jq ".labels[].name" | tr "\n" " " | cut -d " " -f 1-)
echo "PR labels: $PR_LABELS"

[[ -z "$PR_LABELS" ]] && exit 0

ALL_VERSION_LABELS=(major minor patch)

PR_VERSION_LABELS=()
for version_label in "${ALL_VERSION_LABELS[@]}"; do
  if echo "$PR_LABELS" | grep -q -o "$version_label"; then
    PR_VERSION_LABELS+=("$version_label")
  fi
done

PR_VERSION_LABELS_STR="${PR_VERSION_LABELS[*]}"
echo "Semantic versions present in PR labels: $PR_VERSION_LABELS_STR"

VERSION_LABEL=$(echo "${PR_VERSION_LABELS[0]}" | xargs)
echo "Version label selected: $VERSION_LABEL"

[[ -z "$VERSION_LABEL" ]] && exit 0

if [[ -n "$VERSION_LABEL" ]]; then
  bump_package
else
  echo "PR label doesn't exist"
fi

raise_pr
