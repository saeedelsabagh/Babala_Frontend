#!/usr/bin/env python3
"""Create server-only production settings without displaying credentials."""
import argparse
import getpass
import os
from pathlib import Path
import re
import secrets
import tempfile


def configure(path, domain, endpoint, bucket):
    if path.is_symlink():
        raise ValueError("Refusing to overwrite a symbolic link.")
    values = {}
    if path.exists():
        for line in path.read_text().splitlines():
            key, separator, value = line.partition("=")
            if separator and not key.lstrip().startswith("#"):
                values[key.strip()] = value.strip()

    def usable(key):
        value = values.get(key, "").strip("\"'")
        return bool(value and "CHANGE_ME" not in value)

    if not re.fullmatch(r"[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+", domain):
        raise ValueError("Supply the domain without https:// or a path.")
    if not re.fullmatch(r"https://[A-Za-z0-9.-]+\.cloudflarestorage\.com", endpoint):
        raise ValueError("Supply the R2 HTTPS endpoint without the bucket path.")
    if not re.fullmatch(r"[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]", bucket):
        raise ValueError("Invalid R2 bucket name.")

    defaults = {
        "BABALA_HTTP_PORT": "8090", "ACCOUNT_MAIL_ENABLED": "false",
        "MAIL_HOST": "smtp.gmail.com", "MAIL_PORT": "465",
        "MAIL_USERNAME": "", "MAIL_PASSWORD": "", "MAIL_FROM": "",
        "BACKUP_INTERVAL_SECONDS": "86400", "R2_PREFIX": "babala/database",
    }
    for key, value in defaults.items():
        if not usable(key):
            values[key] = value
    for key in ("DB_PASSWORD", "MYSQL_ROOT_PASSWORD", "JWT_SECRET"):
        if not usable(key):
            values[key] = secrets.token_hex(32)
    for key in ("R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"):
        if not usable(key):
            value = getpass.getpass(key + " (hidden): ").strip()
            if not re.fullmatch(r"[A-Za-z0-9_+/=-]{16,}", value):
                raise ValueError("Invalid or empty R2 key. No settings were changed.")
            values[key] = value
    values.update(SITE_DOMAIN=domain, R2_ENABLED="true", R2_ENDPOINT=endpoint, R2_BUCKET=bucket)

    # Atomic replacement, with restrictive permissions from file creation onward.
    fd, temporary = tempfile.mkstemp(prefix=".env.production.", dir=path.parent)
    try:
        os.fchmod(fd, 0o600)
        with os.fdopen(fd, "w") as output:
            output.write("\n".join(f"{key}={value}" for key, value in values.items()) + "\n")
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)
    print("Production settings saved (600). Existing passwords preserved. No secrets displayed.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--domain", required=True)
    parser.add_argument("--r2-endpoint", required=True)
    parser.add_argument("--r2-bucket", required=True)
    args = parser.parse_args()
    try:
        configure(Path(__file__).resolve().parent.parent / ".env.production", args.domain, args.r2_endpoint, args.r2_bucket)
    except (ValueError, KeyboardInterrupt, EOFError) as error:
        raise SystemExit(str(error) or "Cancelled; settings not saved.")
