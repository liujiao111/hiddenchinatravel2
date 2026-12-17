// Apply the narrowly scoped R2 CORS policies for the HCT website.
// Requires a Cloudflare API token with Workers R2 Storage Write on these two buckets.
// This merges the named HCT rule into each existing policy and preserves unrelated rules.
const accountId = process.env.R2_ACCOUNT_ID?.trim() ?? "";
const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim() ?? "";
const publicBucket = process.env.R2_PUBLIC_BUCKET?.trim() || "hct-public-files";
const privateBucket = process.env.R2_PRIVATE_BUCKET?.trim() || "hct-private-files";

if (!/^[a-f0-9]{32}$/i.test(accountId)) {
  console.error("[r2-cors] Missing or invalid R2_ACCOUNT_ID");
  process.exit(1);
}
if (!apiToken) {
  console.error("[r2-cors] Missing CLOUDFLARE_API_TOKEN");
  process.exit(1);
}
if (publicBucket === privateBucket) {
  console.error("[r2-cors] Public and private buckets must be different");
  process.exit(1);
}

const origins = [
  "https://hiddenchinatravel.com",
  "https://www.hiddenchinatravel.com",
  "https://hiddenchinatravel2-git-feat-r2-storage-p0-liujiao111s-projects.vercel.app",
  "http://localhost:3000",
];

const desiredRules = {
  [publicBucket]: {
    id: "hct-public-site-media",
    allowed: {
      origins,
      methods: ["GET", "HEAD", "PUT"],
      headers: ["Content-Type", "Cache-Control"],
    },
    exposeHeaders: ["ETag", "Content-Length"],
    maxAgeSeconds: 3600,
  },
  [privateBucket]: {
    id: "hct-private-crm-files",
    allowed: {
      origins,
      methods: ["GET", "HEAD", "PUT"],
      headers: ["Content-Type", "Cache-Control"],
    },
    exposeHeaders: ["ETag", "Content-Length"],
    maxAgeSeconds: 3600,
  },
};

async function api(bucket, method, body) {
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${encodeURIComponent(bucket)}/cors`;
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${apiToken}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(20000),
  });
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`${bucket}: Cloudflare returned a non-JSON response (HTTP ${response.status})`);
  }
  if (!response.ok || data?.success !== true) {
    const messages = Array.isArray(data?.errors)
      ? data.errors.map((item) => item.message).filter(Boolean).join("; ")
      : "";
    throw new Error(`${bucket}: Cloudflare API failed (HTTP ${response.status})${messages ? `: ${messages}` : ""}`);
  }
  return data.result ?? {};
}

for (const [bucket, desired] of Object.entries(desiredRules)) {
  const current = await api(bucket, "GET");
  const existingRules = Array.isArray(current.rules) ? current.rules : [];
  const mergedRules = existingRules.filter((rule) => rule?.id !== desired.id);
  mergedRules.push(desired);

  await api(bucket, "PUT", { rules: mergedRules });

  const verified = await api(bucket, "GET");
  const rules = Array.isArray(verified.rules) ? verified.rules : [];
  const saved = rules.find((rule) => rule?.id === desired.id);
  if (!saved) throw new Error(`${bucket}: CORS verification failed`);
  if (JSON.stringify(saved.allowed?.origins ?? []) !== JSON.stringify(origins)) {
    throw new Error(`${bucket}: saved CORS origins do not match the intended policy`);
  }
  console.log(`[r2-cors] ${bucket}: PASS (${rules.length} rule(s); HCT rule verified)`);
}

console.log("[r2-cors] Both bucket CORS policies are configured and verified.");
