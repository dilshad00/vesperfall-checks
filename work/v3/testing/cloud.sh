# Pictures and suites on GitHub (private repo), so this PC stays free.
#   bash testing/cloud.sh push                      a snapshot of work/ without history
#   bash testing/cloud.sh scenes castle_a castle_h  one machine per picture
#   bash testing/cloud.sh suites                    every suite on 10 machines, touch and release too
#   bash testing/cloud.sh run scenes … | run suites  the same, waits, fetches, hides the repo again
#   bash testing/cloud.sh run all castle_a …      everything at once
#   bash testing/cloud.sh run tools "blink flood 40" "law murder"   any check, one machine each
#   bash testing/cloud.sh run mix castle_a "blink flood 40"   pictures and checks together
#   bash testing/cloud.sh run browser             only the checks on the finished page (touch, book, plans, chests, crash log)
#   bash testing/cloud.sh get <run>                 pictures into shots/
set -e
# One run at a time: the end of a run makes the repo private, and jobs of another run then cannot start.
R=dilshad00/vesperfall-checks; top="$(git rev-parse --show-toplevel)"
# The user agreed on 2026-12-28: public only while jobs run (free), private right after.
hide(){ for i in $(seq 1 60); do gh repo edit $R --visibility private --accept-visibility-change-consequences && break; sleep 5; done; echo "repo is $(gh repo view $R --json visibility -q .visibility)"; }
if [ "$1" = run ]; then shift; trap hide EXIT; gh repo edit $R --visibility public --accept-visibility-change-consequences; sleep 4
 before=$(gh run list -R $R --limit 1 --json databaseId -q '.[0].databaseId'); bash "$0" "$@"; id=$before
 for i in $(seq 1 12); do id=$(gh run list -R $R --limit 1 --json databaseId -q '.[0].databaseId'); [ "$id" != "$before" ] && break; sleep 3; done; [ "$id" = "$before" ] && { echo "no run started"; exit 1; }
 for i in $(seq 1 160); do [ "$(gh run view $id -R $R --json status -q .status)" = completed ] && break; sleep 10; done
 gh run view $id -R $R --json jobs -q '.jobs[]|select(.conclusion!="skipped")|[.name,.conclusion,.startedAt,.completedAt]|@tsv'
 timeout 150 bash "$0" get $id || true; timeout 45 gh run view $id -R $R --log-failed 2>/dev/null | grep -E "FAIL|Error" | cut -c1-260 | head -20; exit 0
fi
start(){ gh workflow run check.yml -R $R --ref main "$@"; sleep 5; gh run list -R $R --limit 1 --json databaseId,displayTitle,status -q '.[0]|[.databaseId,.displayTitle,.status]|@tsv'; }
case "$1" in
 push) cd "$top"; D=$(git rev-parse --absolute-git-dir); export GIT_INDEX_FILE="$D/cloud-index"; rm -f "$GIT_INDEX_FILE"; git add work .github .gitignore
  L=$(cat "$D/cloud-last" 2>/dev/null || true); c=$(git commit-tree "$(git write-tree)" ${L:+-p $L} -m "Snapshot for checks"); rm -f "$GIT_INDEX_FILE"; git push -q -f "https://github.com/$R.git" "$c:refs/heads/main" && echo $c > "$D/cloud-last"; echo "pushed $c";;
 scenes) shift; list=$(printf '"%s",' "$@"); start -f note="scenes $*" -f scenes="[${list%,}]" -f size="${SIZE:-960x540}";;
 tools) shift; list=$(printf '"%s",' "$@"); start -f note="checks" -f tools="[${list%,}]";;
 mix) shift; s=; t=; for a in "$@"; do case "$a" in *" "*) t="$t\"$a\",";; *) s="$s\"$a\",";; esac; done; start -f note="mixed" -f scenes="[${s%,}]" -f tools="[${t%,}]" -f size="${SIZE:-960x540}" ${SUITES:+-f suites='["1/10","2/10","3/10","4/10","5/10","6/10","7/10","8/10","9/10","10/10"]' -F browser=true};;
 suites) start -f note="all suites" -f suites='["1/10","2/10","3/10","4/10","5/10","6/10","7/10","8/10","9/10","10/10"]' -F browser=true;;
 browser) start -f note="phone pages" -F browser=true;;
 all) shift; list=$(printf '"%s",' "$@"); start -f note="all suites and $*" -f scenes="[${list%,}]" -f suites='["1/10","2/10","3/10","4/10","5/10","6/10","7/10","8/10","9/10","10/10"]' -F browser=true;;
 get) mkdir -p shots; t=$(mktemp -d); gh run download "$2" -R $R -D "$t"; find "$t" \( -name '*.jpg' -o -name '*.png' -o -name 'log_*.txt' \) -exec cp {} shots/ \; ; ls "$t";;
esac
