#!/usr/bin/env bash
# Run as root on the Academy host with a verified translation-corpus.mjs helper
# and local translated JSON manifests. Never expose COURSE_KEY or raw answers.
set -Eeuo pipefail
umask 077
test "$(id -u)" = 0
test "$(hostname -s)" = harrab-server
test "$#" = 2
input=$(realpath "$1")
helper=$(realpath "$2")
test -f "$helper" && test -f "$input/lessons.json" && test -f "$input/questions.json"
test ! -L "$input/lessons.json" && test ! -L "$input/questions.json"
operator=harrab-server
home=$(getent passwd "$operator" | cut -d: -f6)
test -n "$home"
[[ "$input" == "$home"/academy-v4-translations.* ]] || { echo ACADEMY_TRANSLATION_INPUT_LOCATION_INVALID;exit 1; }
dest="$home/academy-v4-translated.enc"
test ! -e "$dest" && test ! -L "$dest"
exec 9>/run/lock/harrab-local-release-ci.lock
flock -w 60 9
tmp=$(mktemp -d /tmp/academy-seal.XXXXXX)
cleanup(){ rc=$?;trap - EXIT;rm -rf -- "$tmp";echo "ACADEMY_TRANSLATION_LOCAL_EXIT=$rc";exit "$rc"; }
trap cleanup EXIT
install -m 600 "$input/lessons.json" "$tmp/lessons.json"
install -m 600 "$input/questions.json" "$tmp/questions.json"
install -m 600 "$helper" "$tmp/translation-corpus.mjs"
# Only the key used to seal the provided course, no database/owner credentials.
cid=$(python3 - "$tmp" <<'PY'
import json,re,subprocess,sys,pathlib
p=pathlib.Path(sys.argv[1]);matches=[]
for cid in subprocess.check_output(['docker','ps','-q'],text=True).split():
 env=json.loads(subprocess.check_output(['docker','inspect','--format','{{json .Config.Env}}',cid],text=True))
 d=dict(x.split('=',1) for x in env if '=' in x)
 if d.get('PUBLIC_URL','').rstrip('/')=='https://academy.harrab-cloud.space':matches.append((cid,d))
if len(matches)!=1:raise SystemExit('ACADEMY_TRANSLATION_RUNTIME_NOT_UNIQUE')
cid,d=matches[0];key=d.get('COURSE_KEY','')
if not re.fullmatch('[a-fA-F0-9]{64}',key):raise SystemExit('ACADEMY_TRANSLATION_KEY_UNAVAILABLE')
(p/'course.env').write_text('COURSE_KEY='+key+'\n')
print(cid)
PY
)
image=$(docker inspect --format '{{.Image}}' "$cid")
[[ "$image" =~ ^sha256:[a-f0-9]{64}$ ]]
docker cp "$cid":/app/academy.enc "$tmp/source.enc" >/dev/null
test -s "$tmp/source.enc"
job(){
 docker run --rm --network none --read-only --user 0:0 --cap-drop ALL --security-opt=no-new-privileges --memory 512m --cpus 1 --env-file "$tmp/course.env" --mount "type=bind,src=$tmp,dst=/job" --entrypoint node "$image" /job/translation-corpus.mjs "$@"
}
job seal /job/source.enc /job/lessons.json /job/prose.enc
job seal-assessments /job/prose.enc /job/questions.json /job/output.enc
job verify /job/output.enc
install -o "$operator" -g "$(id -gn "$operator")" -m 600 "$tmp/output.enc" "$dest"
printf 'ACADEMY_SEALED_FILE=%s\n' "$dest"
sha256sum "$dest"
