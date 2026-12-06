#!/bin/bash
set -e
mkdir -p "$1"
OUT="$1"
run() {
  COMP="$1" node _stills.mjs /tmp/__one_still "$2"
  mv -f "/tmp/__one_still/f_${2/./_}.jpeg" "$OUT/${1}.jpeg"
}
mkdir -p /tmp/__one_still
run DtRegression2 9
run DtRegression3 8
run DtRegression4 7.5
run DtRegression5 7
run DtRegression6 6.5
run DtRegression7 7.5
run DtRegression8 7.5
run DtRegression9 6
echo "ALL DONE"
