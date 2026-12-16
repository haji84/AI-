import assert from "node:assert/strict";
import test from "node:test";

import { compareBusinessPortfolios as compare, type BusinessComparisonInput } from "../src/gai/business-comparison.ts";

const scenarios = ["simultaneous-downturn", "payment-delay", "cost-increase", "combined"];
function plan(id: string, start: number, next: number) {
  return { id, profits: Object.fromEntries(scenarios.map(name => [name, [start, next]])) };
}
const input: BusinessComparisonInput = {
  months: ["launch", "next"],
  scenarios,
  portfolios: [plan("steady", 2, 2), plan("growing", 1, 5)],
  minimumMonthlyProfit: 1,
  metric: "worst-total",
};

test("every scenario and month constrains maximization, including custom stress and a startup loss", () => {
  for (const scenario of scenarios) {
    for (const month of [0, 1]) {
      const risky = plan("risky", 8, 9);
      risky.profits[scenario][month] = -1;
      const options = { ...input, portfolios: [risky, ...input.portfolios] };
      const result = compare(options);
      assert.equal(result.status, "selected");
      assert.deepEqual(result.selectedIds, ["growing"]);
      assert.equal(result.rows[0].meetsFloor, false);
      assert.equal(result.rows[1].worstTotal, 4);
      assert.deepEqual(compare({ ...options, metric: "worst-month" }).selectedIds, ["steady"]);
    }
  }
});

test("worst total keeps each scenario intact and does not average away adverse evidence", () => {
  const alternating = plan("alternating", 1, 5);
  alternating.profits.combined = [5, 1];
  const uneven = plan("uneven", 6, 6);
  uneven.profits.combined = [2, 3];
  const options = { ...input, portfolios: [alternating, uneven] };
  const before = structuredClone(options);
  const result = compare(options);
  assert.deepEqual(result.rows.map(row => row.worstTotal), [6, 5]);
  assert.deepEqual(result.selectedIds, ["alternating"]);
  assert.deepEqual(compare(options), result);
  assert.deepEqual(options, before);
});

test("no qualifying plans prompts exploration, with no automatic floor reduction or arbitrary tie break", () => {
  const options = { ...input, portfolios: [plan("a", 0, 2), plan("b", 1, 1)] };
  for (const portfolios of [options.portfolios, []]) {
    const result = compare({ ...options, portfolios, minimumMonthlyProfit: 2 });
    assert.equal(result.status, "no-candidate");
    assert.deepEqual(result.selectedIds, []);
    assert.equal(result.exploreAdditionalPortfolios, true);
  }
  const tied = compare({ ...options, minimumMonthlyProfit: 0 });
  assert.equal(tied.status, "tie");
  assert.deepEqual(tied.selectedIds, ["a", "b"]);
});

test("absent floor and metric are independent, zero and negative floors are explicit", () => {
  const options = { ...input, portfolios: [plan("launch", -1, 2)] };
  for (const partial of [{ metric: null }, { minimumMonthlyProfit: undefined }]) {
    const result = compare({ ...options, ...partial });
    assert.equal(result.status, "compare-only");
    assert.deepEqual(result.selectedIds, []);
    assert.equal(result.rows[0].worstMonth, -1);
  }
  assert.equal(compare({ ...options, minimumMonthlyProfit: -1 }).status, "selected");
  assert.equal(compare({ ...options, minimumMonthlyProfit: 0 }).status, "no-candidate");
});

test("missing stress data never implies zero or a certified best alternative", () => {
  for (const value of [[], [1], [null, 1], undefined]) {
    const incomplete = plan("partial", 1, 1);
    const profits: Record<string, (number | null)[]> = incomplete.profits;
    if (value === undefined) delete profits.combined;
    else profits.combined = value;
    const result = compare({ ...input, portfolios: [incomplete, ...input.portfolios] });
    assert.equal(result.status, "incomplete");
    assert.deepEqual(result.selectedIds, []);
    assert.equal(result.rows[0].meetsFloor, null);
    assert.equal(result.exploreAdditionalPortfolios, false);
  }
  const missing = scenarios.slice(1);
  assert.equal(compare({ ...input, scenarios: missing, portfolios: [] }).status, "incomplete");
});

