#!/bin/zsh
# RAM council item 20: flag runs on release Helm (no builds), in the order that decides builds.
# Memory runs put both arms side by side at the same time; timing runs interleave.
#   flags.sh <tag> [step ...]     steps: rec 4 7 2 3 6 5 1 8 (default: all, in this order), 4b, 4c, 3x
#   FLAGS_NOPAUSE=1 skips the pause before steps between 00:10 and 03:00 (the headroom window).
set -u
tag=${1:-ram-flags}; shift
steps=(${@})
(( ${#steps} )) || steps=(rec 4 7 2 3 6 5 1 8)
here=${0:A:h}
py=$here/.venv/bin/python
log=~/Developer/helm-bench.noindex/logs/campaign-$tag.log
gate=(--wait-build 1800 --max-load 12 --max-wait 300 --tag $tag)
run() { echo "$(date '+%F %T') >> $*" >> $log; $py $here/suite.py "$@" $gate >> $log 2>&1; echo "$(date '+%F %T') << exit $?" >> $log; }
stop_at() {   # don't start a step that would run into the 00:30 headroom window
  [ -n "${FLAGS_NOPAUSE:-}" ] && return 1
  local h=$(date +%H%M)
  [ $h -ge 0010 ] && [ $h -lt 0300 ] && { echo "$(date '+%F %T') pausing before step $1: headroom window" >> $log; return 0; }
  return 1
}
for s in $steps; do
  stop_at $s && exit 0
  case $s in
    rec)  # the 'repeat' pages (4 sites x 3) that aren't in the main archive yet, merged in
      w=~/Developer/helm-bench.noindex/wpr
      [ -f $w/sites-main.wprgo ] || cp $w/sites.wprgo $w/sites-main.wprgo
      $py $here/suite.py record --variant helium --list repeat --force \
        --only wikipedia-www wikipedia-browser github-chromium github-vscode mdn-promise mdn-display guardian-world guardian-tech \
        --archive $w/part3.wprgo >> $log 2>&1 && \
      $w/httparchive merge $w/sites-main.wprgo $w/part3.wprgo $w/sites.wprgo >> $log 2>&1 ;;
    4) run longmem --list repeat --tabs 12 --at 1 5 --name share --runs 2 --variants helm+share2 helm+share5 ;;
    7) run longmem --tabs 30 --at 1 5 --name flag7 --runs 2 --variants helm helm+mcsr15 ;;
    2) run longmem --tabs 30 --at 1 5 10 --name flag2 --runs 2 --variants helm helm+mczl
       run pageload --runs 3 --variants helm helm+mczl
       run session --tabs 10 --runs 2 --variants helm helm+mczl ;;
    3) run longmem --tabs 30 --at 1 5 10 --name flag3 --runs 2 --variants helm-ms2 helm-ms2+msmcp
       run pageload --runs 3 --variants helm-ms2 helm-ms2+msmcp
       run session --tabs 10 --runs 2 --variants helm-ms2 helm-ms2+msmcp ;;
    6) run longmem --tabs 30 --at 1 3 6 --name flag6 --runs 2 --variants helm helm+hdfh ;;
    5) run navchain --away 200 --runs 3 --variants helm helm+bfc2 helm+hdfh ;;
    1) run longmem --tabs 30 --at 1 3 6 --name flag1 --runs 2 --variants helm helm+no-sfe ;;
    8) run meminfra --tabs 10 --wait 360 --variants helm ;;
    4b) run longmem --list repeat --tabs 12 --at 1 5 --name share-all --runs 2 --open handoff --variants helm+share-dse helm+share2-all helm+share5-all ;;
    4c) run sharedebug --runs 3 --variants helm+share5-all helm+share5-all-nodt ;;
    3x) run longmem --tabs 30 --at 1 5 10 15 --name flag3 --runs 2 --variants helm-ms2 helm-ms2+msmcp ;;   # flag3 to n=4, plus 15 min
  esac
done
echo "$(date '+%F %T') flags $tag finished" >> $log
