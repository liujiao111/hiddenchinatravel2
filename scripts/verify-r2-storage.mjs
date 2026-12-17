// Manual Cloudflare R2 connection canary. Writes a random test object to each bucket,
// reads it back, and deletes it. Never prints credentials, signed URLs or customer data.
import { randomUUID } from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const accountId = process.env.R2_ACCOUNT_ID?.trim() ?? "";
const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() ?? "";
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() ?? "";
const publicBucket = process.env.R2_PUBLIC_BUCKET?.trim() || "hct-public-files";
const privateBucket = process.env.R2_PRIVATE_BUCKET?.trim() || "hct-private-files";

if (!/^[a-f0-9]{32}$/i.test(accountId) || !accessKeyId || !secretAccessKey) {
  console.error("[r2-canary] Missing R2_ACCOUNT_ID, R2_ACCESS_KEY_ID or R2_SECRET_ACCESS_KEY");
  process.exit(1);
}
if (publicBucket === privateBucket) {
  console.error("[r2-canary] Public and private buckets must be different");
  process.exit(1);
}

const client = new S3Client({
  region: "auto",
  endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  forcePathStyle: true,
  credentials: { accessKeyId, secretAccessKey },
});

async function verifyBucket(bucket, label) {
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
    console.log(`[r2-canary] ${label} bucket PASS`);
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
  await verifyBucket(publicBucket, "public");
  await verifyBucket(privateBucket, "private");
  console.log("[r2-canary] All checks passed");
} catch {
  process.exitCode = 1;
} finally {
  client.destroy();
}
