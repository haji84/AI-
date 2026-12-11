import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import process from "node:process";
import { Buffer } from "node:buffer";
import vm from "node:vm";
import { URL } from "node:url";
import { executeSummaryJob, parseSummaryRequest, requestFromGithubEvent } from "../scripts/goriq-local-run-summary-job.mjs";

const sharedRoot = process.env.CLASSIFICATION_SHARED_ROOT;
const requestData = { requestId: "real-quality-request", runs: [
  { engine: "Alpha", passed: 9, total: 9, externalApiCalls: 2 },
  { engine: "Beta", passed: 1, total: 3, externalApiCalls: 1 },
] };

test("owner Issue JSON reaches the same validated request; unsafe Issue sources are refused", () => {
  const event = { action: "opened", sender: { login: "haji84" }, repository: { full_name: "haji84/AI-" },
    issue: { number: 1986, title: "[GORIQ CLASSIFY] Regression results", user: { login: "haji84" }, body: JSON.stringify(requestData) } };
  assert.deepEqual(requestFromGithubEvent(event, "classification-issue"), parseSummaryRequest(event.issue.body));
  assert.equal(requestFromGithubEvent({ ...event, action: "reopened" }, "classification-issue").requestId, requestData.requestId);
  for (const change of [
    { sender: { login: "other" } }, { repository: { full_name: "other/repo" } }, { action: "edited" },
    { issue: { ...event.issue, user: { login: "other" } } },
    { issue: { ...event.issue, pull_request: {} } },
    { issue: { ...event.issue, title: "Ordinary development request" } },
    { issue: { ...event.issue, number: "1986" } },
    { issue: { ...event.issue, body: "{}" } },
  ]) assert.throws(() => requestFromGithubEvent({ ...event, ...change }, "classification-issue"));
});

test("classification modes never enter the native service installation path", async () => {
  const source = await readFile(new URL("../.github/workflows/gai-code-builder-zbook.yml", import.meta.url), "utf8");
  const condition = source.match(/ {2}install-and-probe:\r?\n {4}if: ([^\r\n]+)/)[1];
  const allowed = event => vm.runInNewContext(condition, { github: event, startsWith: (value, prefix) => value.startsWith(prefix) });
  for (const mode of ["classification", "classification-request", "classification-issue"])
    assert.equal(allowed({ event_name: "workflow_dispatch", event: { inputs: { mode } } }), false);
  assert.equal(allowed({ event_name: "workflow_dispatch", event: { inputs: { mode: "install-probe" } } }), true);
  assert.equal(allowed({ event_name: "issues", event: { issue: { title: "[GORIQ CLASSIFY] test" } } }), false);
});

test("GitHub intake refuses ambiguous data and unauthorized event sources", () => {
  assert.equal(parseSummaryRequest(JSON.stringify(requestData)).requestId, requestData.requestId);
  const valid = JSON.stringify(requestData);
  for (const bad of ["{}", valid.replace('"requestId":', '"requestId":"other","requestId":'),
    valid.replace('"passed":9', '"passed":0,"passed":9'),
    valid.replace('"passed":9', '"pa\\u0073sed":0,"passed":9'),
    valid.replace('"total":9', '"total":9.0'), valid.replace('"total":9', '"total":9e0'),
    ' '.repeat(65537),
    JSON.stringify({ ...requestData, requestId: "../escape" }),
    JSON.stringify({ ...requestData, command: "anything" }),
    JSON.stringify({ ...requestData, runs: [{ ...requestData.runs[0], externalApiCalls: null }] }),
    JSON.stringify({ ...requestData, runs: [{ ...requestData.runs[0], passed: true }] }),
    JSON.stringify({ ...requestData, runs: [requestData.runs[0], { ...requestData.runs[0], engine: "alpha" }] })]) {
    assert.throws(() => parseSummaryRequest(bad));
  }
  const event = { sender: { login: "haji84" }, repository: { full_name: "haji84/AI-" }, inputs: { mode: "classification-request", request_json: valid } };
  assert.equal(requestFromGithubEvent(event, "classification-request").requestId, requestData.requestId);
  assert.throws(() => requestFromGithubEvent({ ...event, sender: { login: "untrusted" } }, "classification-request"));
  assert.throws(() => requestFromGithubEvent({ ...event, repository: { full_name: "other/repo" } }, "classification-request"));
  assert.throws(() => requestFromGithubEvent(event, "classification"));
});

