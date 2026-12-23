#!/usr/bin/env bash
# Builds the site into .vitepress/dist. Serialized on a lock, so parallel callers wait instead of clobbering the cache.
set -euo pipefail
cd "$(dirname "$0")"
exec 9>.build.lock
flock 9
nix shell nixpkgs#nodejs --command npx vitepress build "$@"
