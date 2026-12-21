"""Run Django with the invoking interpreter against local PostgreSQL."""

import os
import re
import subprocess
import sys
from pathlib import Path


def load_env(path):
    """Load literal KEY=value lines; existing environment values take precedence."""
    if not path.exists():
        return
    for number, line in enumerate(path.read_text(encoding="utf-8-sig").splitlines(), 1):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        key, separator, value = line.partition("=")
        key, value = key.strip(), value.strip()
        if not separator or not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", key):
            raise ValueError(f"{path.name}:{number}: expected KEY=value")
        if value.startswith(('"', "'")):
            if len(value) < 2 or value[-1] != value[0]:
                raise ValueError(f"{path.name}:{number}: unmatched value quotes")
            value = value[1:-1]
        os.environ.setdefault(key, value)


def main():
    repository = Path(__file__).resolve().parent.parent
    backend = repository / "backend"
    try:
        load_env(repository / ".env")
    except ValueError as error:
        sys.exit(str(error))
    os.environ["POSTGRES_HOST"] = "127.0.0.1"
    os.environ.setdefault("POSTGRES_PORT", "5433")
    return subprocess.call(
        [sys.executable, str(backend / "manage.py"), *sys.argv[1:]],
        cwd=backend,
    )


if __name__ == "__main__":
    raise SystemExit(main())
