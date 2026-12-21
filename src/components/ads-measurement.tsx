"use client";

import { useSyncExternalStore } from "react";
import { useLocale } from "next-intl";
import { ATTRIBUTION_KEY, parseAttribution, readTrackingParams } from "@/lib/attribution";
import { measurementAllowed } from "@/lib/lead-ref-client";

function eligible() {
  try {
    if (!measurementAllowed()) return false;
    const params = readTrackingParams(new URL(window.location.href));
    if (params.gclid || params.wbraid || params.gbraid) return true;
    if (params.msclkid) return false;
    const previous = parseAttribution(localStorage.getItem(ATTRIBUTION_KEY));
    if (!previous || previous.expires <= Date.now()) return false;
    const paid = [previous.session, previous.last].map(t => t.params)
      .find(p => p.gclid || p.wbraid || p.gbraid || p.msclkid);
    return Boolean(paid && !paid.msclkid);
  } catch { return false; }
}
function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  return () => window.removeEventListener("storage", refresh);
}

export function AdsMeasurement() {
  const zh = useLocale() === "zh";
  const visible = useSyncExternalStore(subscribe, eligible, () => false);
  if (!visible) return null;
  return <label className="ads-measurement preview-consent">
    <input type="checkbox" name="adsMeasurement" value="google-v1" autoComplete="off" />
    <span>{zh
      ? "可选。我同意 Hidden China Travel 保存广告点击标识，并与 Google 分享该标识及咨询、预订结果和时间，仅用于衡量广告效果。"
      : "Optional. I agree that Hidden China Travel may store my ad click ID and share it with Google along with enquiry and booking outcomes and times to measure ad performance."}</span>
  </label>;
}
