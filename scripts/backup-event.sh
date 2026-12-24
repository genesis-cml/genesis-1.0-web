#!/bin/sh
# Run from a prepared independent distribution. Use an encrypted, off-site
# backup volume and a read-only R2 profile. Never include this volume in a ZIP.
set -eu
umask 077
: "${GENESIS_BACKUP_PATH:?Choose a private encrypted backup directory}"
: "${GENESIS_BUCKET:?Provide the private event bucket name}"
: "${CLOUDFLARE_ACCOUNT_ID:?Cloudflare account identifier required}"
case "$GENESIS_BACKUP_PATH" in /*) ;; *) echo 'Use an absolute destination' >&2; exit 1;; esac
stamp=$(date -u +%Y%m%dT%H%M%SZ)
dir="$GENESIS_BACKUP_PATH/$stamp"
mkdir -p "$dir"
./node_modules/.bin/wrangler d1 export DB --remote --output "$dir/database.sql"
aws s3 sync "s3://$GENESIS_BUCKET" "$dir/objects" --endpoint-url "https://$CLOUDFLARE_ACCOUNT_ID.r2.cloudflarestorage.com" --only-show-errors
test -s "$dir/database.sql"
(cd "$dir" && find database.sql objects -type f -exec sha256sum {} + >SHA256SUMS)
echo "Snapshot written to $dir. Verify a restore in staging."
