# Qualified lead conversion (P1)
 
## Behavior
- The P0 browser generate_lead, form_submit_success, WhatsApp and checkout events are unchanged. Do not mark qualify_lead as primary alongside generate_lead.
- New, successfully delivered travel_enquiry intakes create three independent platform ledger rows. Business, support, rejected, unresolved and pre-P1 submissions do not qualify. No retroactive backfill. A missed cron run can recover from the durable intake.
- Only the minimal validated consent and GA client/session IDs are captured from the existing browser analytics implementation. Explicit analytics denial prevents GA4 transmission. For unknown analytics consent a pre-existing valid GA cookie is required, matching the existing site's non-denied analytics policy; advertising consent is not inferred. Offline advertising candidates require affirmative ad_storage and ad_user_data consent. No contact identifiers, free text, or raw URLs are sent in the new event.
- For GA4 configure GA4_MP_API_SECRET in production (existing NEXT_PUBLIC_GA_MEASUREMENT_ID). The cron runs independently of mail and screening. Rows remain awaiting_config when missing. The same existing authenticated cron runs every 5 minutes. A 2xx MP response means submitted, not confirmed in GA4 reports or attributed to an ad. Session IDs are used only inside the 24-hour session attribution window; GA4 delivery expires after 71 hours rather than inventing a new timestamp. 429 is retried with the same event identity; uncertain network/5xx outcomes and expired worker leases are not blindly retried because GA4 does not guarantee event_id deduplication.
- Google Ads uses the offline pilot below. Never import the same milestones from GA4.
- Microsoft Ads: candidates with explicit consent and msclkid are recorded awaiting_config; a verified offline conversion goal, account credentials and supported upload integration are still required. Existing UET goals are unchanged. No direct Microsoft upload is performed.
- No external advertising settings change. No secret goes in Git. Do not send synthetic production conversion data.

## Rollout
1. Apply db/crm/022_qualified_lead_conversions.sql to development, then production.
2. Run complete build and SQL checks against Neon, enable QUALIFIED_LEAD_CONVERSIONS_ENABLED=true in production. The GA4 sender remains inactive until its secret exists.
3. Create an MP API secret in GA4 Admin > Data streams > web stream > Measurement Protocol API secrets; save as encrypted production environment variable GA4_MP_API_SECRET, redeploy. Confirm a real eligible event in GA4, do not fabricate a conversion. GA4 HTTP success is not reporting verification.
4. Audit via aggregate SQL: SELECT platform,status,reason,count(*) FROM conversion_events GROUP BY platform,status,reason ORDER BY platform,status;
5. Audit missing permissions and identifiers. Keep both offline actions secondary.
6. Rollback: turn QUALIFIED_LEAD_CONVERSIONS_ENABLED off; keep the ledger and intake rows. The original receipt conversion, business operations and payment flow remain unchanged.

## Google Ads offline pilot

The check box is optional, unchecked, scoped to this enquiry and limited to
Google Ads measurement. It does not update consent mode or add an audience.
Unknown consent without an affirmative google-v1 choice does not qualify.
Existing touch capture is unchanged. Do not infer permission from a request
for a quote. Never reconstruct historical permissions or click IDs.

In CRM, use 跟进记录 → 新增跟进记录. Save exactly #确认有效咨询 after
a staff member has verified a genuine travel enquiry with a usable contact,
real trip needs and follow-up potential. Save #停止广告回传 to suppress both
stages before sending. This does not retract data already sent to Google.
For a booking, also verify booked_at, booked/in_progress/completed, confirmed
deposit or full payment and positive received amount. Do not use quote value.

The existing screening cron rebuilds attribution.pilot for Google rows with
QUALIFIED_LEAD_CONVERSIONS_ENABLED=true. It never posts to Ads. An empty
object means no eligible stage. manual_ready means eligible for review only.
Recheck the live candidates query and the latest consent before validation.
Use account 8365289748 and these secondary actions only:

| Stage | Action | Time | Stable order_id |
| --- | --- | --- | --- |
| qualified | 7950610253 | staff confirmation | event_id + "-q" |
| booking | 7950720868 | verified booking | event_id + "-b" |

Use one click identifier only. Exclude customer details, Ref, notes and
amounts. Use validate_only=true first via Windsor. Check duplicate sources
and the actual booking timestamp (never infer time from a calendar date).
No automatic live posting. Before live upload, reserve each stage atomically
in attribution.receipts by stage, rechecking eligibility. Store request ID,
poll after at least 30 minutes, reconcile uncertain results before retrying.
The pilot skips stages with any receipt. Never enable parallel GA4 import.
