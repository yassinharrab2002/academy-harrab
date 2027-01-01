#!/usr/bin/env bash
# Operator: run only from a separately fetched, exact Academy candidate checkout.
# The existing isolated acceptance creates its own internal Docker network and
# disposable PostgreSQL; no live Academy/Cloud DB, broker secret or provider calls.
set -Eeuo pipefail
umask 077
export LC_ALL=C
test "$(hostname -s)" = harrab-server
test "$#" = 3
R=$(realpath "$1")
C=$2
SELF=$3
[[ "$SELF" =~ ^hc-academy-commerce-qa-[0-9]{14}\.service$ ]]
[[ "$C" =~ ^[0-9a-f]{40}$ ]]
test "$(git -c safe.directory="$R" -C "$R" rev-parse HEAD)" = "$C"
test -z "$(git -c safe.directory="$R" -C "$R" status --porcelain --untracked-files=all)"
test -f "$R/ops/run-v2-isolated-acceptance.sh"
for S in harrab-cloud harrab-mobile-api nginx docker; do systemctl is-active --quiet "$S"; done
echo ACADEMY_COMMERCE_PRODUCTION_SERVICES_ACTIVE
test "$(awk '/MemAvailable:/{print $2}' /proc/meminfo)" -ge 1700000 || { echo ACADEMY_COMMERCE_BLOCKED_MEMORY; exit 1; }
test "$(awk '/SwapFree:/{print $2}' /proc/meminfo)" -ge 600000 || { echo ACADEMY_COMMERCE_BLOCKED_SWAP; exit 1; }
test "$(df -Pk /var/lib/docker | awk 'NR==2{print $4}')" -ge 12000000 || { echo ACADEMY_COMMERCE_BLOCKED_DISK; exit 1; }
awk '/^some /{split($2,a,"=");s=a[2]} /^full /{split($2,a,"=");f=a[2]} END{exit !(s<15 && f<5)}' /proc/pressure/io || { echo ACADEMY_COMMERCE_BLOCKED_IO; exit 1; }
if systemctl list-units --type=service --state=running --no-legend 'hc-*qa-*' 'hc-*deploy-*' 'harrab-disk-*' | awk -v self="$SELF" '$1!=self {print $1}' | grep -q .; then echo ACADEMY_COMMERCE_WAIT_OTHER_WORK; exit 1; fi
# Only isolated fixture secrets are passed by acceptance internally. Existing
# production course encryption key is read locally by the established acceptance
# script, never printed or sent out. Broker credentials are deliberately absent.
env -i PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin HOME=/root LC_ALL=C /bin/bash "$R/ops/run-v2-isolated-acceptance.sh" "$R"
for S in harrab-cloud harrab-mobile-api nginx docker; do systemctl is-active --quiet "$S"; done
echo ACADEMY_COMMERCE_ALL_QA_OK
