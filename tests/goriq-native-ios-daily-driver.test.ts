import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { URL } from "node:url";

const source = (path: string) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("native GORIQ opens on the Daily Driver home and preserves Owner security tools", async () => {
  const app = await source("apps/ios-owner/Sources/JarvisIOSOwnerApp.swift");
  const info = await source("apps/ios-owner/Info.plist");
  assert.match(app, /TabView/);
  assert.match(app, /DailyDriverView/);
  assert.match(app, /Label\("ホーム"/);
  assert.match(app, /OwnerCredentialView/);
  assert.match(info, /<key>CFBundleDisplayName<\/key><string>GORIQ<\/string>/);
});

test("native Daily Driver uses one composer and durable Goal polling", async () => {
  const app = await source("apps/ios-owner/Sources/JarvisIOSOwnerApp.swift");
  const runtime = await source("apps/ios-owner/Sources/DailyDriverRuntime.swift");
  assert.match(app, /GORIQに何をしてほしい？/);
  assert.match(runtime, /path: "\/api\/jarvis\/work"/);
  assert.ok(runtime.includes('path: "/api/jarvis/work/\\(goalId)"'));
  assert.match(runtime, /goriq-native-last-goal-id/);
  assert.match(runtime, /HUMAN_GATE/);
  assert.match(runtime, /DEVICE_ACTION_PROTECTED/);
  assert.match(runtime, /if result\.statusCode == 401 \{[\s\S]*ensureOwnerSession[\s\S]*ownerAPIRequest/);
});

test("native Daily Driver reuses trusted-device proof instead of embedding owner secrets", async () => {
  const owner = await source("apps/ios-owner/Sources/OwnerCredentialRuntime.swift");
  const runtime = await source("apps/ios-owner/Sources/DailyDriverRuntime.swift");
  assert.match(owner, /ensureOwnerSession/);
  assert.match(owner, /verifyTrustedDeviceProof/);
  assert.match(owner, /SecureEnclave\.P256\.Signing\.PrivateKey/);
  assert.match(owner, /ownerAPIRequest/);
  assert.match(runtime, /try await owner\.ensureOwnerSession\(extendIdle: true\)/);
  assert.doesNotMatch(runtime, /JARVIS_OWNER_SECRET|AI_COMPANY_OWNER_SECRET|Authorization:\s*Bearer/);
});

test("iOS history uses the owner session and isolates choices and corrections from command submission", async () => {
  const runtime = await source("apps/ios-owner/Sources/DailyDriverRuntime.swift");
  const app = await source("apps/ios-owner/Sources/JarvisIOSOwnerApp.swift");
  const read = runtime.slice(runtime.indexOf("func openHistory"), runtime.indexOf("private var pollTask"));
  assert.match(read, /ensureOwnerSession[\s\S]*ownerAPIRequest[\s\S]*"\/api\/jarvis\/work\/yesterday"/);
  assert.match(read, /!read.executionScheduled/);
  assert.match(read, /read.resume\?\.goalId == goalHint/);
  assert.match(read, /request == historyRequest, owner.isEnrolled/);
  assert.doesNotMatch(read, /UserDefaults|startPolling|submit\(/);
  assert.match(app, /history.choices[\s\S]*work.requirements/);
  assert.match(app, /work.blocked && work.phase != "COMPLETED"[\s\S]*承認期限切れ[\s\S]*一時停止中[\s\S]*"実行保留中"[\s\S]*!work.blockers.isEmpty/);
  assert.match(app, /phase == .background \{ daily.closeHistory/);
});

test("iOS follows only the displayed runnable revision, explicitly and without replay", async () => {
  const runtime = await source("apps/ios-owner/Sources/DailyDriverRuntime.swift");
  const app = await source("apps/ios-owner/Sources/JarvisIOSOwnerApp.swift");
  const follow = runtime.slice(runtime.indexOf("func continueYesterday"), runtime.indexOf("func restore("));
  assert.match(app, /if work\.canContinue[\s\S]*Button\("この案件を続ける"\)[\s\S]*daily\.continueYesterday\(work, owner: owner\)/);
  assert.match(runtime, /current && !blocked && !paused && !hold && blockers\.isEmpty/);
  assert.match(follow, /!isSubmitting[\s\S]*work\.canContinue[\s\S]*work\.goalId == displayed\.goalId[\s\S]*work\.revision == displayed\.revision/);
  assert.match(follow, /ensureOwnerSession[\s\S]*request == historyRequest, owner\.isEnrolled[\s\S]*ownerAPIRequest/);
  assert.equal(follow.match(/ownerAPIRequest\(/g)?.length, 1);
  assert.match(follow, /"\/api\/jarvis\/work\/follow"[\s\S]*"text": "作業を続けて"[\s\S]*"goalHint": work\.goalId[\s\S]*"resumeRevision": work\.revision/);
  assert.match(follow, /result\.statusCode == 409[\s\S]*result\.statusCode == 202[\s\S]*receipt\.accepted[\s\S]*receipt\.goalId == work\.goalId[\s\S]*trackAcceptedGoal/);
  assert.doesNotMatch(follow, /"\/api\/jarvis\/work"|\bsubmit\(|\brestore\(/);
});
