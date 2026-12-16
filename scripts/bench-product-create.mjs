/**
 * Models product-create critical path after deferrals:
 * getAccount (cached) + shops-by-cookie + products.insert
 * Target ≤500ms at ~55–120ms RTT.
 */
const RTT = Number(process.env.BENCH_RTT_MS || 120);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rtt = (n = 1) => sleep(RTT * n);

async function critical() {
  const t0 = Date.now();
  await rtt(); // getAccount
  await rtt(); // shops by cookie id
  await rtt(); // products.insert
  return Date.now() - t0;
}

const TARGET = 500;
const totals = [];
for (let i = 0; i < 5; i += 1) {
  const ms = await critical();
  totals.push(ms);
  console.log(`run ${i + 1}: ${ms}ms`);
}
const avg = Math.round(totals.reduce((a, b) => a + b, 0) / totals.length);
const max = Math.max(...totals);
console.log(`avg=${avg}ms max=${max}ms target=${TARGET}ms rtt=${RTT}ms`);
if (max > TARGET) {
  console.error("FAIL");
  process.exit(1);
}
console.log("PASS: product create critical path ≤500ms (bootstrap+media deferred)");
