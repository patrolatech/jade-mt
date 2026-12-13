#!/bin/sh
# Run from the repository root. The original captures stay off Git.
set -eu
p=packages/environmental-oracle/experiments/forest-conversion
d=.data/research/forest-conversion/v1
dest=.data/research/forest-conversion/validation-v1
mkdir -p "$dest"
checks="$PWD/$p/v1/replay.sha256"
for table in "$p/SHA256SUMS" "$p/v1/inputs.sha256"; do
  shasum -a 256 -c "$table" > "$dest/$(basename "$table").check"
  wc -l "$dest/$(basename "$table").check"
done
for id in study-pVL7YB study-2dp66a; do
  (cd "$d/runs/$id" && shasum -a 256 -c "$checks") > "$dest/$id.check"
done
(cd "$d" && shasum -a 256 -c metadata.sha256) > "$dest/metadata.check"
node packages/environmental-oracle/experiments/run.mjs verify
for table in "$p/SHA256SUMS" "$p/v1/inputs.sha256" "$p/v1/replay.sha256" "$d/metadata.sha256"; do
 shasum -a 256 "$table"
done
shasum -a 256 "$d"/runs/study-*/run.json "$d"/runs/study-*/metrics.csv
date -u +%FT%TZ
