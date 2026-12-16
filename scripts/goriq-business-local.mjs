// Owner-only offline comparison. No network, accounts, payments or model calls.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { compareBusinessPortfolios } from "../src/gai/business-comparison.ts";

const fields = ["minimum", "normal", "decision", "nearLower", "nearUpper", "annualTarget"];

function validate(profile) {
  if (!profile || Object.keys(profile).length !== fields.length ||
      fields.some(key => !Object.hasOwn(profile, key) || !Number.isSafeInteger(profile[key]) || profile[key] <= 0) ||
      profile.minimum > profile.normal || profile.normal > profile.decision || profile.nearLower > profile.nearUpper) {
    throw new Error("Invalid private targets");
  }
  return profile;
}

// Bind the private profile to the current Windows account. Profile creation
// never overwrites an existing file. Neither path nor values are CLI arguments.
const vault = String.raw`
$ErrorActionPreference = 'Stop'
try {
  $dir = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'GORIQ'
  if (!(Test-Path -LiteralPath $dir -PathType Container)) { throw 'missing' }
  if ((Get-Item -LiteralPath $dir -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'link' }
  $path = Join-Path $dir 'private-business.v1.dpapi'
  [void][Reflection.Assembly]::Load('System.Security, Version=4.0.0.0, Culture=neutral, PublicKeyToken=b03f5f7f11d50a3a')
  $scope = [Security.Cryptography.DataProtectionScope]::CurrentUser
  $line = [Console]::In.ReadLine()
  if ($line) {
    $bytes = [Security.Cryptography.ProtectedData]::Protect([Text.Encoding]::UTF8.GetBytes($line), $null, $scope)
    $file = [IO.File]::Open($path, 'CreateNew', 'Write', 'None')
    try { $file.Write($bytes,0,$bytes.Length); $file.Flush($true) } finally { $file.Dispose() }
  }
  $item = Get-Item -LiteralPath $path -Force
  if (($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $item.Length -gt 16384) { throw 'invalid' }
  $secret = [Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($path), $null, $scope)
  [Console]::Out.Write([Text.Encoding]::UTF8.GetString($secret))
} catch { exit 1 }`;

function localProfile(input) {
  if (process.platform !== "win32") throw new Error("Windows required");
  const shell = join(process.env.SystemRoot, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
  const result = spawnSync(shell, ["-NoProfile", "-NonInteractive", "-Command", vault], {
    windowsHide: true, timeout: 10000, encoding: "utf8", input: input ? JSON.stringify(validate(input)) : "",
  });
  if (result.status !== 0) throw new Error("Profile unavailable");
  const profile = validate(JSON.parse(result.stdout));
  if (input && !fields.every(key => profile[key] === input[key])) throw new Error("Readback mismatch");
  return profile;
}

export function compareLocally(input, profile) {
  validate(profile);
  const personal = input.personal ?? {};
  if (typeof personal !== "object" || Array.isArray(personal) ||
      Object.keys(personal).some(k => !["monthlyNet", "annualNet"].includes(k))) throw new Error("Invalid actuals");
  const result = compareBusinessPortfolios({ ...input, personal: { ...personal, annualTarget: profile.annualTarget } });
  const monthly = personal.monthlyNet;
  const thresholds = Object.fromEntries(fields.slice(0, -1).map(key =>
    [key, monthly == null ? null : monthly >= profile[key]]));
  return { ...result, personal: { annualTargetExceeded: result.personal.annualTargetExceeded, thresholds },
    retirementDecision: "owner-only" };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const mode = process.argv[2];
    if (!["init", "status", "compare"].includes(mode) || process.argv.length !== 3) throw new Error();
    const input = mode === "status" ? null : JSON.parse(readFileSync(0, "utf8").replace(/^\uFEFF/, ""));
    const profile = localProfile(mode === "init" ? validate(input) : null);
    console.log(JSON.stringify(mode === "compare" ? compareLocally(input, profile) : { profileVerified: true }));
  } catch {
    console.error("非公開設定または入力を確認できません。既存設定は上書きしません。");
    process.exitCode = 1;
  }
}
