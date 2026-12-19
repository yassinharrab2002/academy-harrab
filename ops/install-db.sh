#!/bin/bash
set -euo pipefail
umask 077
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
[[ $EUID == 0 ]]
for cmd in docker systemctl openssl flock; do command -v "$cmd" >/dev/null; done
docker info >/dev/null
exec 9>/run/academy-harrab-install.lock
flock -n 9
dir=/etc/academy-harrab
net=academy-harrab-net
db=academy-harrab-postgres
vol=academy-harrab-pg16
unit=academy-harrab-network.service
image=postgres:16-alpine
docker image inspect "$image" >/dev/null 2>&1 || docker pull "$image"
if [[ ! -e $dir ]]; then
 for pair in "network $net" "volume $vol" "container $db"; do
  if docker ${pair% *} inspect "${pair#* }" &>/dev/null; then echo "Already exists: $pair"; exit 1; fi
 done
 [[ ! -e /etc/systemd/system/$unit ]]
 mkdir -m 700 "$dir"
 openssl rand -hex 16 >"$dir/id"
 printf 'POSTGRES_PASSWORD=%s\n' "$(openssl rand -hex 32)" >"$dir/init"
 openssl rand -hex 32 >"$dir/runtime"
fi
cd "$dir"
id=$(cat id)
pw=$(cat runtime)
[[ $id =~ ^[0-9a-f]{32}$ && $pw =~ ^[0-9a-f]{64}$ && -s init ]]
label=space.harrab.academy.instance
owned(){
 local field=Labels
 if [[ $1 == container ]]; then field=Config.Labels; fi
 [[ $(docker "$1" inspect -f "{{index .$field \"$label\"}}" "$2") == "$id" ]] || { echo "Unexpected $1 $2"; exit 1; }
}
docker network inspect "$net" &>/dev/null || docker network create --label "$label=$id" "$net" >/dev/null
owned network "$net"
if ! docker volume inspect "$vol" &>/dev/null; then
 [[ ! -e DATABASE_URL ]] || { echo 'Missing database volume. Restore backup.'; exit 1; }
 docker volume create --label "$label=$id" "$vol" >/dev/null
fi
owned volume "$vol"
if ! docker container inspect "$db" &>/dev/null; then
 docker run -d --name "$db" --label "$label=$id" --restart unless-stopped \
  --network "$net" --env-file init -v "$vol:/var/lib/postgresql/data" \
  "$image" -c shared_buffers=32MB -c max_connections=24 -c work_mem=2MB >/dev/null
fi
owned container "$db"
[[ $(docker inspect -f '{{.State.Running}}' "$db") == true ]] || docker start "$db" >/dev/null
for i in {1..90}; do
 if docker exec "$db" pg_isready -h 127.0.0.1 -U postgres -q; then break; fi
 sleep 1
done
sql(){ docker exec -i "$db" psql -XqAt -U postgres -d postgres -v ON_ERROR_STOP=1 "$@"; }
if [[ $(sql -c "SELECT count(*) FROM pg_roles WHERE rolname='academy_runtime'") == 0 ]]; then
 sql -c 'CREATE ROLE academy_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS'
fi
if [[ $(sql -c "SELECT count(*) FROM pg_authid WHERE rolname='academy_runtime' AND rolpassword IS NULL") == 1 ]]; then
 printf '%s\n%s\n' "$pw" "$pw" | sql -c '\password academy_runtime'
fi
if [[ $(sql -c "SELECT count(*) FROM pg_database WHERE datname='academy_harrab'") == 0 ]]; then
 sql -c 'CREATE DATABASE academy_harrab OWNER academy_runtime'
fi
testdb=$(PGPASSWORD="$pw" docker run --rm --network "$net" -e PGPASSWORD "$image" psql -XAtw -h "$db" -U academy_runtime -d academy_harrab -c "SELECT current_database(),current_user,rolsuper,rolcreatedb,rolcreaterole,rolbypassrls,has_database_privilege(current_database(),'CREATE') FROM pg_roles WHERE rolname=current_user")
[[ $testdb == 'academy_harrab|academy_runtime|f|f|f|f|t' ]]
printf 'DATABASE_URL=postgresql://academy_runtime:%s@%s:5432/academy_harrab\n' "$pw" "$db" >DATABASE_URL
cat >watch <<'WATCH'
#!/bin/bash
set -euo pipefail
net=academy-harrab-net
app=dockpanel-git-academy-harrab
attach(){
 local state name image networks
 state=$(docker inspect --type container -f '{{.Name}} {{.Config.Image}} {{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}' "$1") || return 0
 read -r name image networks <<<"$state"
 case "$name" in "/$app"|"/$app.blue"|"/$app-blue") ;; *) return 0;; esac
 [[ $image == "$app:"* && " $networks " != *" $net "* ]] || return 0
 docker network connect "$net" "$1" || return 1
}
since=$(date +%s)
for cid in $(docker ps -q --filter "name=$app"); do attach "$cid"; done
docker events --since "$since" --filter type=container --filter event=start --format '{{.Actor.ID}}' |
while read -r cid; do attach "$cid"; done
WATCH
chmod 700 watch
cat >/etc/systemd/system/$unit <<'UNIT'
[Unit]
Description=Join Academy Harrab Git Deploy to its database network
After=docker.service
Wants=docker.service
[Service]
ExecStart=/bin/bash /etc/academy-harrab/watch
Restart=always
RestartSec=3
NoNewPrivileges=yes
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable "$unit"
systemctl restart "$unit"
sleep 2
systemctl is-active --quiet "$unit"
echo 'ACADEMY_DB_OK | academy_harrab | academy_runtime | network watcher active'
