import { randomUUID } from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import {
  buildR2ObjectKey,
  R2_DOWNLOAD_TTL_SECONDS,
  R2_UPLOAD_TTL_SECONDS,
  validateR2UploadInput,
  type R2UploadInput,
  type R2Visibility,
} from "./r2-storage-policy";

type R2Credentials = { accessKeyId: string; secretAccessKey: string };
type R2RuntimeConfig = {
  accountId: string;
  publicBucket: string;
  privateBucket: string;
  publicBaseUrl: string;
};

export type R2ConfigStatus = {
  configured: boolean;
  accountIdConfigured: boolean;
  publicBucketConfigured: boolean;
  privateBucketConfigured: boolean;
  credentialsConfigured: boolean;
  publicBaseUrlConfigured: boolean;
  missing: string[];
};

export type R2UploadIntent = {
  bucket: string;
  objectKey: string;
  uploadUrl: string;
  expiresInSeconds: number;
  requiredHeaders: Record<string, string>;
  publicUrl: string | null;
};

export type R2ObjectHead = {
  contentType: string | null;
  contentLength: number | null;
  etag: string | null;
  lastModified: string | null;
};

const clients = new Map<R2Visibility, S3Client>();

function runtimeConfig(): R2RuntimeConfig {
  const accountId = process.env.R2_ACCOUNT_ID?.trim() ?? "";
  const publicBucket = process.env.R2_PUBLIC_BUCKET?.trim() || "hct-public-files";
  const privateBucket = process.env.R2_PRIVATE_BUCKET?.trim() || "hct-private-files";
  const publicBaseUrl = (process.env.R2_PUBLIC_BASE_URL?.trim() ?? "").replace(/\/+$/, "");

  if (!/^[a-f0-9]{32}$/i.test(accountId)) throw new Error("R2_ACCOUNT_ID is missing or invalid");
  if (!/^[a-z0-9-]{3,63}$/.test(publicBucket)) throw new Error("R2_PUBLIC_BUCKET is invalid");
  if (!/^[a-z0-9-]{3,63}$/.test(privateBucket)) throw new Error("R2_PRIVATE_BUCKET is invalid");
  if (publicBucket === privateBucket) throw new Error("R2 public and private buckets must be different");
  if (publicBaseUrl) {
    const url = new URL(publicBaseUrl);
    if (url.protocol !== "https:") throw new Error("R2_PUBLIC_BASE_URL must use HTTPS");
  }

  return { accountId, publicBucket, privateBucket, publicBaseUrl };
}

function credentialsFor(visibility: R2Visibility): R2Credentials {
  const prefix = visibility === "public" ? "R2_PUBLIC" : "R2_PRIVATE";
  const specificId = process.env[`${prefix}_ACCESS_KEY_ID`]?.trim() ?? "";
  const specificSecret = process.env[`${prefix}_SECRET_ACCESS_KEY`]?.trim() ?? "";
  if (Boolean(specificId) !== Boolean(specificSecret)) {
    throw new Error(`${prefix} access key configuration is incomplete`);
  }
  if (specificId && specificSecret) return { accessKeyId: specificId, secretAccessKey: specificSecret };

  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() ?? "";
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() ?? "";
  if (!accessKeyId || !secretAccessKey) throw new Error("R2 S3 API credentials are not configured");
  return { accessKeyId, secretAccessKey };
}

export function getR2ConfigStatus(): R2ConfigStatus {
  const missing: string[] = [];
  const accountId = process.env.R2_ACCOUNT_ID?.trim() ?? "";
  const publicBucket = process.env.R2_PUBLIC_BUCKET?.trim() || "hct-public-files";
  const privateBucket = process.env.R2_PRIVATE_BUCKET?.trim() || "hct-private-files";
  const sharedCredentials = Boolean(process.env.R2_ACCESS_KEY_ID?.trim() && process.env.R2_SECRET_ACCESS_KEY?.trim());
  const hasPair = (prefix: string) => {
    const id = process.env[`${prefix}_ACCESS_KEY_ID`]?.trim() ?? "";
    const secret = process.env[`${prefix}_SECRET_ACCESS_KEY`]?.trim() ?? "";
    return Boolean(id) === Boolean(secret) && (Boolean(id && secret) || sharedCredentials);
  };
  const credentialsConfigured = hasPair("R2_PUBLIC") && hasPair("R2_PRIVATE");
  const rawPublicBaseUrl = process.env.R2_PUBLIC_BASE_URL?.trim() ?? "";
  let publicBaseUrlConfigured = false;
  try {
    publicBaseUrlConfigured = new URL(rawPublicBaseUrl).protocol === "https:";
  } catch {
    publicBaseUrlConfigured = false;
  }

  if (!/^[a-f0-9]{32}$/i.test(accountId)) missing.push("R2_ACCOUNT_ID");
  if (!/^[a-z0-9-]{3,63}$/.test(publicBucket)) missing.push("R2_PUBLIC_BUCKET");
  if (!/^[a-z0-9-]{3,63}$/.test(privateBucket) || privateBucket === publicBucket) missing.push("R2_PRIVATE_BUCKET");
  if (!credentialsConfigured) missing.push("R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY");
  if (!publicBaseUrlConfigured) missing.push("R2_PUBLIC_BASE_URL");

  return {
    configured: missing.length === 0,
    accountIdConfigured: /^[a-f0-9]{32}$/i.test(accountId),
    publicBucketConfigured: /^[a-z0-9-]{3,63}$/.test(publicBucket),
    privateBucketConfigured: /^[a-z0-9-]{3,63}$/.test(privateBucket) && privateBucket !== publicBucket,
    credentialsConfigured,
    publicBaseUrlConfigured,
    missing,
  };
}

