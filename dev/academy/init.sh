#!/bin/bash
# Builds the AI Academy dev bench on first start, then just runs it.
# This repo (/workspace/lms) is linked in, so edits on the host are live here.
# Frappe is a normal clone of the host's version-16 checkout (/workspace/frappe):
# its build tooling follows real paths and breaks if apps/frappe is a link.
set -e

SITE=academy.localhost
BENCH=/home/frappe/frappe-bench

if [ -f "$BENCH/sites/$SITE/site_config.json" ]; then
	echo "Bench already exists, starting it"
	cd "$BENCH"
	exec bench start
fi

echo "Creating the bench..."
rm -rf "$BENCH"

# The bench image's MariaDB client insists on TLS by default; keep local dev simple.
printf "[client]\nskip-ssl\n" > ~/.my.cnf
# The mounted repos belong to the host user, not `frappe`; let git use them.
git config --global --add safe.directory '*'

# Clone Frappe from the mounted checkout (no network) and build its assets.
bench init --frappe-path /workspace/frappe --frappe-branch version-16 \
	--skip-redis-config-generation --no-backups "$BENCH"
cd "$BENCH"

# Containers instead of localhost
bench set-mariadb-host mariadb
bench set-redis-cache-host redis://redis:6379
bench set-redis-queue-host redis://redis:6379
bench set-redis-socketio-host redis://redis:6379

# No local redis; no `watch` (the portal runs under `yarn dev` on the host).
# Frappe 16's `bench serve` already listens on 0.0.0.0, so Docker can reach it.
sed -i '/redis/d' ./Procfile
sed -i '/watch/d' ./Procfile

bench get-app payments --branch version-16

# Our fork, linked rather than cloned.
ln -s /workspace/lms apps/lms
uv pip install -q -e apps/lms --python env/bin/python
# apps.txt has no trailing newline; add one before appending.
grep -qx lms sites/apps.txt || { [ -n "$(tail -c1 sites/apps.txt)" ] && echo >> sites/apps.txt; echo lms >> sites/apps.txt; }

bench new-site "$SITE" \
	--force \
	--mariadb-root-password 123 \
	--admin-password admin \
	--mariadb-user-host-login-scope='%'

bench --site "$SITE" install-app payments
bench --site "$SITE" install-app lms
bench --site "$SITE" set-config developer_mode 1
bench --site "$SITE" clear-cache
bench use "$SITE"

exec bench start
