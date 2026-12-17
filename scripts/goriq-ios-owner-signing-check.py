"""Read-only diagnosis for iphone-owner-auto-update. Never sign, pair or select.
On the owner's Mac: python3 -I -B scripts/goriq-ios-owner-signing-check.py
"""
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import plistlib
import re
import subprocess
import sys
import time

BUNDLE = "com.haji84.jarvis.iosowner"


def report(reason, teams=None):
    # Never return names, fingerprints, teams, profile data, paths or stderr.
    outcome = "UNKNOWN" if teams is None else ("ZERO", "ONE", "MULTIPLE")[min(len(teams), 2)]
    return {"reason": reason, "workflowTeams": outcome, "activationAuthorized": False}


def security(*args):
    try:
        proc = subprocess.run(["/usr/bin/security", *args], capture_output=True,
                              stdin=subprocess.DEVNULL, timeout=5, check=False)
        return proc.stdout if proc.returncode == 0 else None
    except (OSError, subprocess.TimeoutExpired):
        return None


def inspect(roots, now, zone=None, expected_team=None):
    deadline = time.monotonic() + 45
    raw = security("find-identity", "-v", "-p", "codesigning")
    if raw is None:
        return report("IDENTITY_QUERY_FAILED")
    rows = re.findall(rb"(?m)^\s*\d+\)\s+([0-9A-Fa-f]{40})\b", raw)
    totals = re.findall(rb"(?m)^\s*(\d+) valid identities found\s*$", raw)
    if (len(totals) != 1 or totals[0] != str(len(rows)).encode()
            or set(rows) != set(re.findall(rb"\b[0-9A-Fa-f]{40}\b", raw))
            or len(rows) != len(re.findall(rb"(?m)^\s*\d+\)", raw))):
        return report("IDENTITY_OUTPUT_UNREADABLE")
    original = {value.decode("ascii") for value in rows}
    identities = {value.upper() for value in original}
    workflow_teams = set()
    if not identities:
        return report("NO_VALID_IDENTITY", workflow_teams)

    keys = set()
    scanned = 0
    owner = valid_team = current = case_diff = zone_diff = False
    for root in roots:
        try:
            if root.is_symlink():
                return report("PROFILE_READ_INCOMPLETE")
            if not root.exists():
                continue
            entries = root.iterdir()
            for path in entries:
                if time.monotonic() >= deadline:
                    return report("PROFILE_SCAN_LIMIT")
                if path.name == ".DS_Store":
                    continue
                if path.is_symlink():
                    return report("PROFILE_READ_INCOMPLETE")
                if not path.is_file():
                    continue
                scanned += 1
                if scanned > 128 or path.stat().st_size > 4 * 1024 * 1024:
                    return report("PROFILE_SCAN_LIMIT")
                data = security("cms", "-D", "-i", str(path))
                try:
                    row = plistlib.loads(data or b"")
                    ent = row.get("Entitlements", {})
                    app = ent.get("application-identifier", "")
                    if not app.endswith("." + BUNDLE):
                        continue
                    owner = True
                    team_ids = row.get("TeamIdentifier")
                    if not isinstance(team_ids, list) or len(team_ids) != 1:
                        continue
                    team = team_ids[0]
                    if not re.fullmatch("[A-Z0-9]{10}", team) or ent.get("com.apple.developer.team-identifier") != team:
                        continue
                    valid_team = True
                    expires = row["ExpirationDate"]
                    if not isinstance(expires, datetime):
                        return report("PROFILE_READ_INCOMPLETE")
                    # plistlib returns naive UTC. The current workflow uses
                    # naive timestamp(), i.e. the host's local clock.
                    utc = expires if expires.tzinfo else expires.replace(tzinfo=timezone.utc)
                    local = expires.replace(tzinfo=zone) if zone and not expires.tzinfo else expires
                    certs = row["DeveloperCertificates"]
                    if not isinstance(certs, list) or any(not isinstance(c, bytes) for c in certs):
                        return report("PROFILE_READ_INCOMPLETE")
                    hashes = {hashlib.sha1(c).hexdigest().upper() for c in certs}
                    # Mirror the current selector separately from advisory
                    # differences. Count teams only after filtering each profile.
                    native = hashes & original
                    local_valid = local.timestamp() > now.timestamp()
                    if local_valid and len(native) == 1:
                        workflow_teams.add(team)
                    common = hashes & identities
                    if common and (utc > now) != local_valid:
                        zone_diff = True
                    if utc <= now:
                        continue
                    current = True
                    if common != native:
                        case_diff = True
                    keys.update(common)
                except (ValueError, KeyError, TypeError, AttributeError, OverflowError, plistlib.InvalidFileException):
                    return report("PROFILE_READ_INCOMPLETE")
        except OSError:
            return report("PROFILE_READ_INCOMPLETE")

    for condition, reason in (
        (not scanned, "NO_PROFILES"),
        (not owner, "NO_OWNER_PROFILE"),
        (not valid_team, "INVALID_TEAM"),
        (len(workflow_teams) > 1, "MULTIPLE_TEAMS"),
        (zone_diff, "EXPIRY_ZONE_DIFFERENCE"),
        (not current, "EXPIRED"),
        (case_diff, "IDENTITY_CASE_DIFFERENCE"),
        (len(keys) > 1, "MULTIPLE_IDENTITIES"),
        (workflow_teams and expected_team and expected_team not in workflow_teams, "PROJECT_TEAM_MISMATCH"),
    ):
        if condition:
            return report(reason, workflow_teams)
    return report("ONE_MATCHING_TEAM" if workflow_teams else "NO_CERTIFICATE_MATCH", workflow_teams)


def run():
    if sys.platform != "darwin":
        return report("MAC_REQUIRED")
    try:
        library = Path.home() / "Library"
        roots = (library / "Developer/Xcode/UserData/Provisioning Profiles",
                 library / "MobileDevice/Provisioning Profiles")
        source = Path(__file__).resolve().parents[1] / "apps/ios-owner/project.yml"
        team = None
        if source.is_file() and not source.is_symlink():
            found = re.findall(r"(?m)^\s*DEVELOPMENT_TEAM:\s*([A-Z0-9]{10})\s*$",
                               source.read_text(encoding="utf-8"))
            if len(found) == 1:
                team = found[0]
        return inspect(roots, datetime.now(timezone.utc), expected_team=team)
    except Exception:
        # Never emit a traceback containing an owner's path or CMS payload.
        return report("PROFILE_READ_INCOMPLETE")


if __name__ == "__main__":
    print(json.dumps(run(), sort_keys=True))
