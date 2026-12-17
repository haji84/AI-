"""Non-native fixtures. No real profile, signing identity, or device is used."""
from datetime import datetime, timedelta, timezone
import hashlib
import importlib.util
import json
from pathlib import Path
import plistlib
import subprocess
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("owner_check", ROOT / "scripts/goriq-ios-owner-signing-check.py")
check = importlib.util.module_from_spec(spec)
spec.loader.exec_module(check)
NOW = datetime(2030, 1, 1, 0, tzinfo=timezone.utc)
TEAM = "FAKEDEV123"
CERT = b"SYNTHETIC_PRIVATE_MATERIAL"
KEY = hashlib.sha1(CERT).hexdigest().upper()


def profile(team=TEAM, bundle="com.haji84.jarvis.iosowner", hours=1, certs=(CERT,)):
    return {"TeamIdentifier": [team], "DeveloperCertificates": list(certs),
            "ExpirationDate": (NOW + timedelta(hours=hours)).replace(tzinfo=None),
            "Entitlements": {"application-identifier": team + "." + bundle,
                             "com.apple.developer.team-identifier": team}}


class SigningCheck(unittest.TestCase):
    def inspect(self, *rows, keys=(KEY,), fail=False, zone=timezone.utc, team=TEAM, outcome=None):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            for i, _ in enumerate(rows):
                (root / str(i)).write_bytes(b"fixture")

            def security(argv, **kwargs):
                self.assertEqual(argv[0], "/usr/bin/security")
                self.assertFalse(kwargs.get("shell"))
                self.assertIn("timeout", kwargs)
                self.assertTrue(kwargs["capture_output"])
                if argv[1] == "find-identity":
                    self.assertEqual(argv[2:], ["-v", "-p", "codesigning"])
                    data = "".join(f'  1) {k} "PRIVATE_NAME"\n' for k in keys)
                    data += f"    {len(keys)} valid identities found\n"
                    return subprocess.CompletedProcess(argv, int(fail), data.encode(), b"PRIVATE_LOG")
                self.assertEqual(argv[1:-1], ["cms", "-D", "-i"])
                row = rows[int(Path(argv[-1]).name)]
                return subprocess.CompletedProcess(argv, 0, plistlib.dumps(row) if row else b"invalid", b"")

            with patch.object(check.subprocess, "run", side_effect=security):
                result = check.inspect([root], NOW, zone, expected_team=team)
            self.assertFalse(result["activationAuthorized"])
            if outcome:
                self.assertEqual(result["workflowTeams"], outcome)
            public = json.dumps(result)
            for secret in (TEAM, "PRIVATE", str(root), KEY, KEY.lower(), "DIFFERENT1", "2030-"):
                self.assertNotIn(secret, public)
            return result["reason"]

    def test_zero_and_multiple_are_distinct(self):
        self.assertEqual(self.inspect(), "NO_PROFILES")
        self.assertEqual(self.inspect(profile(), keys=()), "NO_VALID_IDENTITY")
        self.assertEqual(self.inspect(profile(), profile("DIFFERENT1"), outcome="MULTIPLE"), "MULTIPLE_TEAMS")
        self.assertEqual(self.inspect(profile(), profile()), "ONE_MATCHING_TEAM")
        self.assertEqual(self.inspect(profile(), team="DIFFERENT1"), "PROJECT_TEAM_MISMATCH")

    def test_profile_failures_are_distinct(self):
        self.assertEqual(self.inspect(None), "PROFILE_READ_INCOMPLETE")
        self.assertEqual(self.inspect(profile(bundle="com.invalid.example")), "NO_OWNER_PROFILE")
        self.assertEqual(self.inspect(profile(hours=0)), "EXPIRED")
        self.assertEqual(self.inspect(profile(certs=[b"other"])), "NO_CERTIFICATE_MATCH")
        invalid = profile()
        invalid["TeamIdentifier"] = ["DIFFERENT1"]
        self.assertEqual(self.inspect(invalid), "INVALID_TEAM")
        self.assertEqual(self.inspect(profile(), fail=True), "IDENTITY_QUERY_FAILED")

    def test_more_than_one_distinct_key_is_visible_even_on_one_team(self):
        key2 = hashlib.sha1(b"other").hexdigest().upper()
        ambiguous = profile("DIFFERENT1", certs=[CERT, b"other"])
        self.assertEqual(self.inspect(ambiguous, keys=(KEY, key2), outcome="ZERO"), "MULTIPLE_IDENTITIES")
        self.assertEqual(self.inspect(profile(), profile(certs=[b"other"]), keys=(KEY, key2), outcome="ONE"),
                         "MULTIPLE_IDENTITIES")
        self.assertEqual(self.inspect(profile(), ambiguous, keys=(KEY, key2), outcome="ONE"), "MULTIPLE_IDENTITIES")

    def test_compare_existing_case_and_local_clock_without_selecting_a_key(self):
        self.assertEqual(self.inspect(profile(), keys=(KEY.lower(),), outcome="ZERO"), "IDENTITY_CASE_DIFFERENCE")
        self.assertEqual(self.inspect(profile(), zone=timezone(timedelta(hours=9)), outcome="ZERO"), "EXPIRY_ZONE_DIFFERENCE")
        self.assertEqual(self.inspect(profile(hours=-1), zone=timezone(timedelta(hours=-8)), outcome="ONE"),
                         "EXPIRY_ZONE_DIFFERENCE")

    def test_failure_is_not_a_partial_success(self):
        self.assertEqual(self.inspect(None, profile(), outcome="UNKNOWN"), "PROFILE_READ_INCOMPLETE")
        with patch.object(check.subprocess, "run", side_effect=subprocess.TimeoutExpired("PRIVATE", 1)):
            result = check.inspect([], NOW)
        self.assertEqual(result["reason"], "IDENTITY_QUERY_FAILED")
        self.assertNotIn("PRIVATE", json.dumps(result))

    def test_platform_guard(self):
        with patch.object(check.sys, "platform", "win32"), patch.object(check.subprocess, "run") as security:
            self.assertEqual(check.run()["reason"], "MAC_REQUIRED")
            security.assert_not_called()

    def test_unexpected_identity_output_never_reports_zero_or_one(self):
        for raw in (b"", b"unexpected", b"1) malformed\n0 valid identities found",
                    f"1) {KEY}\n2 valid identities found".encode()):
            with patch.object(check, "security", return_value=raw):
                self.assertEqual(check.inspect([], NOW), check.report("IDENTITY_OUTPUT_UNREADABLE"))

    def test_unknown_and_partial_observations_never_look_ready(self):
        with patch.object(check.time, "monotonic", side_effect=[0, 46]):
            self.assertEqual(self.inspect(profile()), "PROFILE_SCAN_LIMIT")
        with patch.object(Path, "is_symlink", return_value=True):
            self.assertEqual(self.inspect(profile()), "PROFILE_READ_INCOMPLETE")
        with patch.object(check.sys, "platform", "darwin"), patch.object(
                check, "inspect", side_effect=OSError("PRIVATE")):
            self.assertEqual(check.run(), {"reason": "PROFILE_READ_INCOMPLETE", "activationAuthorized": False,
                                           "workflowTeams": "UNKNOWN"})


if __name__ == "__main__":
    unittest.main()
