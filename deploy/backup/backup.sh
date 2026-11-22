#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

backup_once() (
  mkdir -p /backups
  exec 9>/backups/.backup.lock
  flock -n 9 || { echo 'Another backup is running; skipped.'; exit 0; }
  local name="babala-$(date -u +%Y%m%dT%H%M%SZ).sql.gz"
  local final="/backups/$name" temp="/backups/.$name.partial"
  [[ ! -e "$final" ]] || { echo 'Backup name already exists.' >&2; exit 1; }
  trap '[[ -z "${temp:-}" ]] || rm -f -- "$temp"' EXIT
  export MYSQL_PWD="${DB_PASSWORD:?Missing DB_PASSWORD}"
  mysqldump --host="${DB_HOST:-database}" --user="${DB_USERNAME:-babala}" \
    --single-transaction --quick --no-tablespaces --routines --events --triggers \
    --set-gtid-purged=OFF --column-statistics=0 --hex-blob --default-character-set=utf8mb4 \
    "${DB_NAME:-babala_db}" | gzip -c > "$temp"
  gzip -t "$temp"
  mv -- "$temp" "$final"
  unset MYSQL_PWD
  echo "Created local backup: $name"

  if [[ "${R2_ENABLED:-false}" == true ]]; then
    : "${R2_ENDPOINT:?Missing R2_ENDPOINT}" "${R2_BUCKET:?Missing R2_BUCKET}"
    : "${R2_ACCESS_KEY_ID:?Missing R2_ACCESS_KEY_ID}" "${R2_SECRET_ACCESS_KEY:?Missing R2_SECRET_ACCESS_KEY}"
    [[ "$R2_ENDPOINT" == https://* ]] || { echo 'R2 requires HTTPS.' >&2; exit 1; }
    [[ "$R2_BUCKET" =~ ^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$ ]] || { echo 'Invalid bucket.' >&2; exit 1; }
    local prefix="${R2_PREFIX:-babala/database}"
    [[ "$prefix" =~ ^[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*$ ]] || { echo 'Invalid backup prefix.' >&2; exit 1; }
    export RCLONE_CONFIG_R2_TYPE=s3 RCLONE_CONFIG_R2_PROVIDER=Cloudflare
    export RCLONE_CONFIG_R2_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY"
    export RCLONE_CONFIG_R2_ENDPOINT="$R2_ENDPOINT" RCLONE_CONFIG_R2_NO_CHECK_BUCKET=true
    local remote="r2:$R2_BUCKET/$prefix" listing
    rclone copyto "$final" "$remote/$name" --retries 3
    # Verify the uploaded bytes before deleting any older remote snapshot.
    rclone check /backups "$remote" --include "$name" --one-way --download
    listing=$(rclone lsf "$remote" --files-only --max-depth 1)
    printf '%s\n' "$listing" | grep -E '^babala-[0-9]{8}T[0-9]{6}Z\.sql\.gz$' | sort -r | tail -n +7 | \
      while IFS= read -r old; do rclone deletefile "$remote/$old"; done
    echo 'R2 upload verified; retained the newest six backups.'
  fi

  # Only this application's completed SQL dumps can be removed; preserve the newest one.
  find /backups -maxdepth 1 -type f -name 'babala-*.sql.gz' -printf '%f\n' | \
    grep -E '^babala-[0-9]{8}T[0-9]{6}Z\.sql\.gz$' | sort -r | tail -n +2 | \
    while IFS= read -r old; do rm -- "/backups/$old"; done
  date -u +%FT%TZ > /backups/last-success.txt
)

case "${1:-loop}" in
  once) backup_once ;;
  loop)
    interval="${BACKUP_INTERVAL_SECONDS:-86400}"
    [[ "$interval" =~ ^[0-9]+$ && "$interval" -ge 60 ]] || { echo 'Invalid backup interval.' >&2; exit 1; }
    while true; do
      # A separate process keeps errexit active inside the backup function.
      set +e
      bash "$0" once
      result=$?
      set -e
      if ((result != 0)); then echo 'BACKUP FAILED: check backup service logs. Previous backups were retained.' >&2; fi
      sleep "$interval"
    done ;;
  *) echo 'Use once or loop.' >&2; exit 1 ;;
esac
