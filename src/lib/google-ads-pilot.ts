import { crmSql } from "./crm-store";

// Keep the existing event as the durable parent. Never create a second GA4
// row or treat the screening time as a sales milestone. No network dispatch.
export const candidates = `
WITH source AS (
 SELECT e.event_id,e.attribution a,e.crm_lead_id,l.status,l.payment_status,
        l.received_amount,l.booked_at,i.created_at,
        CASE WHEN e.attribution->>'click_at' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:.]+Z$'
             AND pg_input_is_valid(e.attribution->>'click_at','timestamptz')
             THEN (e.attribution->>'click_at')::timestamptz END AS clicked,
        q.body AS decision,q.created_at AS confirmed
 FROM conversion_events e
 JOIN enquiry_intakes i ON i.id=e.intake_id AND i.crm_lead_id=e.crm_lead_id
 JOIN leads l ON l.id=e.crm_lead_id
 LEFT JOIN LATERAL (
   SELECT body,created_at FROM lead_activities
   WHERE lead_id=l.id AND kind='note' AND created_at>=i.created_at
     AND (actor='admin' OR actor ~ ' [(][0-9a-f-]{36}[)]$')
     AND body IN ('#确认有效咨询','#停止广告回传')
   ORDER BY created_at DESC,id DESC LIMIT 1
 ) q ON true
 WHERE e.platform='google_ads' AND e.status IN ('awaiting_config','manual_ready')
   AND e.attribution->>'google_measurement'='google-v1'
   AND i.payload#>>'{conversion,google_measurement}'='google-v1'
   AND i.status='delivered' AND i.intent='travel_enquiry' AND l.category='travel'
   AND l.status NOT IN ('cancelled','lost','paused')
   AND e.ref=i.payload#>>'{formRecord,ref}'
   AND coalesce(i.payload#>>'{intake,name}','') NOT ILIKE 'HCT QA TEST%'
   AND coalesce(i.payload#>>'{intake,email}','') NOT ILIKE '%@example.test'
   AND NOT EXISTS (SELECT 1 FROM conversion_events x WHERE x.platform='google_ads'
       AND x.event_id<>e.event_id AND (x.crm_lead_id=e.crm_lead_id OR x.ref=e.ref))
   AND NOT EXISTS (SELECT 1 FROM conversion_events x WHERE x.intake_id=e.intake_id
       AND x.platform='ga4' AND x.status IN ('sending','submitted','uncertain'))
), allowed AS (
 SELECT * FROM source WHERE decision='#确认有效咨询'
   AND confirmed BETWEEN created_at AND now()
   AND clicked<created_at AND clicked>now()-interval '90 days'
   AND NOT (a->>'ad_storage'='denied' OR a->>'ad_user_data'='denied' OR a->>'analytics_storage'='denied')
   AND num_nonnulls(a->>'gclid',a->>'gbraid',a->>'wbraid')=1
   AND coalesce(a->>'gclid',a->>'gbraid',a->>'wbraid') ~ '^[A-Za-z0-9_-]{8,160}$'
)
SELECT event_id, 'qualified' AS stage, confirmed AS happened_at FROM allowed
UNION ALL
SELECT event_id, 'booking', booked_at FROM allowed
 WHERE status IN ('booked','in_progress','completed')
   AND payment_status IN ('deposit_confirmed','paid_confirmed') AND received_amount>0
   AND booked_at BETWEEN created_at AND now()`;

// Replace only the candidate list. Revoke stale eligibility on the next run,
// leaving request receipts and all other platform data untouched.
export async function refreshGooglePilot() {
  return crmSql(`WITH eligible AS (${candidates}), planned AS (
    SELECT e.event_id,coalesce(jsonb_object_agg(c.stage,c.happened_at)
      FILTER (WHERE c.stage IS NOT NULL AND NOT (coalesce(e.attribution->'receipts','{}'::jsonb) ? c.stage)), '{}'::jsonb) AS stages
    FROM conversion_events e LEFT JOIN eligible c USING(event_id)
    WHERE e.platform='google_ads' AND e.status IN ('awaiting_config','manual_ready')
      AND e.attribution->>'google_measurement'='google-v1'
    GROUP BY e.event_id
  )
  UPDATE conversion_events e SET attribution=jsonb_set(e.attribution,'{pilot}',p.stages),
    status=CASE WHEN p.stages='{}'::jsonb THEN 'awaiting_config' ELSE 'manual_ready' END,
    reason=CASE WHEN p.stages='{}'::jsonb THEN 'no_eligible_stage' ELSE 'windsor_validation_required' END,updated_at=now()
  FROM planned p WHERE e.event_id=p.event_id AND e.platform='google_ads'
    AND e.status IN ('awaiting_config','manual_ready')
    AND e.attribution->'pilot' IS DISTINCT FROM p.stages RETURNING e.event_id`);
}
