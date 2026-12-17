export type R2Visibility = "public" | "private";

export type R2UploadInput = {
  visibility: R2Visibility;
  originalName: unknown;
  contentType: unknown;
  sizeBytes: unknown;
  leadId?: unknown;
};

export type ValidatedR2Upload = {
  visibility: R2Visibility;
  originalName: string;
  contentType: string;
  sizeBytes: number;
  extension: string;
  leadId: string | null;
};

export type R2UploadValidation =
  | { ok: true; value: ValidatedR2Upload }
  | { ok: false; error: string };

export const R2_UPLOAD_TTL_SECONDS = 300;
export const R2_DOWNLOAD_TTL_SECONDS = 180;
export const R2_MAX_IMAGE_BYTES = 20 * 1024 * 1024;
export const R2_MAX_DOCUMENT_BYTES = 50 * 1024 * 1024;

const imageExtensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

const privateExtensions: Record<string, string> = {
  ...imageExtensions,
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "text/plain": "txt",
  "text/csv": "csv",
};

const uuidPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export function isR2Uuid(value: unknown): value is string {
  return typeof value === "string" && uuidPattern.test(value);
}

export function normalizeR2ContentType(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.split(";")[0].trim().toLowerCase();
}

export function sanitizeR2Filename(value: unknown): string {
  if (typeof value !== "string") return "file";
  const leaf = value.normalize("NFKC").split(/[\\/]/).pop() ?? "";
  const cleaned = leaf
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[^\p{L}\p{N} ._()\-]/gu, "_")
    .replace(/^\.+/, "")
    .trim()
    .slice(0, 160);
  return cleaned || "file";
}

export function validateR2UploadInput(input: R2UploadInput): R2UploadValidation {
  if (input.visibility !== "public" && input.visibility !== "private") {
    return { ok: false, error: "文件存储类型无效" };
  }

  const originalName = sanitizeR2Filename(input.originalName);
  const contentType = normalizeR2ContentType(input.contentType);
  const sizeBytes = typeof input.sizeBytes === "number" ? input.sizeBytes : Number(input.sizeBytes);
  const allowed = input.visibility === "public" ? imageExtensions : privateExtensions;
  const extension = allowed[contentType];

  if (!extension) {
    return {
      ok: false,
      error: input.visibility === "public"
        ? "公开资源仅支持 JPG、PNG、WebP、AVIF 和 GIF 图片"
        : "文件格式不支持，请上传图片、PDF、Word、Excel、CSV 或 TXT 文件",
    };
  }
  if (!Number.isSafeInteger(sizeBytes) || sizeBytes <= 0) {
    return { ok: false, error: "文件大小无效" };
  }

  const maxBytes = contentType.startsWith("image/") ? R2_MAX_IMAGE_BYTES : R2_MAX_DOCUMENT_BYTES;
  if (sizeBytes > maxBytes) {
    return {
      ok: false,
      error: contentType.startsWith("image/")
        ? "图片不能超过 20 MB"
        : "文档不能超过 50 MB",
    };
  }

  let leadId: string | null = null;
  if (input.visibility === "private") {
    if (!isR2Uuid(input.leadId)) return { ok: false, error: "私有文件必须关联有效的客户记录" };
    leadId = input.leadId;
  }

  return {
    ok: true,
    value: { visibility: input.visibility, originalName, contentType, sizeBytes, extension, leadId },
  };
}

export function buildR2ObjectKey(
  visibility: R2Visibility,
  objectId: string,
  extension: string,
  date = new Date(),
  leadId?: string | null,
): string {
  if (!isR2Uuid(objectId)) throw new Error("Invalid R2 object ID");
  if (!/^[a-z0-9]{1,8}$/.test(extension)) throw new Error("Invalid R2 extension");
  const year = String(date.getUTCFullYear());
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");

  if (visibility === "public") return `site/${year}/${month}/${objectId}.${extension}`;
  if (!isR2Uuid(leadId)) throw new Error("Private R2 objects must belong to a CRM lead");
  return `crm/${leadId}/${year}/${month}/${objectId}.${extension}`;
}
