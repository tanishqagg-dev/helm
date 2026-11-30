#!/bin/zsh
# The Helium vs Helm comparison on the current tree, unattended:
# wait for the out/Release build loop to succeed, install that Helm, rebuild both
# warmed templates (same age, uBlock compiled cache present), then run the suite
# with variants interleaved. Every run waits for an unlocked, awake screen.
#
#   final.sh <tag>
set -u
tag=${1:-final}
here=${0:A:h}
py=$here/.venv/bin/python
log=~/Developer/helm-bench.noindex/logs/campaign-$tag.log
loop=~/Developer/helm-bench.noindex/logs/release-loop.log

echo "$(date '+%F %T') final $tag: waiting for the out/Release build" >> $log
start=$(wc -l < $loop)
until tail -n +$((start + 1)) $loop | grep -q "yielded 0"; do
  pgrep -f "speed/release-loop.sh" >/dev/null || break
  sleep 60
done
last=$(grep "yielded 0" $loop | tail -1)
echo "$(date '+%F %T') build loop: $last" >> $log
case "$last" in *"exit 0 yielded 0"*) ;; *) echo "build failed; stopping" >> $log; exit 1 ;; esac

# Don't start timing runs while another benchmark (e.g. a long memory run) has browsers open.
while pgrep -f "suite.py (longmem|longidle|session)" >/dev/null; do sleep 60; done

rm -rf ~/Developer/helm-bench.noindex/apps/Helm.app
ditto ~/Developer/helm/build/src/out/Release/Helm.app ~/Developer/helm-bench.noindex/apps/Helm.app
git -C "$here/.." rev-parse --short HEAD > ~/Developer/helm-bench.noindex/apps/Helm.app.commit
echo "$(date '+%F %T') installed Helm from out/Release (repo HEAD $(cat ~/Developer/helm-bench.noindex/apps/Helm.app.commit))" >> $log
$py $here/suite.py template helium helm >> $log 2>&1

$here/campaign.sh $tag "helium helm" startup-warm startup-cold newtab idle pageload session10 \
  speedometer jetstream session30 longidle
$py $here/suite.py firstrun --variants helium helm --runs 4 --tag $tag >> $log 2>&1
$py $here/suite.py longmem --tabs 30 --minutes 70 --variants helium helm --runs 1 --tag $tag >> $log 2>&1
echo "$(date '+%F %T') final $tag finished" >> $log
