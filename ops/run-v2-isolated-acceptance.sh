#!/usr/bin/env bash
# Run on harrab-server from an exact, operator-verified candidate checkout.
# No writes to the production Academy container or database.
set -Eeuo pipefail
umask 077
export LC_ALL=C
test "$(hostname -s)" = harrab-server
test "$#" = 1
src=$(realpath "$1")
test -f "$src/academy.enc" -a -f "$src/Dockerfile" -a -f "$src/tests/v2-activation-postgres.mjs"
exec 9>/run/lock/harrab-local-release-ci.lock
flock -w 120 9
test "$(df -k --output=avail /var/lib/docker | tail -1)" -ge 5242880
avail=$(awk '/MemAvailable:/{print $2}' /proc/meminfo)
test "$avail" -ge 1200000 || { echo ACADEMY_ACCEPTANCE_RAM_GUARD; exit 1; }
# DockPanel may expose the service via its own proxy or network rather than a
# Docker published port. Narrow candidates by Academy name/image/port and
# independently require the exact configured PUBLIC_URL and runtime key.
runtime_id=$(python3 - <<'PY'
import json,re,subprocess,sys
entries=subprocess.check_output(["docker","ps","--format","{{json .}}"],text=True).splitlines()
matches=[]
for line in entries:
 row=json.loads(line)
 candidate=" ".join(str(row.get(k,"")) for k in ("Names","Image","Ports"))
 if "academy" not in candidate.lower() and not re.search(r"\b7001\b",candidate):continue
 cid=row.get("ID","")
 if not re.fullmatch(r"[0-9a-f]{12,64}",cid):continue
 env=json.loads(subprocess.check_output(["docker","inspect","--format","{{json .Config.Env}}",cid],text=True))
 selected=dict(x.split("=",1) for x in env if "=" in x)
 if selected.get("PUBLIC_URL","").rstrip("/")=="https://academy.harrab-cloud.space" and re.fullmatch(r"[a-fA-F0-9]{64}",selected.get("COURSE_KEY","")):
  matches.append((cid,row.get("Names","")))
if len(matches)!=1:
 print("ACADEMY_RUNTIME_CONTAINER_MATCHES="+str(len(matches)),file=sys.stderr)
 for _,name in matches:print("ACADEMY_MATCH_NAME="+name,file=sys.stderr)
 sys.exit(1)
print(matches[0][0])
PY
) || { echo ACADEMY_RUNTIME_CONTAINER_NOT_UNIQUE; echo ACADEMY_ISOLATED_ACCEPTANCE_EXIT=1; exit 1; }
echo ACADEMY_RUNTIME_CONTAINER_VERIFIED
tag=academy-ci-$(date -u +%Y%m%d%H%M%S)-$$
network="$tag"
db="$tag-db"
image="$tag-app"
tmp=$(mktemp -d /run/academy-v2-acceptance.XXXXXX)
step=prepare
cleanup(){
 rc=$?
 trap - EXIT
 if ((rc!=0)); then
  printf 'ACADEMY_ACCEPTANCE_FAILED_STEP=%s\n' "$step"
  if docker inspect "$db" >/dev/null 2>&1; then
   docker inspect --format 'ACADEMY_TEST_DB_STATE={{.State.Status}} EXIT={{.State.ExitCode}} OOM={{.State.OOMKilled}}' "$db" || true
   if [[ "$step" == postgres-* ]]; then docker logs --tail 40 "$db" 2>&1 | grep -E 'initdb: error|FATAL:|PANIC:|ERROR:|No space|Permission denied|ready to accept|database system|could not|invalid' | tail -25 || true; fi
  fi
 fi
 docker rm -f "$db" >/dev/null 2>&1 || true
 docker network rm "$network" >/dev/null 2>&1 || true
 docker image rm "$image" >/dev/null 2>&1 || true
 rm -rf -- "$tmp"
 echo "ACADEMY_ISOLATED_ACCEPTANCE_EXIT=$rc"
 exit "$rc"
}
trap cleanup EXIT
# Extract only the course key via an owner-authorized local inspection. Never pass
# production database URL, owner password, or TOTP key to the test containers.
docker inspect "$runtime_id" | python3 -c '
import json,sys,re,pathlib,secrets
container=json.load(sys.stdin)[0]
if container.get("State",{}).get("Running") is not True:raise SystemExit("ACADEMY_RUNTIME_STOPPED")
env=dict(x.split("=",1) for x in container["Config"]["Env"] if "=" in x)
if env.get("PUBLIC_URL","").rstrip("/")!="https://academy.harrab-cloud.space":raise SystemExit("ACADEMY_RUNTIME_IDENTITY_MISMATCH")
key=env.get("COURSE_KEY","")
if not re.fullmatch("[a-fA-F0-9]{64}",key):raise SystemExit("ACADEMY_COURSE_KEY_NOT_AVAILABLE_LOCALLY")
p=pathlib.Path(sys.argv[1]);db=sys.argv[2];admin=secrets.token_hex(24);runtime=secrets.token_hex(24)
(p/"pg.env").write_text("POSTGRES_USER=academy_ci_admin\nPOSTGRES_PASSWORD="+admin+"\nPOSTGRES_DB=postgres\n")
(p/"role.sql").write_text("CREATE ROLE academy_ci_runtime LOGIN NOSUPERUSER NOCREATEROLE NOBYPASSRLS PASSWORD "+chr(39)+runtime+chr(39)+";\n")
for label in ["legacy","deployment","activation","curriculum","profile","ide"]:
 (p/(label+".env")).write_text("COURSE_KEY="+key+"\nACADEMY_TOTP_KEY="+secrets.token_hex(32)+"\nTEST_DATABASE_URL=postgresql://academy_ci_runtime:"+runtime+"@"+db+":5432/academy_test_"+label+"\nTEST_BOOTSTRAP_URL=postgresql://academy_ci_admin:"+admin+"@"+db+":5432/postgres\n")
