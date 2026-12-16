#!/usr/bin/env python3
"""Small dependency-free guard against common committed credential patterns."""

from __future__ import annotations

import re
import sys
from pathlib import Path


PATTERNS = (
    ("private key", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
    ("connection string", re.compile(r"(?:postgres|mysql|mongodb(?:\+srv)?):\/\/[^\s\"']+:[^\s\"']+@")),
    ("generic credential assignment", re.compile(
        r"(?i)\b(?:api[_-]?key|client[_-]?secret|access[_-]?token|refresh[_-]?token|password|secret[_-]?key)\s*[:=]\s*[\"'][^\"']{12,}[\"']"
    )),
    ("provider token", re.compile(r"\b(?:sk|pk|ghp|github_pat|xox[baprs])-[_A-Za-z0-9-]{12,}\b")),
)

SKIP_DIRS = {".git", ".next", "node_modules", "dist", "coverage"}
TEXT_SUFFIXES = {".js", ".ts", ".tsx", ".jsx", ".json", ".yml", ".yaml", ".toml", ".ini", ".env", ".md", ".py", ".properties"}


def files_to_scan(root: Path):
    for path in root.rglob("*"):
        if not path.is_file() or path.suffix not in TEXT_SUFFIXES:
            continue
        if any(part in SKIP_DIRS for part in path.parts):
            continue
        yield path


def masked(value: str) -> str:
    compact = value.strip().replace("\n", " ")
    return compact[:4] + "…" + compact[-4:] if len(compact) > 10 else "[redacted]"


def main() -> int:
    root = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
    findings = []
    for path in files_to_scan(root):
        try:
            lines = path.read_text(encoding="utf-8").splitlines()
        except UnicodeDecodeError:
            continue
        for line_no, line in enumerate(lines, 1):
            if "os.getenv" in line or "process.env." in line or "${" in line:
                continue
            for kind, pattern in PATTERNS:
                match = pattern.search(line)
                if match:
                    findings.append((path.relative_to(root), line_no, kind, masked(match.group(0))))
    if not findings:
        print("Secret scan passed: no credential patterns found.")
        return 0
    for path, line_no, kind, preview in findings:
        print(f"Potential {kind} in {path}:{line_no} ({preview})")
    print("Move values to environment variables and rotate any credential that was exposed.")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())

