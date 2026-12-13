import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { URL } from "node:url";

const source = new URL("../src/app/jarvis/tasks/development-reason.ts", import.meta.url);
const cases = [
  [
    "real_builder_capability_unavailable",
    "コード生成を実行できる端末がありません"
  ],
  [
    "verification_wait",
    "独立検証の証拠待ち"
  ],
  [
    "WAITING_FOR_RESOURCE",
    "端末の空き資源を待っています"
  ],
  [
    "constructor",
    "constructor"
  ],
  [
    "__proto__",
    "__proto__"
  ],
  [
    "verification_wait ",
    "verification_wait "
  ],
  [
    "",
    ""
  ],
  [
    "未確認",
    "未確認"
  ]
];
test("developmentReason matches the frozen examples", async () => {
  assert.ok(existsSync(source), "TDD_RED_MISSING_SOURCE");
  const subject = (await import(source.href))["developmentReason"];
  for (const [input, expected] of cases) assert.equal(subject(input), expected);
});
