#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT
"${CXX:-c++}" -std=c++14 -Wall -Wextra -Icore/include core/src/liveness_tracker.cpp tests/tracker_test.cpp -o "$out/test"
"$out/test"
