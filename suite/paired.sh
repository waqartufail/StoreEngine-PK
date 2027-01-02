set -eu
(cd source/frontend; node --max-old-space-size=6400 tests/test.mjs "$1" L 50 1798893958854) > source.log
cat source.log
(cd previous/frontend; node --max-old-space-size=6400 tests/test.mjs "$1" L 50 1798894068854) > previous.log
node summarize.cjs previous.log previous
