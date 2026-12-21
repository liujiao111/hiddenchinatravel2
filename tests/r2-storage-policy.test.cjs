const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const filename = path.resolve(__dirname, "../src/lib/r2-storage-policy.ts");
const source = fs.readFileSync(filename, "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const moduleObject = { exports: {} };
new Function("exports", "require", "module", compiled)(moduleObject.exports, require, moduleObject);
const {
  buildR2ObjectKey,
  sanitizeR2Filename,
  validateR2UploadInput,
  R2_MAX_DOCUMENT_BYTES,
  R2_MAX_IMAGE_BYTES,
} = moduleObject.exports;

const leadId = "a12c0c22-7d81-4a31-9d34-0bd72b71aa90";
const objectId = "b23d0c22-7d81-4a31-9d34-0bd72b71aa91";

test("public images accept safe raster formats and enforce the image size limit", () => {
  const result = validateR2UploadInput({
    visibility: "public",
    originalName: "Dali Lake.JPG",
    contentType: "IMAGE/JPEG; charset=binary",
    sizeBytes: R2_MAX_IMAGE_BYTES,
  });
  assert.equal(result.ok, true);
  assert.equal(result.value.extension, "jpg");
  assert.equal(result.value.contentType, "image/jpeg");

  const tooLarge = validateR2UploadInput({
    visibility: "public",
    originalName: "large.png",
    contentType: "image/png",
    sizeBytes: R2_MAX_IMAGE_BYTES + 1,
  });
  assert.equal(tooLarge.ok, false);
});

test("public bucket rejects documents and active content formats", () => {
  for (const contentType of ["application/pdf", "image/svg+xml", "text/html", "application/javascript"]) {
    const result = validateR2UploadInput({
      visibility: "public",
      originalName: "payload",
      contentType,
      sizeBytes: 100,
    });
    assert.equal(result.ok, false, contentType);
  }
});

test("private documents require a valid CRM lead and enforce document size limit", () => {
  const result = validateR2UploadInput({
    visibility: "private",
    originalName: "quotation.pdf",
    contentType: "application/pdf",
    sizeBytes: R2_MAX_DOCUMENT_BYTES,
    leadId,
  });
  assert.equal(result.ok, true);
  assert.equal(result.value.extension, "pdf");
  assert.equal(result.value.leadId, leadId);

  const missingLead = validateR2UploadInput({
    visibility: "private",
    originalName: "quotation.pdf",
    contentType: "application/pdf",
    sizeBytes: 100,
  });
  assert.equal(missingLead.ok, false);

  const tooLarge = validateR2UploadInput({
    visibility: "private",
    originalName: "quotation.pdf",
    contentType: "application/pdf",
    sizeBytes: R2_MAX_DOCUMENT_BYTES + 1,
    leadId,
  });
  assert.equal(tooLarge.ok, false);
});

test("private bucket rejects HTML, SVG and executable formats", () => {
  for (const contentType of ["text/html", "image/svg+xml", "application/x-msdownload"]) {
    const result = validateR2UploadInput({
      visibility: "private",
      originalName: "payload",
      contentType,
      sizeBytes: 100,
      leadId,
    });
    assert.equal(result.ok, false, contentType);
  }
});

test("filename sanitizer strips path traversal and control characters", () => {
  assert.equal(sanitizeR2Filename("../../secret.pdf"), "secret.pdf");
  assert.equal(sanitizeR2Filename(String.raw`C:\temp\passport.jpg`), "passport.jpg");
  assert.equal(sanitizeR2Filename("  "), "file");
});

test("object keys use random IDs and isolate private files by lead", () => {
  const date = new Date("2026-12-17T12:00:00.000Z");
  assert.equal(
    buildR2ObjectKey("public", objectId, "webp", date),
    `site/2026/12/${objectId}.webp`,
  );
  assert.equal(
    buildR2ObjectKey("private", objectId, "pdf", date, leadId),
    `crm/${leadId}/2026/12/${objectId}.pdf`,
  );
  assert.throws(() => buildR2ObjectKey("private", objectId, "pdf", date), /lead/i);
  assert.throws(() => buildR2ObjectKey("public", "not-a-uuid", "pdf", date), /ID/i);
});
