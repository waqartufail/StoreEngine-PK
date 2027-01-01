set -eu
cd source/frontend
node --max-old-space-size=9600 tests/test.mjs "$1" P 1 0