const realized = {
  receipts: 9, evidence: "paid",
  costs: [
    { id: "power", kind: "maintenance", amount: 2, evidence: "bill" },
    { id: "device", kind: "investment", amount: 3, evidence: "balance" },
    { id: "one-off", kind: "other", amount: 1, evidence: "receipt" },
  ],
} as const;

test("recover only the outstanding investment from realized receipts after costs, never authorize spending", () => {
  for (const [receipts, operatingNet, recovered, unrecovered, surplus] of [
    [9, 6, 3, 0, 3], [4, 1, 1, 2, 0], [1, -2, 0, 3, 0],
  ]) {
    const result = compare({ ...input, realized: { ...realized, receipts } });
    assert.deepEqual(result.realized, { confirmed: true, operatingNet, recovered, unrecovered, surplus });
    assert.equal(result.spendingAuthorized, false);
    assert.equal(result.distributionAuthorized, false);
  }
});

test("absent balances, receipts or expense evidence leave surplus unknown, explicit evidenced zero is valid", () => {
  for (const partial of [
    { ...realized, costs: [...realized.costs, { ...realized.costs[0], id: "same-line-new-id" }] },
    undefined, { ...realized, evidence: "" }, { ...realized, costs: [] },
    { ...realized, costs: realized.costs.slice(1) }, { ...realized, costs: realized.costs.slice(0, 1) },
    { ...realized, costs: realized.costs.map(cost => ({ ...cost, evidence: undefined })) },
  ]) {
    const result = compare({ ...input, realized: partial });
    assert.equal(result.realized.confirmed, false);
    assert.equal(result.realized.surplus, null);
  }
  const costs = realized.costs.map(cost => ({ ...cost, amount: 0 }));
  assert.equal(compare({ ...input, realized: { ...realized, costs } }).realized.surplus, 9);
});

test("personal annual net must strictly exceed its own target, no expenses deducted again", () => {
  assert.equal(compare({ ...input, realized }).personal.annualTargetExceeded, null);
  for (const annualNet of [undefined, 0, 1, 2]) {
    const personal = { annualNet, annualTarget: 1, monthlyNet: 0, monthlyTarget: 0 };
    const result = compare({ ...input, personal, realized });
    assert.equal(result.personal.annualTargetExceeded, annualNet === undefined ? null : annualNet > 1);
    assert.equal(result.personal.monthlyTargetMet, true);
    assert.equal(result.realized.surplus, 3);
  }
});

test("invalid keys, repeated deductions, extra periods, unsafe numbers and overflow fail closed without echo", () => {
  const duplicate = { ...realized, costs: [...realized.costs, realized.costs[0]] };
  for (const extra of [
    { spendingAuthorized: true }, { metric: "probability" }, { scenarios: [...scenarios, "__proto__"] },
    { portfolios: [plan("same", 1, 1), plan("same", 2, 2)] }, { months: ["one"] },
    { minimumMonthlyProfit: 0.5 }, { personal: { annualTarget: NaN } },
    { portfolios: [plan("overflow", Number.MAX_SAFE_INTEGER, 1)] }, { realized: duplicate },
    { realized: { ...realized, receipts: Number.MAX_SAFE_INTEGER + 1 } },
    { realized: { ...realized, costs: [{ ...realized.costs[0], amount: -1 }] } },
    { personal: JSON.parse('{"__proto__":{"annualTarget":1}}') },
  ]) {
    assert.throws(() => compare({ ...input, ...extra } as BusinessComparisonInput),
      { name: "TypeError", message: "Invalid business comparison input" });
  }
});
