#!/usr/bin/env bash
# Run on the host as root after loading a tagged image. No registry or CI secrets required.
set -euo pipefail
tag=${1:?Pass the release tag}
[[ "$tag" =~ ^AjaiaDocs-v[0-9]+\.[0-9]+\.[0-9]+$ ]]
image="ajaia-docs:$tag"
root=/opt/ajaia-docs
docker image inspect "$image" >/dev/null
test -s "$root/app.env"
exec 9>"$root/deploy.lock"
flock -n 9
args=(--env-file "$root/app.env" --add-host host.docker.internal:host-gateway
      --cap-drop ALL --security-opt no-new-privileges --memory 384m --cpus 1
      --log-opt max-size=5m --log-opt max-file=3 --label product=ajaia-docs)
healthy() {
  for i in {1..30}; do
    if curl -fs --max-time 2 "http://127.0.0.1:$1/api/health" | grep -q '"ok"'; then return 0; fi
    sleep 1
  done
  return 1
}

# Docker refuses an occupied port. Verify a new container before touching the live one.
candidate=$(docker run -d --rm "${args[@]}" -p 127.0.0.1::8080 "$image")
trap 'docker stop "$candidate" >/dev/null || true' EXIT
port=$(docker port "$candidate" 8080/tcp | cut -d: -f2)
healthy "$port"
previous=""
if docker container inspect ajaia-docs >/dev/null 2>&1; then
  test "$(docker inspect --format '{{ index .Config.Labels "product" }}' ajaia-docs)" = ajaia-docs
  previous="ajaia-docs-previous-$(date +%s)"
  docker rename ajaia-docs "$previous"
  docker stop "$previous"
fi
if docker run -d --name ajaia-docs --restart unless-stopped "${args[@]}" -p 127.0.0.1:3026:8080 "$image" && healthy 3026; then
  echo "Healthy release $tag"
  if [[ -n "$previous" ]]; then docker rm "$previous"; fi
else
  if [[ "$(docker inspect --format '{{ index .Config.Labels "product" }}' ajaia-docs 2>/dev/null || true)" == ajaia-docs ]]; then
    docker stop ajaia-docs && docker rm ajaia-docs
  fi
  if [[ -n "$previous" ]]; then docker rename "$previous" ajaia-docs && docker start ajaia-docs; fi
  exit 1
fi