' "$tmp" "$db"
echo ACADEMY_ISOLATED_CREDENTIALS_READY
pg_image=
for candidate in postgres:16 postgres:16-bookworm postgres:16-alpine; do
 if docker image inspect "$candidate" >/dev/null 2>&1; then pg_image="$candidate"; break; fi
done
test -n "$pg_image" || { echo ACADEMY_POSTGRES16_IMAGE_REQUIRED; exit 1; }
echo "ACADEMY_TEST_POSTGRES_IMAGE=$pg_image"
step=image-build
docker build --pull=false -t "$image" "$src"
echo ACADEMY_CANDIDATE_IMAGE_BUILT
step=sealed-english-corpus
# Pipe the verified script instead of bind-mounting it: an operator's umask 077
# must not prevent the unprivileged image UID from reading the verifier.
grep '^COURSE_KEY=' "$tmp/legacy.env" > "$tmp/translation.env"
docker run --rm -i --network none --read-only --env-file "$tmp/translation.env" --memory 384m --cpus 1 --entrypoint node "$image" --input-type=module - verify /app/academy.enc < "$src/ops/translation-corpus.mjs"
rm -f "$tmp/translation.env"
echo ACADEMY_SEALED_ENGLISH_ACCEPTANCE_OK
step=postgres-network
docker network create --internal "$network" >/dev/null
echo ACADEMY_TEST_NETWORK_READY
step=postgres-start
docker run -d --name "$db" --network "$network" --env-file "$tmp/pg.env" --memory 512m --cpus 1 --tmpfs /var/lib/postgresql/data:rw,size=512m "$pg_image" >/dev/null
echo ACADEMY_TEST_POSTGRES_STARTED
step=postgres-readiness
# Wait for the final real TCP server, not the image's temporary bootstrap server.
ready=false
for i in {1..120}; do
 if [[ "$(docker inspect --format '{{.State.Running}}' "$db")" != true ]]; then echo ACADEMY_TEST_POSTGRES_EXITED; exit 1; fi
 if docker exec "$db" pg_isready -h 127.0.0.1 -U academy_ci_admin -d postgres >/dev/null 2>&1; then ready=true; break; fi
 sleep 1
