#!/bin/sh
# par.sh <outdir> <n> specs... : run shoot.mjs in n parallel browsers
o=$1; n=$2; shift 2; i=0; while [ $i -lt $n ]; do a=""; k=0; for s in "$@"; do [ $((k % n)) = $i ] && a="$a $s"; k=$((k+1)); done; [ -n "$a" ] && node "$(dirname "$0")/shoot.mjs" "$o" $a & i=$((i+1)); done; wait
