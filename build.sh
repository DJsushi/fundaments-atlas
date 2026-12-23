#!/usr/bin/env bash
# Build into .builds/<name> (default: dist). Builds share .astro/, so a lock runs them one at a time.
# Usage: ./build.sh <name>   then check .builds/<name>/<page path>/index.html
set -euo pipefail
cd "$(dirname "$0")"
name="${1:-}"
if [ -n "$name" ]; then export ATLAS_OUT=".builds/$name" ATLAS_CACHE=".builds/$name-cache"; fi
exec flock .build.lock nix shell nixpkgs#nodejs --command npm run build