export function getR2BucketName(visibility: R2Visibility): string {
  const config = runtimeConfig();
  return visibility === "public" ? config.publicBucket : config.privateBucket;
}

export function getR2Client(visibility: R2Visibility): S3Client {
  const existing = clients.get(visibility);
  if (existing) return existing;

  const config = runtimeConfig();
  const credentials = credentialsFor(visibility);
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    forcePathStyle: true,
    requestChecksumCalculation: "WHEN_REQUIRED",
    credentials,
  });
  clients.set(visibility, client);
  return client;
}

export function getR2PublicUrl(objectKey: string): string {
  const { publicBaseUrl } = runtimeConfig();
  if (!publicBaseUrl) throw new Error("R2_PUBLIC_BASE_URL is not configured");
  const encodedKey = objectKey.split("/").map(encodeURIComponent).join("/");
  return `${publicBaseUrl}/${encodedKey}`;
}

export async function createR2UploadIntent(input: R2UploadInput): Promise<R2UploadIntent> {
  const validation = validateR2UploadInput(input);
  if (!validation.ok) throw new Error(validation.error);

  const file = validation.value;
  const objectId = randomUUID();
  const objectKey = buildR2ObjectKey(file.visibility, objectId, file.extension, new Date(), file.leadId);
  const bucket = getR2BucketName(file.visibility);
  const cacheControl = file.visibility === "public" ? "public, max-age=31536000, immutable" : "private, no-store";
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: objectKey,
    ContentType: file.contentType,
    CacheControl: cacheControl,
  });
  const uploadUrl = await getSignedUrl(getR2Client(file.visibility), command, {
    expiresIn: R2_UPLOAD_TTL_SECONDS,
    signableHeaders: new Set(["content-type", "cache-control"]),
  });

  return {
    bucket,
    objectKey,
    uploadUrl,
    expiresInSeconds: R2_UPLOAD_TTL_SECONDS,
    requiredHeaders: {
      "Content-Type": file.contentType,
      "Cache-Control": cacheControl,
    },
    publicUrl: file.visibility === "public" ? getR2PublicUrl(objectKey) : null,
  };
}

export async function headR2Object(
  visibility: R2Visibility,
  objectKey: string,
): Promise<R2ObjectHead | null> {
  try {
    const result = await getR2Client(visibility).send(new HeadObjectCommand({
      Bucket: getR2BucketName(visibility),
      Key: objectKey,
    }));
    return {
      contentType: result.ContentType ?? null,
      contentLength: typeof result.ContentLength === "number" ? result.ContentLength : null,
      etag: result.ETag ?? null,
      lastModified: result.LastModified?.toISOString() ?? null,
    };
  } catch (error) {
    const status = (error as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
    if (status === 404) return null;
    throw error;
  }
}

export async function createR2PrivateDownloadUrl(
  objectKey: string,
  originalName: string,
  contentType?: string | null,
): Promise<string> {
  const filename = originalName.replace(/[\r\n"\\]/g, "_").slice(0, 160) || "download";
  const asciiFallback = filename.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
  const encoded = encodeURIComponent(filename).replace(/[!'()*]/g, (char) =>
    `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  const command = new GetObjectCommand({
    Bucket: getR2BucketName("private"),
    Key: objectKey,
    ResponseContentDisposition: `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`,
    ...(contentType ? { ResponseContentType: contentType } : {}),
    ResponseCacheControl: "private, no-store",
  });
  return getSignedUrl(getR2Client("private"), command, {
    expiresIn: R2_DOWNLOAD_TTL_SECONDS,
  });
}

export async function deleteR2Object(
  visibility: R2Visibility,
  objectKey: string,
): Promise<void> {
  await getR2Client(visibility).send(new DeleteObjectCommand({
    Bucket: getR2BucketName(visibility),
    Key: objectKey,
  }));
}

export async function verifyR2Buckets(): Promise<{ public: boolean; private: boolean }> {
  const [publicResult, privateResult] = await Promise.allSettled([
    getR2Client("public").send(new HeadBucketCommand({ Bucket: getR2BucketName("public") })),
    getR2Client("private").send(new HeadBucketCommand({ Bucket: getR2BucketName("private") })),
  ]);
  return {
    public: publicResult.status === "fulfilled",
    private: privateResult.status === "fulfilled",
  };
}
