// sales rows: { bill_id, name, qty, days_ago }

// 1. Association rules: confidence(A -> B) = bills with A and B / bills with A
export function recommend(sales, cartNames) {
  const bills = {};
  for (const s of sales) (bills[s.bill_id] ??= new Set()).add(s.name);
  const best = {};
  for (const a of cartNames) {
    const withA = Object.values(bills).filter((b) => b.has(a));
    const count = {};
    for (const b of withA)
      for (const x of b) if (!cartNames.includes(x)) count[x] = (count[x] || 0) + 1;
    for (const [x, n] of Object.entries(count))
      if (n >= 2) best[x] = Math.max(best[x] || 0, n / withA.length);
  }
  return Object.entries(best).sort((a, b) => b[1] - a[1]).slice(0, 2);
}

// 2. Linear regression (least squares) on the last 7 days of units sold
export function forecast(sales, name) {
  const y = Array(7).fill(0);
  for (const s of sales)
    if (s.name === name && s.days_ago >= 0 && s.days_ago < 7) y[6 - s.days_ago] += Number(s.qty);
  const meanX = 3, meanY = y.reduce((a, b) => a + b, 0) / 7;
  const slope = y.reduce((t, v, x) => t + (x - meanX) * (v - meanY), 0) / 28;
  return Math.max(0, meanY + slope * (7 - meanX));
}
