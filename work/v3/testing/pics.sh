# bash pics.sh <sheet.jpg> <scenes...>: scans for undefined names, builds a page of its own, shares the
# scenes between two browsers and puts all pictures on one sheet. Runs beside other work.
set -o pipefail
out=$1;shift;t0=$SECONDS
bash testing/scan.sh | tail -8 || exit 1
node build.mjs --test testing/watch.js testing/lab.html | tail -1 || exit 1
P=dist/pics-$$.html;mv dist/test.html $P;export PAGE=$P;echo "ready after $((SECONDS-t0)) s"
a=();b=();i=0;for s in "$@";do if ((i++%2));then b+=("$s");else a+=("$s");fi;done
export ANGLE=${ANGLE:-d3d11}
(node testing/look.mjs "${a[@]}" 2>&1 | grep -v "^ *at \|^$" | tail -20)&
[ ${#b[@]} -gt 0 ]&&(node testing/look.mjs "${b[@]}" 2>&1 | grep -v "^ *at \|^$" | tail -20)&
wait;rm -f $P;python testing/tiles.py $out "$@";echo "all after $((SECONDS-t0)) s"
