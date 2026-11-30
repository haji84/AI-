import assert from "node:assert/strict";
import { test } from "node:test";

import { isArtifactWorkRequest } from "../src/orchestrator/owner-conversation.ts";

test("a one-off request can save the research in both a CSV and a memo", () => {
  assert.equal(isArtifactWorkRequest(
    "Node.jsの公式最新版を調べて、版と公開日時を確認できるCSVとメモに保存してください。",
  ), true, "GORIQ_CSV_AND_MEMO_ARTIFACT_REQUEST_REQUIRED");
});

test("the approved single-format and normalized CSV intake still work", () => {
  assert.equal(isArtifactWorkRequest("Node.jsの公式最新版を調べて、CSVにまとめてください。"), true);
  assert.equal(isArtifactWorkRequest("確認した版をＣＳＶに保存して。"), true);
  assert.equal(isArtifactWorkRequest("調査結果をレポートにまとめてください。"), true);
});

test("question, ongoing schedule, quotation and separate action stay outside artifact intake", () => {
  const blocked = [
    "Node.jsの公式最新版と公開日時を教えてください。",
    "Node.jsの公式最新版をCSVとメモに保存できますか？",
    "毎日、Node.jsの公式最新版を調べて、CSVとメモに保存してください。",
    "「Node.jsの公式最新版をCSVとメモに保存してください。」",
    "サービスを再起動して、Node.jsの最新版をCSVとメモに保存してください。",
    "利用者のパスワードをCSVとメモに保存してください。",
    "Node.jsの公式最新版をCSVとメモに保存して、その後公開してください。",
  ];
  for (const request of blocked) assert.equal(isArtifactWorkRequest(request), false, request);
});
