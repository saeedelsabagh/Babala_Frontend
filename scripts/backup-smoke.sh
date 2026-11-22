#!/usr/bin/env bash
# Runs inside the backup image, exclusively against synthetic files and fake commands.
set -Eeuo pipefail
mkdir -p /tmp/mock-bin /tmp/remote /backups
cat > /tmp/mock-bin/mysqldump <<'SH'
#!/bin/bash
[[ "${FAIL_DUMP:-false}" != true ]] || exit 7
echo 'CREATE TABLE backup_test(id INT); INSERT INTO backup_test VALUES(1);'
SH
cat > /tmp/mock-bin/rclone <<'SH'
#!/bin/bash
set -eu
[[ "${FAIL_UPLOAD:-false}" != true ]] || exit 8
case "$1" in
 copyto) cp "$2" "/tmp/remote/${3##*/}" ;;
 check) name=$(basename "$(find /backups -name 'babala-*.sql.gz' | sort | tail -n 1)"); [[ "$(gzip -dc "/backups/$name")" == "$(gzip -dc "/tmp/remote/$name")" ]] ;;
 lsf) find /tmp/remote -maxdepth 1 -type f -printf '%f\n' ;;
 deletefile) rm -- "/tmp/remote/${2##*/}" ;;
 *) exit 9 ;;
esac
SH
cat > /tmp/mock-bin/date <<'SH'
#!/bin/bash
if [[ "${2:-}" == +%Y%m%dT%H%M%SZ ]]; then printf '20260101T0000%02dZ\n' "$TEST_SEQUENCE"; else /usr/bin/date "$@"; fi
SH
chmod +x /tmp/mock-bin/*
export PATH="/tmp/mock-bin:$PATH" DB_PASSWORD=synthetic R2_ENABLED=true
export R2_ENDPOINT=https://example.r2.cloudflarestorage.com R2_BUCKET=test-backups
export R2_ACCESS_KEY_ID=synthetic R2_SECRET_ACCESS_KEY=synthetic
touch /tmp/remote/do-not-delete.txt /backups/do-not-delete.txt
for sequence in {1..8}; do TEST_SEQUENCE=$sequence bash /opt/babala/backup.sh once; done
[[ $(find /backups -name 'babala-*.sql.gz' | wc -l) -eq 1 ]]
[[ $(find /tmp/remote -name 'babala-*.sql.gz' | wc -l) -eq 6 ]]
[[ -f /backups/babala-20260101T000008Z.sql.gz && -f /tmp/remote/babala-20260101T000003Z.sql.gz ]]
[[ -f /tmp/remote/do-not-delete.txt && -f /backups/do-not-delete.txt ]]
if FAIL_DUMP=true TEST_SEQUENCE=9 bash /opt/babala/backup.sh once; then echo 'Dump failure was ignored'; exit 1; fi
[[ -f /backups/babala-20260101T000008Z.sql.gz && ! -f /backups/babala-20260101T000009Z.sql.gz ]]
if FAIL_UPLOAD=true TEST_SEQUENCE=10 bash /opt/babala/backup.sh once; then echo 'Upload failure was ignored'; exit 1; fi
[[ $(find /tmp/remote -name 'babala-*.sql.gz' | wc -l) -eq 6 ]]
[[ -f /backups/babala-20260101T000010Z.sql.gz ]]
echo 'PASS: latest local, six remote, unrelated files preserved, failed dumps/uploads retain backups.'
