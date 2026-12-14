#!/usr/bin/env bash
# Installed by the administrator as a root-owned forced command for this project's key.
# Read all inputs as data. The deployment key cannot select another repository or command.
set -euo pipefail
umask 077
read -r tag
read -r digest
read -r actor
read -r token
[[ "$tag" =~ ^AjaiaDocs-v[0-9]+\.[0-9]+\.[0-9]+$ ]]
[[ "$digest" =~ ^sha256:[a-f0-9]{64}$ ]]
[[ "$actor" =~ ^[A-Za-z0-9-]+$ ]]
image="ghcr.io/aboimpinto/ajaia-docs@$digest"
export DOCKER_CONFIG
DOCKER_CONFIG=$(mktemp -d)
trap 'unlink "$DOCKER_CONFIG/config.json" 2>/dev/null || true; rmdir "$DOCKER_CONFIG" || true' EXIT
printf '%s' "$token" | docker login ghcr.io --username "$actor" --password-stdin
unset token
docker pull "$image"
docker tag "$image" "ajaia-docs:$tag"
/opt/ajaia-docs/run.sh "$tag"
