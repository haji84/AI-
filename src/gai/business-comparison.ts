export const requiredStressScenarios = Object.freeze(["simultaneous-downturn", "payment-delay", "cost-increase"] as const);

type Amount = number | null;
type Portfolio = {
  id: string;
  /** Monthly net business profit, in months order, for each agreed scenario. */
  profits: Readonly<Record<string, readonly Amount[]>>;
};
type Realized = {
  /** Cleared receipts for one period, before deducting that period's costs. */
  receipts: Amount;
  evidence?: string;
  /** One entry per distinct outlay. Investment amounts are opening unrecovered balances only. */
  costs: readonly {
    id: string;
    kind: "maintenance" | "investment" | "other";
    amount: Amount;
    evidence?: string;
  }[];
};

/** Use integer amounts in a single monetary unit. Supply personal net after deductions, before living expenses. */
export type BusinessComparisonInput = {
  months: readonly string[];
  scenarios: readonly string[];
  portfolios: readonly Portfolio[];
  minimumMonthlyProfit?: Amount;
  metric?: "worst-month" | "worst-total" | null;
  realized?: Realized;
  personal?: {
    annualNet?: Amount;
    annualTarget?: Amount;
    monthlyNet?: Amount;
    monthlyTarget?: Amount;
  };
};

function check(valid: boolean): asserts valid {
  if (!valid) throw new TypeError("Invalid business comparison input");
}

function fields(value: object, allowed: readonly string[]) {
  check(value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype);
  check(Object.keys(value).every(key => allowed.includes(key)));
}

function uniqueLabels(labels: readonly string[]) {
  check(Array.isArray(labels));
  const seen = new Set<string>();
  for (const label of labels) {
    check(typeof label === "string" && !!label && label.trim() === label && !seen.has(label));
    check(!Object.hasOwn(Object.prototype, label) && label !== "prototype" && !/[\p{Cc}\p{Cf}]/u.test(label));
    seen.add(label);
  }
}

function integer(value: number) {
  check(Number.isSafeInteger(value));
  return value;
}

function documented(evidence?: string) {
  check(evidence == null || typeof evidence === "string");
  return !!evidence?.trim();
}

function realizedSurplus(period?: Realized) {
  const unknown = { confirmed: false, operatingNet: null, recovered: null, unrecovered: null, surplus: null };
  if (period == null) return unknown;
  fields(period, ["receipts", "evidence", "costs"]);
  check(Array.isArray(period.costs));
  const ids: string[] = [];
  // Require one distinct receipt-line reference per outlay, including when
  // local IDs differ. Rows on one document should use distinct line suffixes.
  const receiptLines = new Set<string>();
  const kinds = new Set<string>();
  let confirmed = documented(period.evidence) && period.receipts != null;
  if (period.receipts != null) check(integer(period.receipts) >= 0);
  let costs = 0;
  let investment = 0;
  for (const cost of period.costs) {
    fields(cost, ["id", "kind", "amount", "evidence"]);
    check(["maintenance", "investment", "other"].includes(cost.kind));
    ids.push(cost.id);
    kinds.add(cost.kind);
    if (!documented(cost.evidence) || cost.amount == null) confirmed = false;
    const reference = cost.evidence?.trim();
    if (reference) {
      if (receiptLines.has(reference)) confirmed = false;
      receiptLines.add(reference);
    }
    if (cost.amount == null) continue;
    check(integer(cost.amount) >= 0);
    if (cost.kind === "investment") investment = integer(investment + cost.amount);
    else costs = integer(costs + cost.amount);
  }
  uniqueLabels(ids);
  // Even a zero recurring cost or zero outstanding debt needs an explicit, evidenced entry.
  if (!confirmed || period.receipts == null || !kinds.has("maintenance") || !kinds.has("investment")) return unknown;
  const operatingNet = period.receipts - costs;
  const recovered = Math.min(investment, Math.max(0, operatingNet));
  const surplus = Math.max(0, operatingNet - recovered);
  return { confirmed: true, operatingNet, recovered, unrecovered: investment - recovered, surplus };
}

