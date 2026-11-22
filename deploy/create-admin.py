#!/usr/bin/env python3
"""Bootstrap the first administrator, then remove bootstrap container settings."""
import argparse
import getpass
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--email", required=True)
    args = parser.parse_args()
    email = args.email.strip().lower()
    if not re.fullmatch(r"[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}", email):
        raise SystemExit("Invalid email.")
    root = Path(__file__).resolve().parent.parent
    if not (root / ".env.production").is_file():
        raise SystemExit("Configure .env.production first.")
    base = ["docker", "compose", "--env-file", ".env.production", "-f", "compose.yaml", "-f", "compose.nginx.yaml"]

    def query(sql):
        command = base + ["exec", "-T", "database", "sh", "-c",
            'MYSQL_PWD="$MYSQL_PASSWORD" mysql --user="$MYSQL_USER" --database="$MYSQL_DATABASE" --batch --skip-column-names']
        return subprocess.run(command, cwd=root, input=sql, text=True, capture_output=True, check=True).stdout.strip()

    admin_sql = "SELECT DISTINCT u.email FROM users u JOIN user_roles ur ON ur.user_id=u.id JOIN roles r ON r.id=ur.role_id WHERE r.name IN ('ADMIN','SUPER_ADMIN');"
    if query(admin_sql):
        raise SystemExit("An administrator already exists. No account or password was changed.")
    if query(f"SELECT id FROM users WHERE email='{email}';"):
        raise SystemExit("Email already belongs to an account. No role was changed.")
    password = getpass.getpass("Admin password (hidden): ")
    confirmation = getpass.getpass("Confirm password (hidden): ")
    if password != confirmation:
        raise SystemExit("Passwords do not match. No changes made.")
    if len(password) < 8 or len(password.encode()) > 72 or not any(c.isalpha() for c in password) or not any(c.isdigit() for c in password):
        raise SystemExit("Password needs at least 8 characters, letters and digits, at most 72 UTF-8 bytes.")

    environment = os.environ.copy()
    environment.update(BABALA_INITIAL_ADMIN_EMAIL=email, BABALA_INITIAL_ADMIN_PASSWORD=password, BABALA_INITIAL_ADMIN_NAME="مدير المنصة")
    override = {"services": {"backend": {"environment": {key: None for key in (
        "BABALA_INITIAL_ADMIN_EMAIL", "BABALA_INITIAL_ADMIN_PASSWORD", "BABALA_INITIAL_ADMIN_NAME")}}}}
    fd, filename = tempfile.mkstemp(prefix="babala-admin-", suffix=".json")
    attempted = False
    try:
        with os.fdopen(fd, "w") as file:
            json.dump(override, file)
        attempted = True
        subprocess.run(base + ["-f", filename, "up", "-d", "--no-deps", "--no-build", "--wait", "--wait-timeout", "150", "backend"], cwd=root, env=environment, check=True)
        for attempt in range(20):
            if email in query(admin_sql).splitlines():
                break
            time.sleep(0.5)
        else:
            raise RuntimeError("Administrator creation was not confirmed.")
        print("Administrator created: " + email)
    finally:
        environment.pop("BABALA_INITIAL_ADMIN_PASSWORD", None)
        environment.pop("BABALA_INITIAL_ADMIN_EMAIL", None)
        environment.pop("BABALA_INITIAL_ADMIN_NAME", None)
        try:
            if attempted:
                print("Removing bootstrap settings and restoring the normal backend service...")
                subprocess.run(base + ["up", "-d", "--no-deps", "--no-build", "--force-recreate", "--wait", "--wait-timeout", "150", "backend"], cwd=root, env=environment, check=True)
        finally:
            os.unlink(filename)
    print("Ready. Sign in on the website with this email and the password you entered.")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        raise SystemExit("Cancelled.")
    except (subprocess.CalledProcessError, RuntimeError) as error:
        raise SystemExit("Setup failed; check backend logs before retrying. " + str(error))
