# Enquiry intent screening — rollout and validation

The screening inbox is separate from CRM leads. The existing Honeypot and distributed rate limiter remain active. High-confidence hard rules reject with HTTP 422 before mail or sales records. Unknown languages, normal URLs, missing dates and short questions are not grounds for rejection.

## Screening (feature flag)

- Set `ENQUIRY_SCREENING_ENABLED=true` only after applying `db/crm/020_enquiry_screening.sql` to the correct Neon database and validating it in an isolated Preview environment.
- Uses the existing `CRM_DATABASE_URL`, `DEEPSEEK_API_KEY`, optional `CRM_AI_MODEL`, and enquiry mail configuration. Configure `ENQUIRY_SPAM_EMAIL_DOMAINS` as an exact comma-separated list of operator-confirmed abusive domains if desired; leave it empty otherwise.
- The new `CRON_SECRET` must be configured as a strong secret in the deployment environment. Vercel Pro invokes the authenticated worker every five minutes in Production. Preview does not automatically run Vercel Cron; use the admin-only "执行待处理任务" button to exercise retries.
- The response is successful only after a durable staging insert. An unavailable database returns a retryable error rather than silently dropping a consultation. The worker uses lease-guarded claims, retry limits and stable email idempotency keys.
- Review and rejected records stay outside normal leads. The admin inbox supports manual approval, rejection, recovery of false positives, and retry of operator notification. Business and customer-support intent override the selected form. Support is stored as a CRM review record with an explicit screening intent, not automatically merged into an existing customer's record.
- For non-payment driver requests, the existing unpaid guest request is created first to preserve the private request link; operator and guest emails and CRM promotion are gated. Direct Stripe checkout (including its existing payment events and operator checkout notifications) remains unchanged.
- Approved CRM records retain attribution, original details and screening classification. Subsequent structured extraction cannot overwrite the qualified category. Existing CRM records and historical email/WhatsApp ingestion are unchanged.
- P0 restores `generate_lead` on successful accepted travel-form receipts regardless of screening status; screening-pending receipts also emit `form_submit_success` as a diagnostic event. Business receipts do not have a travel Ref and do not trigger the travel goal. Hard-rule rejections and failed requests do not count. Browser-session Ref deduplication preserves the old GA4, UET and optional direct Ads mapping. This intentionally counts some subsequently rejected AI-stage submissions under the legacy raw-lead goal. P1 qualified-event ledger and optional GA4 sender are described in [qualified-lead-conversions.md](qualified-lead-conversions.md). Direct advertising uploads require verified accounts and separate configuration. Do not change the existing advertising goal configuration in P0.

## Evidence validation and bounded recovery

- A verified high-confidence first decision follows the existing path. Quotation wrappers, common apostrophe/dash variants and whitespace are normalized; fabricated or placeholder-only evidence is not accepted.
- Evidence mismatch triggers exactly one independent AI retry with an instruction to quote a single contiguous original-language phrase. Conflicting high-confidence classifications go to manual review. An unavailable second request follows the existing durable retry policy.
- Only if **both** decisions are high-confidence travel enquiries and both fail evidence validation, a conservative body-only fallback may use an actual source substring when a Yunnan location, travel service, request and concrete trip detail are all present. Links and risk signals disable this fallback; legitimate links can still pass normal verified classification. No fallback is available for rejection, partnership, support, low confidence, or disagreement.
- The existing hard spam rules, leases, CRM routing, delivery idempotency, payment and conversion paths are unchanged. Persisted reasons distinguish retry verification, fallback and unresolved evidence; runtime diagnostics record only whitelisted outcome labels, not raw customer or model text.

## Required pre-release checks

1. Confirm isolated Preview database and scoped credentials; apply the SQL migration only there first.
2. Run the full build and `node --test tests/enquiry-screening.test.cjs`.
3. Exercise the real DeepSeek service on de-identified examples in multiple languages, including short valid enquiries, DMC collaborations, changes to an existing booking, unrelated promotional messages and malicious lures. Review ambiguous cases. Never fetch submitted URLs.
4. Submit synthetic contact, business, package and driver forms on Preview. Route test emails to an approved sink, not real customers or live operator automations. Verify database persistence, manual recovery, no CRM/email/qualified-conversion effects before approval (legacy raw lead fires once on successful receipt) and no duplicate notifications after simulated failure.
5. Validate admin permissions, Stripe checkout regression, attribution REF/UTM persistence, and retry recovery. Confirm Cron secret and schedule before enabling the feature in Production.
6. Production rollout requires applying the migration to the confirmed production DB, scoped environment configuration, and a reviewed deployment. Rollback: disable new intake via the feature flag, retain pending data, and optionally set `ENQUIRY_SCREENING_DRAIN=true` to continue the existing queue. Do not drop the staging table or auto-delete unreviewed submissions.

Quarantine retention and automated conversion feedback are separate follow-ups. The queue stores original submitted contact information for manual review; restrict access to administrators and establish a retention policy before prolonged production use. No live customer examples or secrets belong in this public repository.

