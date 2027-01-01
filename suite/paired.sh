set -eu
cd source/frontend
node --max-old-space-size=6400 tests/test.mjs "$1" P 50 1798821123967