test("nonfixed request completes, replays without work, and refuses changed same-ID input", { skip: !sharedRoot }, async () => {
  const directory = await mkdtemp(join(tmpdir(), "classification-request-test-"));
  const options = { directory, sharedRoot, jobId: "classification-request-" + requestData.requestId,
    baseRevision: "a".repeat(40), requestJson: JSON.stringify(requestData) };
  const first = await executeSummaryJob(options);
  assert.equal(first.job.phase, "COMPLETED");
  assert.deepEqual(JSON.parse(await readFile(join(directory, "report.json"), "utf8")), {
    passing: ["alpha"], rejected: ["beta"], trialCount: 2, externalApiCalls: 3,
  });
  assert.equal((await executeSummaryJob(options)).dispatches, 0);
  const changed = { ...requestData, runs: [{ ...requestData.runs[0], passed: 8 }, requestData.runs[1]] };
  await assert.rejects(executeSummaryJob({ ...options, requestJson: JSON.stringify(changed) }), /INPUT_BINDING/);
});
test("real pinned CLI completes a persisted GORIQ job; replay dispatches nothing", { skip: !sharedRoot }, async () => {
  const directory = await mkdtemp(join(tmpdir(), "classification-job-test-"));
  const options = { directory, sharedRoot, jobId: "classification-test", baseRevision: "a".repeat(40) };
  const first = await executeSummaryJob(options);
  assert.equal(first.job.phase, "COMPLETED");
  assert.deepEqual(first.job.history.map(x => x.to), ["QUEUED", "PLANNING", "IMPLEMENTING", "VERIFYING", "COMPLETED"]);
  assert.equal(first.dispatches, 3);
  const snapshot = await readFile(join(directory, "jobs.json"), "utf8");
  const replay = await executeSummaryJob(options);
  assert.equal(replay.status, "already_completed");
  assert.equal(replay.dispatches, 0);
  assert.equal(await readFile(join(directory, "jobs.json"), "utf8"), snapshot);
  await assert.rejects(executeSummaryJob({ ...options, baseRevision: "b".repeat(40) }), /JOB_BINDING_MISMATCH/);
  await writeFile(join(directory, "report.json"), "{}\n");
  await assert.rejects(executeSummaryJob(options), /ARTIFACT_CHANGED/);
});

test("wrong CLI source is rejected before a job can be completed", async () => {
  const directory = await mkdtemp(join(tmpdir(), "classification-job-pin-"));
  await mkdir(join(directory, "bundle"));
  await writeFile(join(directory, "bundle", "local_run_summary.py"), "print('altered')\n");
  await assert.rejects(executeSummaryJob({ directory, sharedRoot: directory,
    jobId: "invalid-pin", baseRevision: "a".repeat(40) }), /CLI_PIN_MISMATCH/);
});

test("accepted large request does not put expected output on Windows argv", { skip: !sharedRoot }, async () => {
  const directory = await mkdtemp(join(tmpdir(), "classification-request-large-"));
  const request = { requestId: "large-request", runs: Array.from({ length: 500 }, (_, i) => ({
    engine: "x" + String(i).padStart(3, "0") + "z".repeat(60), passed: 1, total: 1, externalApiCalls: 0,
  })) };
  const requestJson = JSON.stringify(request);
  assert.ok(Buffer.byteLength(requestJson) < 65536);
  const result = await executeSummaryJob({ directory, sharedRoot, jobId: "classification-request-large-request",
    baseRevision: "a".repeat(40), requestJson });
  assert.equal(result.job.phase, "COMPLETED");
  assert.equal(JSON.parse(await readFile(join(directory, "report.json"), "utf8")).passing.length, 500);
  assert.ok(result.commands[1].args.join(" ").length < 1000);
});
