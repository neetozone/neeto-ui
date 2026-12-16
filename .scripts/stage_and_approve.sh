#!/bin/bash
set -euo pipefail

NPM="npx -y npm@11.21.3"
EXPECTED_NAME=$(node -p 'require("./package.json").name')
EXPECTED_VERSION=$(node -p 'require("./package.json").version')

totp() {
  node -e '
    const crypto = require("crypto");
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    const seed = process.env.NPM_TOTP_SEED.replace(/[\s=]/g, "").toUpperCase();
    let bits = "";
    for (const char of seed) bits += alphabet.indexOf(char).toString(2).padStart(5, "0");
    const key = Buffer.from(bits.match(/.{8}/g).map(byte => parseInt(byte, 2)));
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
    const hmac = crypto.createHmac("sha1", key).update(counter).digest();
    const offset = hmac[hmac.length - 1] & 0xf;
    const code = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1000000;
    process.stdout.write(String(code).padStart(6, "0"));
  '
}

wait_for_fresh_code() {
  local seconds_left=$((30 - $(date +%s) % 30))
  if [ "$seconds_left" -lt 5 ]; then
    sleep "$seconds_left"
  fi
}

: "${NPM_TOTP_SEED:?is not set. Add it as a NeetoCI variable}"

PUBLISH_ERRORS=$(mktemp)
PUBLISH_STATUS=0
PUBLISH_OUTPUT=$($NPM stage publish --access restricted "$@" --json 2>"$PUBLISH_ERRORS") || PUBLISH_STATUS=$?
cat "$PUBLISH_ERRORS" >&2

if [ "$PUBLISH_STATUS" -eq 0 ]; then
  read -r STAGE_ID SHASUM < <(printf '%s' "$PUBLISH_OUTPUT" | node -e '
    let input = "";
    process.stdin.on("data", chunk => (input += chunk)).on("end", () => {
      const result = JSON.parse(input.slice(input.indexOf("{")));
      const entry = result.stageId ? result : Object.values(result)[0];
      process.stdout.write(`${entry.stageId} ${entry.shasum}\n`);
    });
  ')
  echo "Staged $EXPECTED_NAME@$EXPECTED_VERSION with id $STAGE_ID"
elif grep -q "Cannot stage previously published version" "$PUBLISH_ERRORS" <(printf '%s' "$PUBLISH_OUTPUT"); then
  SHASUM=$($NPM pack --dry-run --json --ignore-scripts 2>/dev/null | node -e '
    let input = "";
    process.stdin.on("data", chunk => (input += chunk)).on("end", () => {
      process.stdout.write(JSON.parse(input.slice(input.indexOf("[")))[0].shasum);
    });
  ')
  STAGE_ID=$($NPM stage list "$EXPECTED_NAME" --json | EXPECTED_NAME="$EXPECTED_NAME" EXPECTED_VERSION="$EXPECTED_VERSION" node -e '
    let input = "";
    process.stdin.on("data", chunk => (input += chunk)).on("end", () => {
      const pending = JSON.parse(input.slice(input.indexOf("["))).filter(item =>
        item.packageName === process.env.EXPECTED_NAME &&
        item.version === process.env.EXPECTED_VERSION &&
        ["staged", "validating"].includes(item.status)
      );
      if (pending.length === 1) process.stdout.write(pending[0].id);
    });
  ')
  if [ -z "$STAGE_ID" ]; then
    echo "$EXPECTED_NAME@$EXPECTED_VERSION cannot be staged again and no single pending stage was found for it. Check npm stage list $EXPECTED_NAME."
    exit 1
  fi
  echo "$EXPECTED_NAME@$EXPECTED_VERSION is already staged with id $STAGE_ID"
else
  echo "$PUBLISH_OUTPUT"
  exit 1
fi

read -r STAGED_NAME STAGED_VERSION STAGED_SHASUM < <($NPM stage view "$STAGE_ID" --json | node -e '
  let input = "";
  process.stdin.on("data", chunk => (input += chunk)).on("end", () => {
    const item = JSON.parse(input.slice(input.indexOf("{")));
    process.stdout.write(`${item.packageName} ${item.version} ${item.shasum}\n`);
  });
')
if [ "$STAGED_NAME" != "$EXPECTED_NAME" ] || [ "$STAGED_VERSION" != "$EXPECTED_VERSION" ] || [ "$STAGED_SHASUM" != "$SHASUM" ]; then
  echo "Staged $STAGED_NAME@$STAGED_VERSION ($STAGED_SHASUM) does not match $EXPECTED_NAME@$EXPECTED_VERSION ($SHASUM). Not approving."
  exit 1
fi

wait_until_published() {
  for check in $(seq 1 20); do
    if [ "$($NPM view "$EXPECTED_NAME@$EXPECTED_VERSION" version 2>/dev/null)" = "$EXPECTED_VERSION" ]; then
      echo "Published $EXPECTED_NAME@$EXPECTED_VERSION"
      return 0
    fi
    sleep 15
  done
  echo "$EXPECTED_NAME@$EXPECTED_VERSION was approved but is not on the registry after 5 minutes."
  return 1
}

failures=0
review_deadline=$((SECONDS + 900))
while :; do
  wait_for_fresh_code
  if APPROVE_OUTPUT=$($NPM stage approve "$STAGE_ID" --otp "$(totp)" 2>&1); then
    echo "$APPROVE_OUTPUT"
    echo "Approved $EXPECTED_NAME@$EXPECTED_VERSION"
    wait_until_published
    exit $?
  fi
  echo "$APPROVE_OUTPUT"
  if [[ "$APPROVE_OUTPUT" == *"automated review hasn't finished"* ]]; then
    [ "$SECONDS" -lt "$review_deadline" ] || break
    echo "Automated review has not finished, retrying in 30 seconds"
  else
    failures=$((failures + 1))
    echo "Approval attempt $failures failed"
    [ "$failures" -lt 2 ] || break
  fi
  sleep 30
done

echo "Could not approve $EXPECTED_NAME@$EXPECTED_VERSION. Approve stage $STAGE_ID on npmjs.com."
exit 1
