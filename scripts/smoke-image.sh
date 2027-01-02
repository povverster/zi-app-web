#!/usr/bin/env bash
set -euo pipefail
image=${1:?Pass the local image name}
date=${2:-}
id=$(docker run -d -p 127.0.0.1::8080 "$image")
trap 'docker rm -fv "$id" >/dev/null' EXIT
port=$(docker port "$id" 8080/tcp | cut -d: -f2)
url=http://127.0.0.1:$port
test "$(docker exec "$id" id -u)" != 0

# Docker can accept a connection before the process is listening. Retry resets
# and empty replies as well as refusals, discarding any partial response.
deadline=$((SECONDS + 15))
until body=$(curl -fs --max-time 3 "$url/portfolios"); do
  error=$?
  if (( SECONDS >= deadline )); then
    echo "Timed out waiting for web server startup at /portfolios (curl exit $error)" >&2
    exit 1
  fi
  sleep 1
done

if [[ "$body" != *'<title>ZiApp</title>'* ]]; then
  echo "Unexpected web server response at /portfolios" >&2
  exit 1
fi
status=$(curl -sS --max-time 3 -o /dev/null -w '%{http_code}' "$url/assets/missing.js")
if [[ "$status" != 404 ]]; then
  echo "Expected 404 at /assets/missing.js, received $status" >&2
  exit 1
fi

# The menu must show the version of this build and its day.
if [[ -n "$date" ]]; then
  version=$(sed -nE 's/^  "version": "([0-9]+\.[0-9]+\.[0-9]+)",$/\1/p' package.json)
  if ! docker exec "$id" sh -c "grep -rqE '[^0-9.]${version//./\\.}[^0-9.].{1,12}$date' /srv/assets"; then
    echo "The app does not contain version $version of $date" >&2
    exit 1
  fi
fi
