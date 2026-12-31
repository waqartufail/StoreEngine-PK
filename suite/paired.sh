set -eu
dirs="prior source"
if [ $(($1%2)) = 1 ]; then dirs="source prior"; fi
for dir in $dirs; do (cd "$dir/frontend" && node --expose-gc tests/test.mjs "$((12+$1%3))" "$dir"); done
