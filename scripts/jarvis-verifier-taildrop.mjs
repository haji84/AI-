// Trusted host-only transport. No network provisioning, shell, receiver process,
// credential management or broad inbox reads. A send acknowledgement is not acceptance.
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHash, createPublicKey } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, realpathSync, writeFileSync } from "node:fs";
import { isIPv4 } from "node:net";
import { homedir } from "node:os";
import { assertExternalRuntimePath, readBoundedRuntimeFile } from "../src/orchestrator/resident-runtime-files.ts";

const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const valid = pin => typeof pin === "string" && /^[a-f0-9]{64}$/.test(pin);
const REFUSED = "VERIFIER_TRANSFER_DENIED";

function installedClient() {
  const candidates = process.platform === "win32" ? ["C:\\Program Files\\Tailscale\\tailscale.exe"]
    : process.platform === "darwin" ? ["/Applications/Tailscale.app/Contents/MacOS/Tailscale", "/opt/homebrew/bin/tailscale"] : [];
  const file = candidates.find(p => existsSync(p));
  assert.ok(file, "VERIFIER_TRANSFER_CLIENT_MISSING");
  const exe = realpathSync.native(file);
  assert.ok(exe === file || file === candidates[1] && /^\/opt\/homebrew\/Cellar\/tailscale\/[^/]+\/bin\/tailscale$/.test(exe), REFUSED);
  return (args, input) => {
    try {
      return execFileSync(exe, args, { input, cwd: homedir(), windowsHide: true, stdio: ["pipe","pipe","pipe"],
        env: { SystemRoot: process.env.SystemRoot, USERPROFILE: process.env.USERPROFILE, HOME: homedir(), LOCALAPPDATA: process.env.LOCALAPPDATA },
        maxBuffer: 2 * 1024 * 1024, timeout: input ? 60000 : 10000 }).toString("utf8");
    } catch { throw Error(input ? "VERIFIER_TRANSFER_UNCONFIRMED" : "VERIFIER_TRANSFER_CLIENT_UNAVAILABLE"); }
  };
}

// A stable host pin is mandatory. Display names and a previously observed IP
// never select a recipient. Re-resolve the current account and eligible device.
function destination(cli, host, peer, role) {
  assert.ok(valid(host) && valid(peer) && host !== peer, REFUSED);
  const state = JSON.parse(cli(["status","--json"]));
  const me = state.Self;
  const match = (device, pin, os) => device && typeof device.ID === "string" && device.ID.length > 0
    && sha(device.ID) === pin && device.OS === os && device.Online === true && !device.Tags?.length;
  const returning = role === "reply" || role === "pin";
  assert.ok(state.BackendState === "Running" && match(me, host, returning ? "macOS" : "windows")
    && Number.isSafeInteger(me.UserID) && me.UserID > 0, REFUSED);
  const devices = Object.values(state.Peer);
  const recipients = devices.filter(p => match(p, peer, returning ? "windows" : "macOS") && p.UserID === me.UserID);
  assert.equal(recipients.length, 1, REFUSED);
  const ips = recipients[0].TailscaleIPs.filter(ip => typeof ip === "string" && isIPv4(ip));
  assert.ok(ips.length === 1 && devices.filter(p => p.TailscaleIPs?.includes(ips[0])).length === 1, REFUSED);
  const targets = cli(["file","cp","--targets"]).split(/\r?\n/).filter(row => row.trim().split(/\s+/)[0] === ips[0]);
  assert.equal(targets.length, 1, REFUSED);
  return ips[0] + ":";
}

export function checkVerifierPeer(from, to, role) {
  assert.ok(["request","reply","pin"].includes(role), REFUSED);
  destination(installedClient(), from, to, role);
}

export function assertVerifierPublicKey(bytes) {
  // No arbitrary envelope, private key, extra PEM block, or trailing data.
  assert.ok(Buffer.isBuffer(bytes) && bytes.length === 113 && bytes.toString("ascii").startsWith("-----BEGIN PUBLIC KEY-----\n"), REFUSED);
  const key = createPublicKey(bytes);
  assert.ok(key.asymmetricKeyType === "ed25519" && bytes.equals(Buffer.from(key.export({format:"pem",type:"spki"}))), REFUSED);
}

export function transferName(role, digest) {
  assert.ok(valid(digest) && ["probe","request","reply","pin"].includes(role), REFUSED);
  if (role === "pin") return "goriq-pin-" + digest + ".pem";
  return "goriq-" + role + "-" + digest + (role === "reply" ? ".bin" : ".json");
}

// Exact bytes from the caller, never a CLI-supplied source path. The local
// intent is written before sending. An interrupted send needs reconciliation.
export async function deliverOnce({ role, bytes, requestSha256, from, to, journal, workspaces, assertCurrent, transport, expiresAt }) {
  const name = transferName(role, requestSha256);
  assert.ok(Buffer.isBuffer(bytes) && bytes.length > 0 && bytes.length <= (role === "reply" ? 100 : 1) * 1024 * 1024
    && typeof assertCurrent === "function" && Array.isArray(workspaces), REFUSED);
  const body = Buffer.from(bytes), digest = sha(body);
  if (role === "pin") assertVerifierPublicKey(body);
  if (role !== "reply") assert.equal(digest, requestSha256, REFUSED);
  const intent = assertExternalRuntimePath(journal, workspaces);
  const saved = assertExternalRuntimePath(journal + ".sent", workspaces);
  const record = Buffer.from(JSON.stringify({ version:1, name, from, to, digest, size:body.length }) + "\n");
  assert.equal(await assertCurrent(), undefined, REFUSED);
  if (existsSync(intent) || existsSync(saved)) {
    assert.ok(existsSync(intent) && existsSync(saved), "VERIFIER_TRANSFER_UNCONFIRMED");
    for (const file of [intent,saved]) assert.ok(readBoundedRuntimeFile(file,2048,workspaces).equals(record), "VERIFIER_TRANSFER_CONFLICT");
    return { name, digest, size:body.length, reused:true };
  }
  const cli = transport ?? installedClient();
  const address = destination(cli, from, to, role);
  assert.equal(await assertCurrent(), undefined, REFUSED);
  assert.equal(destination(cli, from, to, role), address, REFUSED);
  if (role !== "probe") assert.ok(Date.parse(expiresAt)>Date.now(), "VERIFIER_TRANSFER_EXPIRED");
  writeFileSync(assertExternalRuntimePath(intent,workspaces), record, { flag:"wx", mode:0o600 });
  cli(["file","cp","--name",name,"-",address], body);
  writeFileSync(assertExternalRuntimePath(saved,workspaces), record, { flag:"wx", mode:0o600 });
  return { name, digest, size:body.length, reused:false };
}
