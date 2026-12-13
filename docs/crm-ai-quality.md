# CRM AI extraction V3 quality gate
No production backfill. Test on anonymized, rewritten consultation fixtures, not customer records. Tests exercise validation with supplied candidate JSON; they do not measure live LLM accuracy.
- Required acceptance: clear names and dates, party composition, independent transport + optional services, no guessed nationality/year, manual locks, no AI finance writes.
- Quality metadata: candidates, per-field diagnostics, missing fields, partial/review/complete. Existing ai_status DB values unchanged.
- Real-model benchmark: freeze 50–100 anonymized independently labeled consultation samples; evaluate exact field precision/recall including correct abstention, category/service accuracy, request coverage, latency and cost. Split holdout from tuning data. Compare providers only with authorized credentials and privacy-safe fixtures. Report results separately from unit tests; do not assert accuracy from mock outputs.
- Deployment: preview first; run current test suite, then live-model benchmark before production acceptance. No batch historical reanalysis; operator opt-in only.

The initial corpus contains 50 labeled synthetic cases (including systematic variants) derived from observed inquiry patterns, not 50 independent real customer records. Run live evaluation via `node scripts/crm-ai-benchmark.cjs` with CRM_BENCH_URL, CRM_BENCH_MODEL, CRM_BENCH_KEY; exact string comparison is intentionally strict. Use a separate independently labeled holdout for real acceptance; do not report corpus scores as customer-level model accuracy.
