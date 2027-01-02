#!/bin/bash
# Builds src/air/air.wasm from air.blood. Run in Linux or WSL with Blood 0.0.28.
set -e
[ -f ~/blood-env.sh ] && . ~/blood-env.sh
here="$(cd "$(dirname "$0")" && pwd)"; root="$(dirname "$(dirname "$here")")"; work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
cp "$here"/*.blood "$work"; cd "$work"
blood check
blood build air --emit cdylib --target wasm32-unknown-unknown --opt 3 -o "$root/src/air/air.wasm"
ls -l "$root/src/air/air.wasm"
