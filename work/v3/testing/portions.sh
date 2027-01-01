# Every suite in small portions for a PC with little memory. Can be stopped and
# started again: portions that are done are not repeated. bash testing/portions.sh [new]
[ "$1" = new ] && rm -rf dist/portions; mkdir -p dist/portions; N=30
for i in $(seq 1 $N); do f=dist/portions/$i.txt; grep -q "ALL PASS\|FAILED" $f 2>/dev/null && continue; SHARD=$i/$N JOBS=2 node testing/all.mjs > $f 2>&1; echo "$i/$N $(tail -1 $f)"; done
echo "suites ok: $(cat dist/portions/*.txt | grep -c '^ok')"; grep -h "^FAIL" dist/portions/*.txt || echo "no failures"
