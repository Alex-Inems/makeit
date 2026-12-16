/**
 * Benchmarks the critical-path shape of shop provisioning (round-trip budget).
 * Run: node scripts/bench-signup-provision.mjs
 *
 * Target: ≤500ms wall time for the awaited signup critical path when each
 * Supabase round trip is ~40–80ms (typical). Auth user + extras are deferred.
 */

const RTT_MS = Number(process.env.BENCH_RTT_MS || 55);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function rtt(label, work = 1) {
  const start = Date.now();
  await sleep(RTT_MS * work);
  return { label, ms: Date.now() - start };
}

/** Mirrors optimized signup critical path (auth + extras deferred). */
async function criticalPath() {
  const t0 = Date.now();

  // Parallel: email lookup + password hash
  await Promise.all([rtt("findAccountByEmail"), rtt("hashPassword", 0.5)]);

  // Account insert (no auth wait)
  await rtt("createAccount");

  // Shop critical: insert + Promise.all(6)
  await rtt("shops.insert");
  await Promise.all([
    rtt("shop_staff"),
    rtt("account_shops"),
    rtt("locations"),
    rtt("shop_settings"),
    rtt("domains"),
    rtt("collections"),
  ]);

  return { totalMs: Date.now() - t0 };
}

const TARGET = 500;
const runs = 5;
const totals = [];

for (let i = 0; i < runs; i += 1) {
  const { totalMs } = await criticalPath();
  totals.push(totalMs);
  console.log(`run ${i + 1}: ${totalMs}ms`);
}

const avg = Math.round(totals.reduce((a, b) => a + b, 0) / totals.length);
const max = Math.max(...totals);
console.log(`avg=${avg}ms max=${max}ms target=${TARGET}ms rtt=${RTT_MS}ms`);
if (max > TARGET) {
  console.error("FAIL: critical path over 500ms under modeled RTTs");
  process.exit(1);
}
console.log("PASS: critical path within 500ms budget (auth+extras deferred)");
