#!/usr/bin/env bash
set -euo pipefail

image=${1:?Expected an image tag}
archive=${2:?Expected an OCI archive path}

# The menu shows the day of the merge next to the version from package.json.
APP_DATE=$(TZ=UTC0 git log -1 --date=short-local --format=%cd)

docker buildx build --platform linux/amd64 --provenance=mode=min \
  --label "org.opencontainers.image.source=$GITHUB_SERVER_URL/$GITHUB_REPOSITORY" \
  --label "org.opencontainers.image.revision=$GITHUB_SHA" \
  --build-arg "APP_DATE=$APP_DATE" \
  --output "type=oci,dest=$archive" -t "$image" .
docker load --input "$archive"
bash scripts/smoke-image.sh "$image" "$APP_DATE"
