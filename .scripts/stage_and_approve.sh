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

PUBLISH_OUTPUT=$($NPM stage publish --access restricted "$@" --json) || {
  echo "$PUBLISH_OUTPUT"
  exit 1
}
read -r STAGE_ID SHASUM < <(printf '%s' "$PUBLISH_OUTPUT" | node -e '
  let input = "";
  process.stdin.on("data", chunk => (input += chunk)).on("end", () => {
    const result = JSON.parse(input.slice(input.indexOf("{")));
    const entry = result.stageId ? result : Object.values(result)[0];
    process.stdout.write(`${entry.stageId} ${entry.shasum}\n`);
  });
')
echo "Staged $EXPECTED_NAME@$EXPECTED_VERSION with id $STAGE_ID"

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

for attempt in 1 2; do
  wait_for_fresh_code
  if $NPM stage approve "$STAGE_ID" --otp "$(totp)"; then
    echo "Approved $EXPECTED_NAME@$EXPECTED_VERSION"
    wait_until_published
    exit $?
  fi
  echo "Approval attempt $attempt failed"
  sleep 30
done

echo "Could not approve $EXPECTED_NAME@$EXPECTED_VERSION. Approve stage $STAGE_ID on npmjs.com."
exit 1
