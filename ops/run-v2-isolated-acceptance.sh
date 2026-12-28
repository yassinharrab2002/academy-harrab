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
mapfile -t running < <(docker ps --format '{{.ID}} {{.Ports}}' | awk '$0 ~ /:7001->3000\/tcp/ {print $1}')
test "${#running[@]}" -eq 1 || { echo ACADEMY_RUNTIME_CONTAINER_NOT_UNIQUE; exit 1; }
tag=academy-ci-$(date -u +%Y%m%d%H%M%S)-$$
network="$tag"
db="$tag-db"
image="$tag-app"
tmp=$(mktemp -d /run/academy-v2-acceptance.XXXXXX)
cleanup(){
 rc=$?
 trap - EXIT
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
docker inspect "${running[0]}" | python3 -c '
import json,sys,re,pathlib,secrets
container=json.load(sys.stdin)[0]
env=dict(x.split("=",1) for x in container["Config"]["Env"] if "=" in x)
if env.get("PUBLIC_URL","").rstrip("/")!="https://academy.harrab-cloud.space":raise SystemExit("ACADEMY_RUNTIME_IDENTITY_MISMATCH")
key=env.get("COURSE_KEY","")
if not re.fullmatch("[a-fA-F0-9]{64}",key):raise SystemExit("ACADEMY_COURSE_KEY_NOT_AVAILABLE_LOCALLY")
p=pathlib.Path(sys.argv[1]);db=sys.argv[2];admin=secrets.token_hex(24);runtime=secrets.token_hex(24)
(p/"pg.env").write_text("POSTGRES_USER=academy_ci_admin\nPOSTGRES_PASSWORD="+admin+"\nPOSTGRES_DB=postgres\n")
(p/"role.sql").write_text("CREATE ROLE academy_ci_runtime LOGIN NOSUPERUSER NOCREATEROLE NOBYPASSRLS PASSWORD "+chr(39)+runtime+chr(39)+";\n")
for label in ["legacy","deployment","activation"]:
 (p/(label+".env")).write_text("COURSE_KEY="+key+"\nACADEMY_TOTP_KEY="+secrets.token_hex(32)+"\nTEST_DATABASE_URL=postgresql://academy_ci_runtime:"+runtime+"@"+db+":5432/academy_test_"+label+"\nTEST_BOOTSTRAP_URL=postgresql://academy_ci_admin:"+admin+"@"+db+":5432/postgres\n")
' "$tmp" "$db"
echo ACADEMY_ISOLATED_CREDENTIALS_READY
docker image inspect postgres:16 >/dev/null 2>&1 || { echo ACADEMY_POSTGRES16_IMAGE_REQUIRED; exit 1; }
docker build --pull=false -t "$image" "$src"
echo ACADEMY_CANDIDATE_IMAGE_BUILT
docker network create --internal "$network" >/dev/null
docker run -d --name "$db" --network "$network" --env-file "$tmp/pg.env" --memory 512m --cpus 1 --tmpfs /var/lib/postgresql/data:rw,size=512m postgres:16 >/dev/null
for i in {1..60}; do
 if docker exec "$db" pg_isready -U academy_ci_admin -d postgres >/dev/null 2>&1; then break; fi
 sleep 1
done
docker exec "$db" pg_isready -U academy_ci_admin -d postgres >/dev/null
# Wait for the real TCP server, not the image's temporary bootstrap server.
for i in {1..60}; do
 if docker exec "$db" pg_isready -h 127.0.0.1 -U academy_ci_admin -d postgres >/dev/null 2>&1; then break; fi
 sleep 1
done
docker exec "$db" pg_isready -h 127.0.0.1 -U academy_ci_admin -d postgres >/dev/null
docker exec -i "$db" psql -X -v ON_ERROR_STOP=1 -U academy_ci_admin -d postgres <"$tmp/role.sql" >/dev/null
run(){
 label=$1;shift
 docker run --rm --network "$network" --env-file "$tmp/$label.env" --memory 1100m --memory-swap 1400m --cpus 1 --mount "type=bind,src=$src/tests,dst=/app/tests,readonly" --entrypoint node "$image" "$@"
}
run legacy tests/test-academy.mjs
echo ACADEMY_REAL_ENCRYPTED_CURRICULUM_TESTS_OK
run deployment tests/deploy.mjs
echo ACADEMY_REAL_DOCKER_DEPLOYMENT_TESTS_OK
run activation tests/v2-activation-postgres.mjs
echo ACADEMY_REAL_RELEASE_ACTIVATION_TESTS_OK
echo ACADEMY_V2_ISOLATED_ACCEPTANCE_OK
