# Cloudflare R2 storage — P0 setup

This project uses two existing R2 buckets:

- `hct-public-files`: public, cacheable website media.
- `hct-private-files`: private CRM and customer documents.

P0 adds the server-side S3 client, upload policy, presigned upload/download helpers, and a manual connection canary. It does not change the current CRM upload UI, move existing assets, or replace the existing Vercel Blob order JSON store.

## 1. Create R2 S3 credentials

In Cloudflare, open **R2 → Manage R2 API Tokens → Create API token**.

Create an **Account API token** with **Object Read & Write**, scoped to exactly these two buckets:

- `hct-public-files`
- `hct-private-files`

Copy the **Access Key ID** and **Secret Access Key**. These are R2 S3-compatible credentials, not a general Cloudflare API token. The secret is shown only once.

The code supports one shared credential pair scoped to both buckets. If you prefer separate credentials, use the optional public/private environment variables below.

## 2. Configure Vercel environment variables

Add these variables to the `hiddenchinatravel2` Vercel project for Preview and Production. Add Development too if local development will use the real buckets.

| Variable | Value |
| --- | --- |
| `R2_ACCOUNT_ID` | Cloudflare Account ID |
| `R2_ACCESS_KEY_ID` | R2 Access Key ID |
| `R2_SECRET_ACCESS_KEY` | R2 Secret Access Key |
| `R2_PUBLIC_BUCKET` | `hct-public-files` |
| `R2_PRIVATE_BUCKET` | `hct-private-files` |
| `R2_PUBLIC_BASE_URL` | `https://img.hiddenchinatravel.com` after the custom domain is connected |

Optional separate credentials:

- `R2_PUBLIC_ACCESS_KEY_ID` / `R2_PUBLIC_SECRET_ACCESS_KEY`
- `R2_PRIVATE_ACCESS_KEY_ID` / `R2_PRIVATE_SECRET_ACCESS_KEY`

Never add these credentials to GitHub, client-side environment variables, or source code. Do not prefix them with `NEXT_PUBLIC_`.

The S3 endpoint is constructed by the application as:

`https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`

The S3 region is `auto`.

## 3. Public bucket settings

For `hct-public-files`:

1. Keep public access enabled only for this bucket.
2. Connect the custom domain `img.hiddenchinatravel.com` in the bucket's **Settings → Custom Domains** section.
3. Wait until Cloudflare reports the custom domain as active.
4. Do not use the development `r2.dev` URL for production website assets.
5. Keep private customer documents out of this bucket.

Recommended CORS policy (also applied by `node scripts/configure-r2-cors.mjs`):

```json
[
  {
    "AllowedOrigins": [
      "https://hiddenchinatravel.com",
      "https://www.hiddenchinatravel.com",
      "https://hiddenchinatravel2-git-feat-r2-storage-p0-liujiao111s-projects.vercel.app",
      "http://localhost:3000"
    ],
    "AllowedMethods": ["GET", "HEAD", "PUT"],
    "AllowedHeaders": ["Content-Type", "Cache-Control"],
    "ExposeHeaders": ["ETag", "Content-Length"],
    "MaxAgeSeconds": 3600
  }
]
```

## 4. Private bucket settings

For `hct-private-files`:

1. Keep public access disabled.
2. Do not attach a public custom domain.
3. Do not enable the `r2.dev` public development URL.
4. Access objects only through server-authorized short-lived presigned URLs.

Recommended CORS policy:

```json
[
  {
    "AllowedOrigins": [
      "https://hiddenchinatravel.com",
      "https://www.hiddenchinatravel.com",
      "https://hiddenchinatravel2-git-feat-r2-storage-p0-liujiao111s-projects.vercel.app",
      "http://localhost:3000"
    ],
    "AllowedMethods": ["GET", "HEAD", "PUT"],
    "AllowedHeaders": ["Content-Type", "Cache-Control"],
    "ExposeHeaders": ["ETag", "Content-Length"],
    "MaxAgeSeconds": 3600
  }
]
```

The included script adds the production origins, the stable P0 Preview branch origin, and localhost. It merges its named HCT rule into the existing policy and preserves unrelated rules.

**Credential distinction:** the R2 Account API token created under **R2 → Manage R2 API Tokens** returns an Access Key ID and Secret Access Key for the S3 API. Those are the credentials used by the application; they are not accepted by the Cloudflare REST API used by this CORS script.

To run the script, create a separate Cloudflare API token under **My Profile → API Tokens** with **Workers R2 Storage Write** permission for the account. This is an account-level permission that can edit bucket configuration, so use it only temporarily and revoke it after setup. If you prefer not to create this additional token, use the dashboard JSON instructions above instead.

The script requires that temporary Cloudflare API token in `CLOUDFLARE_API_TOKEN`:

```bash
CLOUDFLARE_API_TOKEN=... node scripts/configure-r2-cors.mjs
```

This Cloudflare API token is different from the R2 S3 Access Key ID / Secret Access Key used by the application's AWS SDK client. Do not commit either credential. Remove a temporary Cloudflare API token from Vercel after the one-time CORS setup. If a different Preview URL is used later, add that exact origin to both policies. Do not use a broad wildcard origin for private files.

## 5. Upload policy currently implemented

- Public bucket: JPG, PNG, WebP, AVIF, GIF images only; maximum 20 MB.
- Private bucket: the above images plus PDF, DOC/DOCX, XLS/XLSX, CSV and TXT; images maximum 20 MB and documents maximum 50 MB.
- Presigned PUT URL lifetime: 5 minutes.
- Private presigned GET URL lifetime: 3 minutes.
- Object keys use random UUIDs and do not contain original customer names.
- Public keys use `site/YYYY/MM/`.
- Private keys use `crm/<lead-uuid>/YYYY/MM/`.
- Public uploads receive immutable one-year cache control; private uploads receive `private, no-store`.

The upload helper signs the expected `Content-Type` and `Cache-Control` headers. The browser must send the exact returned headers.

## 6. Verify credentials and bucket access

After adding environment variables to a local shell or a Vercel environment, run:

```bash
node scripts/verify-r2-storage.mjs
```

The script checks both buckets using unique diagnostic objects, S3 and signed PUT/GET, trusted/untrusted CORS, the public custom domain, anonymous private access rejection, tampered signature rejection, and private-object isolation from the public domain. It deletes the test objects in a `finally` block and verifies deletion. It prints only pass/fail statuses and never prints credentials or signed URLs. Run manually; it is not part of the normal build.

Preview acceptance on 2026-12-21: deployment `dpl_5qVpRNJGNA8MpW1gTTfKZFCnesLD` was READY. Both buckets passed all canary checks; anonymous private request returned HTTP 400 with S3 InvalidArgument, tampered signature returned HTTP 403, and the private object was not found on the public domain (HTTP 404). Both test objects were deleted.

P0 validates declared upload metadata, not the actual bytes or a storage-enforced upload size. Before enabling business uploads, P1 must implement authenticated authorization, server-side post-upload size and content validation, and attachment ownership checks.

Do not run this script until the environment variables are configured. It writes temporary diagnostic objects to both buckets.

## 7. Scope boundaries

P0 does not:

- change CRM screens or add customer attachment rows;
- expose a public upload endpoint;
- migrate existing website images;
- remove the existing `BLOB_READ_WRITE_TOKEN`;
- change `src/lib/driver-orders.mjs` or the Vercel Blob order JSON flow.

CRM upload/download routes, Neon attachment metadata, employee/lead permission checks, and the CRM attachment UI belong to P1. Historical media migration belongs to P2.
