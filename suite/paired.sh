set -eu
cd source/frontend
node --max-old-space-size=6400 tests/test.mjs "$1" L 50 1798798695111
