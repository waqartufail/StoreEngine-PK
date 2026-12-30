set -eu
dirs="prior source"
if [ "$1" = 7 ] || [ "$1" = 10 ]; then dirs="source prior"; fi
for dir in $dirs; do (cd "$dir/frontend" && xvfb-run -a node --expose-gc tests/test.mjs "$((6+$1%3))" "$dir"); done