function personalTargets(personal: BusinessComparisonInput["personal"] = {}) {
  fields(personal, ["annualNet", "annualTarget", "monthlyNet", "monthlyTarget"]);
  const { annualNet, annualTarget, monthlyNet, monthlyTarget } = personal;
  for (const value of [annualNet, annualTarget, monthlyNet, monthlyTarget]) {
    if (value != null) integer(value);
  }
  return {
    annualTargetExceeded: annualNet == null || annualTarget == null ? null : annualNet > annualTarget,
    monthlyTargetMet: monthlyNet == null || monthlyTarget == null ? null : monthlyNet >= monthlyTarget,
  };
}

function assess(plan: Portfolio, input: BusinessComparisonInput, covered: boolean) {
  const { months, scenarios, minimumMonthlyProfit, metric } = input;
  fields(plan, ["id", "profits"]);
  fields(plan.profits, scenarios);
  let complete = covered;
  let minimum = Infinity;
  let lowestTotal = Infinity;
  for (const scenario of scenarios) {
    const values = plan.profits[scenario];
    if (values == null) {
      complete = false;
      continue;
    }
    check(Array.isArray(values) && values.length <= months.length);
    if (values.length < months.length) complete = false;
    let total = 0;
    for (const profit of values) {
      if (profit == null) {
        complete = false;
        continue;
      }
      total = integer(total + integer(profit));
      minimum = Math.min(minimum, profit);
    }
    lowestTotal = Math.min(total, lowestTotal);
  }
  const worstMonth = complete ? minimum : null;
  const worstTotal = complete ? lowestTotal : null;
  return {
    id: plan.id,
    worstMonth,
    worstTotal,
    meetsFloor: worstMonth == null || minimumMonthlyProfit == null ? null : worstMonth >= minimumMonthlyProfit,
    score: metric === "worst-month" ? worstMonth : metric === "worst-total" ? worstTotal : null,
  };
}

/** Pure comparison only. Evidence references are supplied locally and cannot be authenticated here. */
export function compareBusinessPortfolios(input: BusinessComparisonInput) {
  fields(input, ["months", "scenarios", "portfolios", "minimumMonthlyProfit", "metric", "realized", "personal"]);
  const { months, scenarios, portfolios, minimumMonthlyProfit, metric } = input;
  uniqueLabels(months);
  uniqueLabels(scenarios);
  check(Array.isArray(portfolios));
  if (minimumMonthlyProfit != null) integer(minimumMonthlyProfit);
  check(metric == null || metric === "worst-month" || metric === "worst-total");
  const covered = months.length > 0 && requiredStressScenarios.every(name => scenarios.includes(name));
  const rows = portfolios.map(plan => assess(plan, input, covered));
  uniqueLabels(rows.map(row => row.id));

  let status: "incomplete" | "compare-only" | "no-candidate" | "selected" | "tie";
  const selectedIds: string[] = [];
  if (!covered || rows.some(row => row.worstMonth == null)) status = "incomplete";
  else if (minimumMonthlyProfit == null || metric == null) status = "compare-only";
  else {
    let best = -Infinity;
    for (const row of rows) {
      if (!row.meetsFloor || row.score == null || row.score < best) continue;
      if (row.score > best) selectedIds.length = 0;
      best = row.score;
      selectedIds.push(row.id);
    }
    status = selectedIds.length === 0 ? "no-candidate" : selectedIds.length === 1 ? "selected" : "tie";
  }
  return {
    status, rows, selectedIds, exploreAdditionalPortfolios: status === "no-candidate",
    realized: realizedSurplus(input.realized),
    personal: personalTargets(input.personal),
    spendingAuthorized: false as const,
    distributionAuthorized: false as const,
  };
}
