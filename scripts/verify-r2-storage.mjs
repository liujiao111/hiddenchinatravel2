// Manual Cloudflare R2 connection canary.
// Writes a uniquely named diagnostic object to each bucket, reads it back, and deletes it.
// The public check also fetches the object through the configured custom domain.
// Never prints credentials or signed URLs.
import { randomUUID } from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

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
    requestChecksumCalculation: "WHEN_REQUIRED",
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
    await client.send(new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: expected,
      ContentType: "text/plain",
      CacheControl: "private, no-store",
    }));
    created = true;

    const signedPut = await getSignedUrl(client, new PutObjectCommand({
      Bucket: bucket, Key: key, ContentType: "text/plain", CacheControl: "private, no-store",
    }), { expiresIn: 60, signableHeaders: new Set(["content-type", "cache-control"]) });
    for (const origin of ["https://hiddenchinatravel.com", "https://hiddenchinatravel2-git-feat-r2-storage-p0-liujiao111s-projects.vercel.app"]) {
      const preflight = await fetch(signedPut, { method: "OPTIONS", headers: {
        Origin: origin, "Access-Control-Request-Method": "PUT", "Access-Control-Request-Headers": "content-type,cache-control",
      }, signal: AbortSignal.timeout(15000), redirect: "error" });
      if (!preflight.ok || preflight.headers.get("access-control-allow-origin") !== origin ||
        !preflight.headers.get("access-control-allow-methods")?.includes("PUT")) {
        console.error(`[r2-canary] ${label} CORS preflight FAIL (HTTP ${preflight.status})`);
        throw new Error("CORS preflight failed");
      }
    }
    const deniedPreflight = await fetch(signedPut, { method: "OPTIONS", headers: {
      Origin: "https://untrusted.example", "Access-Control-Request-Method": "PUT",
    }, signal: AbortSignal.timeout(15000), redirect: "error" });
    if (deniedPreflight.headers.get("access-control-allow-origin")) throw new Error("Unexpected untrusted CORS origin");
    console.log(`[r2-canary] ${label} CORS PASS (allowed origins + untrusted origin denied)`);

    const uploaded = await fetch(signedPut, { method: "PUT", body: expected, headers: {
      "Content-Type": "text/plain", "Cache-Control": "private, no-store", Origin: "https://hiddenchinatravel.com",
    }, signal: AbortSignal.timeout(15000), redirect: "error" });
    if (!uploaded.ok) {
      console.error(`[r2-canary] ${label} signed PUT FAIL (HTTP ${uploaded.status})`);
      throw new Error("Signed PUT failed");
    }
    console.log(`[r2-canary] ${label} signed PUT PASS`);

    const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    const actual = await response.Body?.transformToString();
    if (actual !== expected) throw new Error("Canary content mismatch");
    console.log(`[r2-canary] ${label} S3 GET content PASS`);

    const signedGet = await getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: 60 });
    const signedResponse = await fetch(signedGet, { signal: AbortSignal.timeout(15000), redirect: "error" });
    if (!signedResponse.ok || await signedResponse.text() !== expected) {
      console.error(`[r2-canary] ${label} signed GET FAIL (HTTP ${signedResponse.status})`);
      throw new Error("Signed GET verification failed");
    }
    console.log(`[r2-canary] ${label} signed GET content PASS`);
    if (label === "private") {
      const unsigned = new URL(signedGet);
      unsigned.search = "";
      const denied = await fetch(unsigned, { signal: AbortSignal.timeout(15000), redirect: "error" });
      console.log(`[r2-canary] private anonymous S3 HTTP ${denied.status}`);
      if (denied.status === 400) {
        const body = await denied.text();
        const code = body.match(/<Code>([A-Za-z0-9_]{1,80})<\/Code>/)?.[1] ?? "unknown";
        const message = body.match(/<Message>([^<]{1,500})<\/Message>/)?.[1] ?? "";
        const missingAuth = /(?:missing|requires?|required|not (?:provided|present)|must (?:be|provide)).{0,80}(?:authorization|authentication|signature)|(?:authorization|authentication|signature).{0,80}(?:missing|required|not (?:provided|present))/i.test(message) || (code === "InvalidArgument" && /^Invalid Argument:\s*Authorization$/i.test(message.trim()));
        console.log(`[r2-canary] private anonymous error code ${code}; missing authentication: ${missingAuth}`);
        if (!missingAuth || !["InvalidArgument", "InvalidRequest", "AccessDenied", "MissingAuthenticationToken", "AuthorizationHeaderMalformed"].includes(code) || body.includes(expected)) {
          throw new Error("Anonymous HTTP 400 was not a verified authentication rejection");
        }
      } else if (![401, 403].includes(denied.status)) {
        throw new Error(`Unexpected anonymous HTTP ${denied.status}`);
      } else if ((await denied.text()).includes(expected)) {
        throw new Error("Anonymous response exposed private contents");
      }
      const tampered = new URL(signedGet);
      const signature = tampered.searchParams.get("X-Amz-Signature");
      if (!signature || !/^[0-9a-f]{64}$/i.test(signature)) throw new Error("Missing signature");
      tampered.searchParams.set("X-Amz-Signature", (signature[0] === "0" ? "1" : "0") + signature.slice(1));
      const tamperedResponse = await fetch(tampered, { signal: AbortSignal.timeout(15000), redirect: "error" });
      if (![401, 403].includes(tamperedResponse.status) || (await tamperedResponse.text()).includes(expected)) {
        throw new Error(`Tampered signature was not rejected (HTTP ${tamperedResponse.status})`);
      }
      console.log(`[r2-canary] private tampered signature rejected (HTTP ${tamperedResponse.status})`);
      const privateOnPublicDomain = await fetch(`${publicBaseUrl}/${key.split("/").map(encodeURIComponent).join("/")}`, {
        signal: AbortSignal.timeout(15000), redirect: "error",
      });
      if (![403, 404].includes(privateOnPublicDomain.status) || (await privateOnPublicDomain.text()).includes(expected)) {
        throw new Error(`Private object not isolated from public domain (HTTP ${privateOnPublicDomain.status})`);
      }
      console.log(`[r2-canary] private object not served by public domain (HTTP ${privateOnPublicDomain.status})`);
    }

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
      console.log("[r2-canary] private bucket PASS (S3 read/write, signed GET, unsigned S3 request denied)");
    }
  } catch (error) {
    const status = error?.$metadata?.httpStatusCode ?? "unknown";
    console.error(`[r2-canary] ${label} bucket FAIL (HTTP ${status}; ${error?.name ?? "Error"})`);
    throw error;
  } finally {
    if (created) {
      try {
        await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
        try {
          await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
          throw new Error("Object still exists after deletion");
        } catch (error) {
          if (error?.$metadata?.httpStatusCode !== 404) throw error;
        }
        console.log(`[r2-canary] ${label} cleanup PASS`);
      } catch {
        console.error(`[r2-canary] ${label} cleanup FAILED; inspect ${bucket}/${key}`);
        throw new Error("Canary cleanup verification failed");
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
