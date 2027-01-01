set -eu
run_build(){
 (cd "$1/frontend"; node --max-old-space-size=6400 tests/test.mjs "$2" P 50 "$3") > "$1.log"
 node summarize.cjs "$1.log" "$1"
}
run_build previous "$1" 1798835891882
run_build source "$1" 1798836001882
