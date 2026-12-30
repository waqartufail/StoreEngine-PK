set -eu
dirs="prior source"
if [ $(($1%2)) = 1 ]; then dirs="source prior"; fi
shard=$((18+3*($1/4)+$1%3))
if [ "$1" -ge 12 ]; then
  shard=$((15+$1%3))
  dirs=prior
  if [ "$1" -ge 15 ]; then dirs=source; fi
fi
for dir in $dirs; do (cd "$dir/frontend" && node --expose-gc tests/test.mjs "$shard" "$dir"); done
