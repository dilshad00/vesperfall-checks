# bash testing/parts.sh "blueprint plans build" "maim take gait" "regression" ...: every suite is built once, its
# parts run side by side (JOBS at a time, 4 unless told otherwise). Prints the PASS lines and what failed.
J=${JOBS:-4};L=();T=$(mktemp -d)
for g in "$@";do set -- $g;s=$1;shift;echo "$s";done|sort -u|xargs -P 4 -I{} node -e "
const {build}=require('esbuild');build({entryPoints:['testing/{}.js'],platform:'node',bundle:true,loader:{'.png':'empty','.webp':'empty','.bin':'binary','.woff2':'empty'},outfile:'dist/part-{}.mjs',format:'esm',logLevel:'error'})"
for g in "$@";do set -- $g;s=$1;shift;[ $# = 0 ]&&L+=("$s ")||for p in "$@";do L+=("$s $p");done;done
printf '%s\n' "${L[@]}"|xargs -P $J -d '\n' -I{} bash -c 'set -- {};o="'$T'/$1-$2";s=$SECONDS;if timeout '${LIMIT:-170}' node dist/part-$1.mjs $2 $2>$o 2>&1;then grep -h "PASS" $o|cut -c1-300;else echo "FAIL $1 $2 (exit $?)";grep -hE "Error|PASS|at .*(js|mjs):" $o|head -${DEEP:-5}|cut -c1-260;fi;echo "   $1 $2 $((SECONDS-s)) s"'
