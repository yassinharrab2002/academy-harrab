#!/usr/bin/env bash
# Operator-run on Harrab's Debian host. Read production using pg_dump only.
# Restore verification is exclusively in a new disposable PostgreSQL container.
set -Eeuo pipefail
umask 077
export LC_ALL=C
test "$(id -u)" = 0
test "$(hostname -s)" = harrab-server
for bin in docker python3 gpg tar sha256sum flock; do command -v "$bin" >/dev/null; done
exec 9>/run/lock/harrab-local-release-ci.lock
flock -w 60 9
test "$(df -k --output=avail /var/lib/docker | tail -1)" -ge 3145728
test "$(awk '/MemAvailable:/{print $2}' /proc/meminfo)" -ge 1000000 || { echo ACADEMY_BACKUP_RAM_GUARD; exit 1; }
backup=/var/backups/academy
keydir=/var/lib/academy-backup
install -d -m 700 "$backup" "$keydir"
install -d -m 755 "$backup/status"
key="$keydir/backup.key"
if [[ ! -e "$key" ]]; then
 python3 - "$key" <<'PY'
import os,secrets,sys
fd=os.open(sys.argv[1],os.O_WRONLY|os.O_EXCL|os.O_CREAT,0o600)
with os.fdopen(fd,'w') as f:f.write(secrets.token_hex(32)+'\n')
PY
 echo ACADEMY_BACKUP_KEY_CREATED_SAVE_OFFLINE_SECURELY
fi
test -f "$key" && test ! -L "$key" && test "$(stat -c '%u:%a' "$key")" = 0:600
test "$(awk 'END{print NR}' "$key")" = 1
tag=academy-backup-$(date -u +%Y%m%d%H%M%S)-$$
# Dump/restore may contain private bytes: root-only temporary directories on disk,
# not the host's limited /run tmpfs; only encrypted artifact persists.
tmp=$(mktemp -d "$backup/.work.XXXXXX")
restore="$tag-restore"
artifact="$backup/$tag.tar.gpg"
step=identity
cleanup(){
 rc=$?;trap - EXIT
 if [[ "$(docker inspect --format '{{index .Config.Labels "academy.backup.id"}}' "$restore" 2>/dev/null || true)" == "$tag" ]]; then docker rm -f "$restore" >/dev/null 2>&1 || true; fi
 rm -rf -- "$tmp"
 if ((rc!=0));then echo "ACADEMY_BACKUP_FAILED_STEP=$step";fi
 echo "ACADEMY_BACKUP_EXIT=$rc";exit "$rc"
}
trap cleanup EXIT
mkdir -m 700 "$tmp/payload" "$tmp/check" "$tmp/gpg"
# Never log the production environment. Only copy DB connection parameters to a
# temporary client env file and only recovery-critical keys into encrypted payload.
cid=$(python3 - "$tmp" <<'PY'
import subprocess,json,sys,re,pathlib,secrets
from urllib.parse import urlsplit,parse_qs,unquote
p=pathlib.Path(sys.argv[1])
matches=[]
for cid in subprocess.check_output(['docker','ps','-q'],text=True).split():
 env=json.loads(subprocess.check_output(['docker','inspect','--format','{{json .Config.Env}}',cid],text=True))
 d=dict(x.split('=',1) for x in env if '=' in x)
 if d.get('PUBLIC_URL','').rstrip('/')=='https://academy.harrab-cloud.space':matches.append((cid,d))
if len(matches)!=1:raise SystemExit('ACADEMY_BACKUP_RUNTIME_NOT_UNIQUE')
cid,d=matches[0]
u=urlsplit(d.get('DATABASE_URL',''))
dbname=unquote(u.path[1:]);username=unquote(u.username or '');password=unquote(u.password or '')
if u.scheme not in ('postgres','postgresql') or not u.hostname or not re.fullmatch('[a-z][a-z0-9_]{0,62}',dbname) or dbname in ('postgres','template0','template1') or dbname.startswith('harrab_cloud') or not username or not password:raise SystemExit('ACADEMY_BACKUP_INVALID_DEDICATED_DB')
query=parse_qs(u.query)
if set(query)-{'sslmode'}:raise SystemExit('ACADEMY_BACKUP_DB_OPTIONS_UNSUPPORTED')
sslmode=query.get('sslmode',['prefer'])
if len(sslmode)!=1 or sslmode[0] not in ['disable','allow','prefer','require','verify-ca','verify-full']:raise SystemExit('ACADEMY_BACKUP_DB_SSLMODE_INVALID')
values={'PGHOST':u.hostname,'PGPORT':str(u.port or 5432),'PGDATABASE':dbname,'PGUSER':username,'PGPASSWORD':password,'PGSSLMODE':sslmode[0],'PGCONNECT_TIMEOUT':'10','PGOPTIONS':'-c default_transaction_read_only=on -c statement_timeout=300000'}
if any('\r' in v or '\n' in v or '\x00' in v for v in values.values()):raise SystemExit('ACADEMY_BACKUP_DB_VALUE_INVALID')
(p/'pg.env').write_text(''.join(k+'='+v+'\n' for k,v in values.items()))
course=d.get('COURSE_KEY','');totp=d.get('ACADEMY_TOTP_KEY','')
if not re.fullmatch('[a-fA-F0-9]{64}',course) or (totp and not re.fullmatch('[a-fA-F0-9]{64}',totp)):raise SystemExit('ACADEMY_BACKUP_RECOVERY_KEYS_INVALID')
(p/'payload'/'recovery.env').write_text('COURSE_KEY='+course+'\nACADEMY_TOTP_KEY='+totp+'\n')
(p/'restore.env').write_text('POSTGRES_USER=academy_verify_admin\nPOSTGRES_PASSWORD='+secrets.token_hex(24)+'\nPOSTGRES_DB=academy_backup_check\n')
print(cid)
PY
)
echo ACADEMY_BACKUP_RUNTIME_VERIFIED
pg_image=
for img in postgres:16 postgres:16-bookworm postgres:16-alpine; do if docker image inspect "$img" >/dev/null 2>&1;then pg_image="$img";break;fi;done
test -n "$pg_image" || { echo ACADEMY_BACKUP_POSTGRES16_IMAGE_REQUIRED;exit 1; }
step=production-dump
# Shared network namespace only; no production filesystem, no host port, no writes.
docker run --rm --network "container:$cid" --cap-drop ALL --security-opt=no-new-privileges --memory 256m --cpus 1 --env-file "$tmp/pg.env" --entrypoint pg_dump "$pg_image" --format=custom --schema=academy --no-owner --no-acl --lock-wait-timeout=5s > "$tmp/payload/db.dump"
test -s "$tmp/payload/db.dump"
docker cp "$cid":/app/academy.enc "$tmp/payload/academy.enc" >/dev/null
chmod 600 "$tmp/payload/"*
(cd "$tmp/payload";sha256sum db.dump academy.enc recovery.env > manifest.sha256)
echo ACADEMY_BACKUP_DUMP_READY
step=encrypt
# GPG symmetric integrity-protected AES256; no key or passphrase in args/logs.
tar -C "$tmp/payload" -cf - db.dump academy.enc recovery.env manifest.sha256 | gpg --homedir "$tmp/gpg" --batch --yes --pinentry-mode loopback --no-symkey-cache --passphrase-file "$key" --symmetric --cipher-algo AES256 --compress-algo none --output "$artifact.pending"
test -s "$artifact.pending"
step=decrypt-verify
gpg --homedir "$tmp/gpg" --batch --pinentry-mode loopback --no-symkey-cache --passphrase-file "$key" --decrypt "$artifact.pending" | tar -C "$tmp/check" --no-same-owner --no-same-permissions -xf - db.dump academy.enc recovery.env manifest.sha256
(cd "$tmp/check";sha256sum -c manifest.sha256 >/dev/null)
echo ACADEMY_BACKUP_ENCRYPTED_CHECKSUM_OK
step=isolated-restore-start
# Deliberate no network, no published port, no production DB URL or volume.
docker run -d --name "$restore" --label "academy.backup.id=$tag" --network none --memory 700m --cpus 1 --tmpfs /var/lib/postgresql/data:rw,size=600m --env-file "$tmp/restore.env" "$pg_image" >/dev/null
ready=false
for i in {1..120}; do
 if [[ "$(docker inspect --format '{{.State.Running}}' "$restore")" != true ]];then echo ACADEMY_BACKUP_RESTORE_CONTAINER_EXITED;exit 1;fi
 if docker exec "$restore" pg_isready -h 127.0.0.1 -U academy_verify_admin -d academy_backup_check >/dev/null 2>&1;then ready=true;break;fi
 sleep 1