done
if [[ "$ready" != true ]]; then echo ACADEMY_TEST_POSTGRES_READINESS_TIMEOUT; exit 1; fi
echo ACADEMY_TEST_POSTGRES_TCP_READY
step=postgres-role
docker exec -i "$db" psql -X -v ON_ERROR_STOP=1 -U academy_ci_admin -d postgres <"$tmp/role.sql" >/dev/null
echo ACADEMY_TEST_POSTGRES_ROLE_READY
# Generate a short-lived synthetic TLS fixture on the host. Mount only the
# public CA, leaf certificate and disposable leaf key into the V2 test container.
# No production image dependency, credentials, or private CA key are copied.
step=broker-tls-fixture
mkdir -m 0700 "$tmp/broker-tls-build"
mkdir -m 0755 "$tmp/broker-tls-fixture"
(
 cd "$tmp/broker-tls-build"
 openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj '/CN=Academy synthetic CA' -addext 'basicConstraints=critical,CA:TRUE' -addext 'keyUsage=critical,keyCertSign,cRLSign' -addext 'subjectKeyIdentifier=hash' -keyout ca.key -out ca.crt >/dev/null 2>&1
 openssl req -new -newkey rsa:2048 -nodes -subj '/CN=harrab-commerce.internal' -keyout server.key -out server.csr >/dev/null 2>&1
 cat > ext <<'TLS'
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid:always
subjectAltName=DNS:harrab-commerce.internal
TLS
 openssl x509 -req -in server.csr -CA ca.crt -CAkey ca.key -CAcreateserial -days 1 -extfile ext -out server.crt >/dev/null 2>&1
 openssl verify -x509_strict -purpose sslserver -CAfile ca.crt server.crt >/dev/null
 install -m 0444 ca.crt server.crt server.key "$tmp/broker-tls-fixture/"
)
echo ACADEMY_PRIVATE_BROKER_TEST_CERT_READY
run(){
 label=$1;shift
 step="test-$label-$1"
 echo "ACADEMY_ACCEPTANCE_RUNNING=$label $1"
 local -a extra=()
 if [[ "${ACADEMY_MOUNT_BROKER_TLS_FIXTURE:-0}" == 1 ]]; then extra+=(--mount "type=bind,src=$tmp/broker-tls-fixture,dst=/run/academy-broker-tls-fixture,readonly"); fi
 docker run --rm --network "$network" --env-file "$tmp/$label.env" --memory 1100m --memory-swap 1400m --cpus 1 --mount "type=bind,src=$src/tests,dst=/app/tests,readonly" "${extra[@]}" --entrypoint node "$image" "$@"
}
run legacy --test tests/academy-redesign.test.mjs tests/ecosystem-ui.test.mjs tests/brand-motion.test.mjs tests/workspace-redesign.test.mjs tests/studio-v3.test.mjs tests/product-p01.test.mjs tests/product-p02.test.mjs tests/product-p03.test.mjs tests/product-ide-storage.test.mjs tests/product-p04.test.mjs tests/product-p05.test.mjs tests/public-seo.test.mjs
echo ACADEMY_WORKSPACE_UI_REGRESSION_OK
v2tests=()
for t in "$src"/tests/v2-*.test.mjs; do v2tests+=("tests/${t##*/}"); done
test "${#v2tests[@]}" -ge 20
ACADEMY_MOUNT_BROKER_TLS_FIXTURE=1 run legacy --test "${v2tests[@]}"
echo ACADEMY_V2_POLICY_REGRESSION_OK
run legacy tests/test-academy.mjs
echo ACADEMY_REAL_ENCRYPTED_CURRICULUM_TESTS_OK
run deployment tests/deploy.mjs
echo ACADEMY_REAL_DOCKER_DEPLOYMENT_TESTS_OK
run activation tests/v2-activation-postgres.mjs
echo ACADEMY_REAL_RELEASE_ACTIVATION_TESTS_OK
run curriculum tests/v2-real-curriculum.mjs
echo ACADEMY_REAL_FULL_CURRICULUM_ACTIVATION_OK
run profile tests/product-profile-postgres.mjs
echo ACADEMY_PRODUCT_PROFILE_ACCEPTANCE_OK
run ide tests/product-ide-postgres.mjs
echo ACADEMY_PRODUCT_IDE_STORAGE_ACCEPTANCE_OK
echo ACADEMY_V2_ISOLATED_ACCEPTANCE_OK
