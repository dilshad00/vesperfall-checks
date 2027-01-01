# Several checks beside each other, at most three at a time: bash testing/beside.sh "sitting seats" "everyseat 0/3" ...
# Every script is bundled once. Exit code 1 when one of them fails.
cd "$(dirname "$0")/.."; export T=$(mktemp -d)
for n in $(for a in "$@"; do echo "${a%% *}"; done | sort -u); do node -e "import('esbuild').then(b=>b.build({entryPoints:['testing/$n.js'],platform:'node',bundle:true,loader:{'.png':'empty','.webp':'empty','.bin':'binary','.woff2':'empty'},outfile:'dist/test-$n.mjs',format:'esm'}))" || exit 1; done
printf '%s\n' "$@" | xargs -P 3 -I{} bash -c 'set -- {}; n=$1; shift; f="$T/$n-${*//[^a-z0-9]/_}"; s=$SECONDS; if node dist/test-$n.mjs x "$@" > "$f" 2>&1; then r=ok; else r=FAILED; touch $T/.bad; fi; echo "== $n $* $r $((SECONDS-s)) s"; if [ $r = ok ] && [ -z "$ALL" ]; then tail -${LINES_:-4} "$f"; else tail -40 "$f"; fi'
[ ! -e $T/.bad ]
