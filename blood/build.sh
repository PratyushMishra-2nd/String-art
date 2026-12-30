#!/bin/bash
# Builds src/engine/thread.wasm from thread.blood, and the C copy that only the benchmark uses. Run in Linux or WSL with Blood 0.0.28 and clang.
set -e
[ -f ~/blood-env.sh ] && . ~/blood-env.sh
here="$(cd "$(dirname "$0")" && pwd)"; root="$(dirname "$here")"; work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
cp "$here"/*.blood "$root/bench/thread.c" "$work"; cd "$work"
blood check
blood build thread --emit cdylib --target wasm32-unknown-unknown --opt 3 -o "$root/src/engine/thread.wasm"
clang --target=wasm32-unknown-unknown -O3 -msimd128 -ffreestanding -c thread.c -o c.o
wasm-ld --no-entry --strip-all c.o -o "$root/bench/thread-c.wasm"
ls -l "$root/src/engine/thread.wasm" "$root/bench/thread-c.wasm"