done
test "$ready" = true
step=isolated-restore
docker exec -i "$restore" pg_restore --exit-on-error --no-owner --no-acl -U academy_verify_admin -d academy_backup_check < "$tmp/check/db.dump" >/dev/null
migrations=$(docker exec "$restore" psql -X -U academy_verify_admin -d academy_backup_check -v ON_ERROR_STOP=1 -Atqc "SELECT count(*) FROM academy.schema_history")
[[ "$migrations" =~ ^[0-9]+$ ]] && test "$migrations" -ge 5
docker exec "$restore" psql -X -U academy_verify_admin -d academy_backup_check -v ON_ERROR_STOP=1 -Atqc "SELECT count(*) FROM academy.users; SELECT count(*) FROM academy.identities; SELECT count(*) FROM academy.records;" > "$tmp/check/counts"
test "$(awk 'END{print NR}' "$tmp/check/counts")" = 3
echo "ACADEMY_BACKUP_ISOLATED_RESTORE_OK migrations=$migrations"
step=status
mv -- "$artifact.pending" "$artifact"
digest=$(sha256sum "$artifact" | awk '{print $1}')
size=$(stat -c %s "$artifact")
python3 - "$backup/status" "$migrations" "$digest" "$size" <<'PY'
import sys,pathlib,json,time,os,tempfile
p=pathlib.Path(sys.argv[1]);now=int(time.time())
d={'schema':1,'verified_at':now,'migrations':int(sys.argv[2]),'artifact_sha256':sys.argv[3],'encrypted_bytes':int(sys.argv[4]),'restore_verified':True}
fd,tmp=tempfile.mkstemp(dir=p,prefix='.status-',suffix='.json')
with os.fdopen(fd,'w') as f:json.dump(d,f);f.flush();os.fsync(f.fileno())
os.chmod(tmp,0o644);os.replace(tmp,p/'status.json')
PY
echo "ACADEMY_BACKUP_VERIFIED path=$artifact sha256=$digest"
