import test from "node:test";
import assert from "node:assert/strict";
import {
  DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_BYTES,
  evaluateDocumentUploadMetadata,
} from "../../lib/documents/upload-policy.mjs";

const pdf = {
  fileName: "agreement.pdf",
  mimeType: DOCUMENT_MIME_TYPES.pdf,
  size: 1024,
};

test("accepts a PDF at the exact 1 GiB product ceiling", () => {
  const result = evaluateDocumentUploadMetadata({
    ...pdf,
    size: MAX_DOCUMENT_BYTES,
  });
  assert.equal(result.allowed, true);
  assert.equal(result.maxBytes, 1024 ** 3);
});

test("accepts a DOCX below the 1 GiB product ceiling", () => {
  const result = evaluateDocumentUploadMetadata({
    fileName: "agreement.docx",
    mimeType: DOCUMENT_MIME_TYPES.docx,
    size: MAX_DOCUMENT_BYTES - 1,
  });
  assert.equal(result.allowed, true);
});

test("rejects a file one byte above the product ceiling", () => {
  const result = evaluateDocumentUploadMetadata({
    ...pdf,
    size: MAX_DOCUMENT_BYTES + 1,
  });
  assert.deepEqual(result, { allowed: false, reason: "FILE_TOO_LARGE" });
});

test("rejects zero, negative, fractional, unsafe and nonnumeric sizes", () => {
  for (const size of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, "1024", NaN]) {
    assert.equal(
      evaluateDocumentUploadMetadata({ ...pdf, size }).reason,
      "INVALID_FILE_SIZE",
    );
  }
});

test("rejects unsupported extensions and MIME types", () => {
  assert.equal(
    evaluateDocumentUploadMetadata({ ...pdf, fileName: "agreement.txt" }).reason,
    "UNSUPPORTED_FILE_TYPE",
  );
  assert.equal(
    evaluateDocumentUploadMetadata({ ...pdf, mimeType: "text/plain" }).reason,
    "UNSUPPORTED_FILE_TYPE",
  );
});

test("rejects extension and MIME type mismatches", () => {
  assert.equal(
    evaluateDocumentUploadMetadata({
      ...pdf,
      fileName: "agreement.docx",
    }).reason,
    "FILE_TYPE_MISMATCH",
  );
});

test("rejects empty and excessively long file names", () => {
  assert.equal(
    evaluateDocumentUploadMetadata({ ...pdf, fileName: " " }).reason,
    "INVALID_FILE_NAME",
  );
  assert.equal(
    evaluateDocumentUploadMetadata({ ...pdf, fileName: `${"a".repeat(252)}.pdf` }).reason,
    "INVALID_FILE_NAME",
  );
});
