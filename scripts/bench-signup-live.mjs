/**
 * Live signup timing against a running Next server.
 * Usage: node scripts/bench-signup-live.mjs [baseUrl]
 * Target: timing_ms ≤ 500 on warm runs.
 */

const BASE = process.env.BENCH_BASE || process.argv[2] || "http://127.0.0.1:3000";
const TARGET = Number(process.env.BENCH_TARGET_MS || 500);
const RUNS = Number(process.env.BENCH_RUNS || 8);

function payload(i) {
  const stamp = `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    first_name: "Bench",
    email: `bench.${stamp}@example.com`,
    password: "password123",
    name: `Bench Shop ${stamp.slice(-6)}`,
    phone: "08030000000",
    industry: "Other",
    sell_mode: "store",
    currency: "NGN",
    country_code: "NG",
    policies_consent: true,
    brand_color: "#E87B45",
    tagline: "Fast",
  };
}

async function one(i) {
  const body = payload(i);
  const t0 = Date.now();
  const res = await fetch(`${BASE}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const wall = Date.now() - t0;
  const json = await res.json().catch(() => ({}));
  return {
    ok: res.ok,
    status: res.status,
    wall_ms: wall,
    timing_ms: typeof json.timing_ms === "number" ? json.timing_ms : null,
    error: json.error || null,
  };
}

console.log(`bench signup → ${BASE} target≤${TARGET}ms runs=${RUNS}`);

const results = [];
for (let i = 0; i < RUNS; i += 1) {
  const row = await one(i);
  results.push(row);
  console.log(
    `run ${i + 1}: status=${row.status} timing_ms=${row.timing_ms ?? "n/a"} wall_ms=${row.wall_ms}${row.error ? ` error=${row.error}` : ""}`,
  );
}

const ok = results.filter((r) => r.ok && r.timing_ms != null);
if (!ok.length) {
  console.error("FAIL: no successful signups");
  process.exit(1);
}

// Ignore first two runs (route compile + TLS warm); judge remaining.
const warm = ok.length >= 4 ? ok.slice(2) : ok.length >= 2 ? ok.slice(1) : ok;
const times = warm.map((r) => r.timing_ms);
const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
const max = Math.max(...times);
const min = Math.min(...times);
console.log(`warm n=${warm.length} min=${min}ms avg=${avg}ms max=${max}ms target=${TARGET}ms`);

if (max > TARGET) {
  console.error(`FAIL: warm timing_ms max ${max} > ${TARGET}`);
  process.exit(1);
}
console.log("PASS: live signup critical path ≤500ms");
