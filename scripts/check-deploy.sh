#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

url=${HOWCANI_URL:-https://howcani.home.janbaer.de}
timeout=60
interval=5

version=$(grep -oPm1 '^  "version": "\K[^"]+' package.json)
bun=$(sed -n 's/^ARG BUN_VERSION=//p' Dockerfile)

read_health() {
  health=$(curl -fsL -m 10 "$url/api/health") || health=
}

reports() {
  [[ $health == *"\"$1\":\"$2\""* ]]
}

# Leaves out the Bun version: a Bun update can reach main before the release that ships it.
if [[ ${1:-} == --is-live ]]; then
  read_health
  if reports version "$version"; then echo true; else echo false; fi
  exit
fi

while ((SECONDS < timeout)); do
  read_health
  if reports version "$version"; then
    if ! reports bun "$bun"; then
      echo "Error: $url runs $version, but not on Bun $bun from the Dockerfile: $health" >&2
      exit 1
    fi
    echo "Deployed: $url runs $version on Bun $bun"
    exit 0
  fi
  sleep "$interval"
done

echo "Error: $url did not report $version within $timeout seconds (last: ${health:-no answer})" >&2
exit 1
