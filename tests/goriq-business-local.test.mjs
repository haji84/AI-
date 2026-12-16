import { test } from "node:test";
import assert from "node:assert/strict";
import { compareLocally } from "../scripts/goriq-business-local.mjs";
import { requiredStressScenarios } from "../src/gai/business-comparison.ts";

const synthetic = { minimum: 2, normal: 3, decision: 4, nearLower: 4, nearUpper: 5, annualTarget: 7 };
const plans = { months: ["2031-01"], scenarios: [...requiredStressScenarios],
  portfolios: [{ id: "plan-a", profits: Object.fromEntries(requiredStressScenarios.map(name => [name, [1]])) }] };

test("personal targets never become a business floor, automatic retirement or published output", () => {
  const data = { ...plans, personal: { monthlyNet: 3, annualNet: 7 } };
  const result = compareLocally(data, synthetic);
  assert.equal(result.status, "compare-only");
  assert.equal(result.rows[0].meetsFloor, null);
  assert.equal(result.personal.annualTargetExceeded, false);
  assert.equal(result.personal.thresholds.decision, false);
  assert.equal(result.personal.thresholds.normal, true);
  assert.equal(result.retirementDecision, "owner-only");
  assert.equal(result.distributionAuthorized, false);
  assert.equal(JSON.stringify(result).includes('"annualTarget":'), false);
  const unknown = compareLocally(plans, synthetic);
  assert.equal(unknown.personal.thresholds.minimum, null);
  assert.equal(unknown.personal.annualTargetExceeded, null);
  assert.throws(() => compareLocally({ ...plans, personal: { annualTarget: 1 } }, synthetic));
  assert.throws(() => compareLocally(plans, { ...synthetic, minimum: 8 }));
});
