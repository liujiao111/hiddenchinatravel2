// Manual Cloudflare R2 connection canary.
// Writes a uniquely named diagnostic object to each bucket, reads it back, and deletes it.
// The public check also fetches the object through the configured custom domain.
// Never prints credentials or signed URLs.
import { randomUUID } from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const accountId = process.env.R2_ACCOUNT_ID?.trim() ?? "";
const publicBucket = process.env.R2_PUBLIC_BUCKET?.trim() || "hct-public-files";
const privateBucket = process.env.R2_PRIVATE_BUCKET?.trim() || "hct-private-files";
let publicBaseUrl = process.env.R2_PUBLIC_BASE_URL?.trim() ?? "";
while (publicBaseUrl.endsWith("/")) publicBaseUrl = publicBaseUrl.slice(0, -1);

if (!/^[a-f0-9]{32}$/i.test(accountId)) {
  console.error("[r2-canary] Missing or invalid R2_ACCOUNT_ID");
  process.exit(1);
}
let publicUrl;
try {
  publicUrl = new URL(publicBaseUrl);
} catch {
  publicUrl = null;
}
if (!publicUrl || publicUrl.protocol !== "https:") {
  console.error("[r2-canary] Missing or invalid HTTPS R2_PUBLIC_BASE_URL");
  process.exit(1);
}
if (publicBucket === privateBucket) {
  console.error("[r2-canary] Public and private buckets must be different");
  process.exit(1);
}

function createClient(label) {
  const prefix = label === "public" ? "R2_PUBLIC" : "R2_PRIVATE";
  const accessKeyId = process.env[`${prefix}_ACCESS_KEY_ID`]?.trim()
    || process.env.R2_ACCESS_KEY_ID?.trim()
    || "";
  const secretAccessKey = process.env[`${prefix}_SECRET_ACCESS_KEY`]?.trim()
    || process.env.R2_SECRET_ACCESS_KEY?.trim()
    || "";
  if (!accessKeyId || !secretAccessKey) {
    throw new Error(`Missing ${prefix} or shared R2 S3 credentials`);
  }
  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey },
  });
}

const clients = {
  public: createClient("public"),
  private: createClient("private"),
};

async function verifyBucket(client, bucket, label) {
  const key = `diagnostics/${randomUUID()}.txt`;
  const expected = `hct-r2-canary:${label}:${randomUUID()}`;
  let created = false;
  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
    await client.send(new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: expected,
      ContentType: "text/plain",
      CacheControl: "private, no-store",
    }));
    created = true;

    const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    const actual = await response.Body?.transformToString();
    if (actual !== expected) throw new Error("Canary content mismatch");

    if (label === "public") {
      const encodedKey = key.split("/").map(encodeURIComponent).join("/");
      const publicResponse = await fetch(`${publicBaseUrl}/${encodedKey}`, {
        signal: AbortSignal.timeout(15000),
      });
      if (!publicResponse.ok) {
        throw new Error(`Public custom domain returned HTTP ${publicResponse.status}`);
      }
      const publicContent = await publicResponse.text();
      if (publicContent !== expected) throw new Error("Public custom-domain content mismatch");
      console.log("[r2-canary] public bucket PASS (S3 read/write + img custom domain)");
    } else {
      console.log("[r2-canary] private bucket PASS (S3 read/write; no public URL)");
    }
  } catch (error) {
    const status = error?.$metadata?.httpStatusCode ?? "unknown";
    console.error(`[r2-canary] ${label} bucket FAIL (HTTP ${status})`);
    throw error;
  } finally {
    if (created) {
      try {
        await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
      } catch {
        console.error(`[r2-canary] ${label} cleanup FAILED; remove diagnostics object manually`);
      }
    }
  }
}

try {
  await verifyBucket(clients.public, publicBucket, "public");
  await verifyBucket(clients.private, privateBucket, "private");
  console.log("[r2-canary] All checks passed");
} catch {
  process.exitCode = 1;
} finally {
  clients.public.destroy();
  clients.private.destroy();
}
