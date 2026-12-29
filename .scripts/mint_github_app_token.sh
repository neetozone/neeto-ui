#!/usr/bin/env bash
set -euo pipefail
# Never trace — a traced run would print the private key into CI logs.
{ set +x; } 2>/dev/null

MODE="${1:-export}"
key_file=""
trap 'rm -f "${key_file}"' EXIT
PROFILE_FILE="${HOME}/.profile"
CACHE_DIR="${HOME}/.github-app-token"
CACHE_FILE="${CACHE_DIR}/token"
TTL_SECONDS="${GITHUB_APP_TOKEN_TTL_SECONDS:-2700}"

# Optional limits, e.g. "neeto-cal-web,neeto-form-web" and "contents:read,pull_requests:write".
# Checked here since set -e doesn't apply inside $(mint_token), where a failure would mint an unlimited token.
SCOPE="{}"
if [[ -n "${GITHUB_APP_TOKEN_REPOSITORIES+set}${GITHUB_APP_TOKEN_PERMISSIONS+set}" ]]; then
  SCOPE=$(jq -cn '
    def limit($name; $format):
      if $ENV[$name] == null then null
      else $ENV[$name] | split(",") |
        if length > 0 and all(.[]; test($format)) and (map(split(":")[0]) | length == (unique | length)) then .
        else error("invalid " + $name) end
      end;
    {
      repositories: limit("GITHUB_APP_TOKEN_REPOSITORIES"; "\\A[A-Za-z0-9._-]+\\z"),
      permissions: (limit("GITHUB_APP_TOKEN_PERMISSIONS"; "\\A[a-z_]+:(read|write|admin)\\z") |
        if . == null then . else map(split(":") | {(.[0]): .[1]}) | add end)
    } | with_entries(select(.value != null))')
fi

log() { echo "$@" >&2; }

base64url() {
  openssl base64 -e -A | tr '+/' '-_' | tr -d '='
}

file_age_seconds() {
  local mtime
  mtime=$(stat -c %Y "$1" 2>/dev/null || stat -f %m "$1")
  echo $(( $(date +%s) - mtime ))
}

cached_token() {
  [[ "${SCOPE}" == "{}" ]] || return 1
  [[ -f "${CACHE_FILE}" ]] || return 1
  [[ "$(file_age_seconds "${CACHE_FILE}")" -lt "${TTL_SECONDS}" ]] || return 1
  cat "${CACHE_FILE}"
}

mint_token() {
  : "${GITHUB_BOT_APP_ID:?'GITHUB_BOT_APP_ID is required'}"
  : "${GITHUB_BOT_PRIVATE_KEY:?'GITHUB_BOT_PRIVATE_KEY is required'}"
  : "${GITHUB_BOT_INSTALLATION_ID:?'GITHUB_BOT_INSTALLATION_ID is required'}"

  # Rebuild PEM formatting — secret stores flatten the key's newlines to literal \n or spaces.
  local private_key
  private_key=$(printf '%s' "${GITHUB_BOT_PRIVATE_KEY}" | sed 's/\\n/\n/g' | awk '
{ line = line $0 }
END {
  out = ""
  while (match(line, /-----(BEGIN|END) [A-Z ]+-----/)) {
    pre = substr(line, 1, RSTART - 1)
    gsub(/[ \t]/, "", pre)
    if (pre != "") out = out pre "\n"
    out = out substr(line, RSTART, RLENGTH) "\n"
    line = substr(line, RSTART + RLENGTH)
  }
  gsub(/[ \t]/, "", line)
  if (line != "") out = out line "\n"
  printf "%s", out
}')

  # OpenSSL 3.x needs the signing key in a seekable file, not a pipe.
  # key_file stays global so the EXIT trap removes it if signing fails mid-way.
  key_file=$(mktemp)
  printf '%s' "${private_key}" > "${key_file}"
  chmod 600 "${key_file}"

  # Stray whitespace from secret stores would break the JWT payload and URL.
  local app_id installation_id
  app_id=$(printf '%s' "${GITHUB_BOT_APP_ID}" | tr -d '[:space:]')
  installation_id=$(printf '%s' "${GITHUB_BOT_INSTALLATION_ID}" | tr -d '[:space:]')

  log "[GithubApp] Signing JWT for installation ${installation_id}..."

  local now header payload signed_content signature jwt
  now=$(date +%s)
  header=$(printf '{"alg":"RS256","typ":"JWT"}' | base64url)
  payload=$(printf '{"iat":%d,"exp":%d,"iss":"%s"}' "$((now - 60))" "$((now + 540))" "${app_id}" | base64url)
  signed_content="${header}.${payload}"
  signature=$(printf '%s' "${signed_content}" | openssl dgst -sha256 -sign "${key_file}" | base64url)
  rm -f "${key_file}"
  jwt="${signed_content}.${signature}"

  log "[GithubApp] Requesting installation access token..."

  local response token
  response=$(curl --fail --silent --show-error \
    --request POST \
    --url "https://api.github.com/app/installations/${installation_id}/access_tokens" \
    --header "Authorization: Bearer ${jwt}" \
    --header "Accept: application/vnd.github+json" \
    --header "X-GitHub-Api-Version: 2022-11-28" \
    --data "${SCOPE}")

  token=$(printf '%s' "${response}" | jq -r '.token')

  if [[ -z "${token}" || "${token}" == "null" ]]; then
    log "[GithubApp] Failed to mint installation access token: ${response}"
    return 1
  fi

  if [[ "${SCOPE}" != "{}" ]]; then
    printf '%s' "${token}"
    return
  fi

  # Atomic write — concurrent callers must never read a half-written cache.
  mkdir -p "${CACHE_DIR}"
  chmod 700 "${CACHE_DIR}"
  local tmp_file
  tmp_file=$(mktemp "${CACHE_DIR}/token.XXXXXX")
  printf '%s' "${token}" > "${tmp_file}"
  chmod 600 "${tmp_file}"
  mv "${tmp_file}" "${CACHE_FILE}"

  printf '%s' "${token}"
}

# Logs GitHub's exact response and fails when it rejects the token or the limit is used up.
check_token() {
  local response body remaining
  response=$(curl --silent --show-error --include --max-time 15 \
    --url "https://api.github.com/rate_limit" \
    --header "Authorization: Bearer $1" \
    --header "Accept: application/vnd.github+json" \
    --header "X-GitHub-Api-Version: 2022-11-28" 2>&1) || true

  if [[ "$(head -n 1 <<< "${response}")" =~ ^HTTP/[0-9.]+\ 2[0-9][0-9] ]]; then
    # /rate_limit itself is never throttled, so an exhausted limit still answers 200.
    body="${response#*$'\r\n\r\n'}"
    remaining=$(jq -r '.resources | "core \(.core.remaining)/\(.core.limit), graphql \(.graphql.remaining)/\(.graphql.limit)"' <<< "${body}" 2>/dev/null || true)
    if jq -e '.resources.core.remaining == 0 or .resources.graphql.remaining == 0' <<< "${body}" >/dev/null 2>&1; then
      log "[GithubApp] Token rate limited by GitHub. Response:"
      log "${response}"
      return 1
    else
      log "[GithubApp] Token verified with GitHub (remaining: ${remaining})"
    fi
  else
    log "[GithubApp] Token rejected by GitHub. Response:"
    log "${response}"
    # A timeout has no HTTP status and says nothing about the token.
    [[ "${response}" != HTTP/* ]]
  fi
}

if ! token="$(cached_token)"; then
  token="$(mint_token)"
  source_note="minted"
else
  source_note="cached"
fi

# Callers without limits have always got the token either way.
if ! check_token "${token}" && [[ "${SCOPE}" != "{}" ]]; then
  exit 1
fi

masked="${token:0:7}...${token: -4} (length: ${#token})"

if [[ "${MODE}" == "--print" ]]; then
  # Masked — the full token must never reach CI logs; stdout carries only the token.
  log "[GithubApp] GITHUB_TOKEN ready (${source_note}): ${masked}"
  printf '%s' "${token}"
else
  printf 'export %s=%q\n' "GITHUB_TOKEN" "${token}" >> "${PROFILE_FILE}"
  chmod 600 "${PROFILE_FILE}"
  export GITHUB_TOKEN="${token}"
  log "[GithubApp] GITHUB_TOKEN ${source_note} and exported to ${PROFILE_FILE}: ${masked}"
fi
