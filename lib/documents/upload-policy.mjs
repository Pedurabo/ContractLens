/**
 * Pure, fail-closed metadata policy for PDF and DOCX ingestion.
 *
 * This policy defines the product-level per-file ceiling. It does not make
 * the legacy Next.js multipart endpoint capable of receiving 1 GiB bodies.
 * Route integration remains blocked until a compatible transfer path exists.
 * Callers must not treat metadata acceptance as proof of file authenticity;
 * content-signature and parser-level validation remain separate requirements.
 */

export const MAX_DOCUMENT_BYTES = 1024 ** 3;

export const DOCUMENT_MIME_TYPES = Object.freeze({
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
});

const EXTENSION_MIME_TYPES = Object.freeze({
  ".pdf": DOCUMENT_MIME_TYPES.pdf,
  ".docx": DOCUMENT_MIME_TYPES.docx,
});

function deny(reason) {
  return Object.freeze({ allowed: false, reason });
}

export function evaluateDocumentUploadMetadata(input) {
  const { fileName, mimeType, size } = input ?? {};

  if (typeof fileName !== "string" || !fileName.trim() || fileName.length > 255) {
    return deny("INVALID_FILE_NAME");
  }

  if (!Number.isSafeInteger(size) || size <= 0) {
    return deny("INVALID_FILE_SIZE");
  }

  if (size > MAX_DOCUMENT_BYTES) {
    return deny("FILE_TOO_LARGE");
  }

  const extension = fileName.slice(fileName.lastIndexOf(".")).toLowerCase();
  const expectedMimeType = EXTENSION_MIME_TYPES[extension];

  if (!expectedMimeType || !Object.values(DOCUMENT_MIME_TYPES).includes(mimeType)) {
    return deny("UNSUPPORTED_FILE_TYPE");
  }

  if (mimeType !== expectedMimeType) {
    return deny("FILE_TYPE_MISMATCH");
  }

  return Object.freeze({
    allowed: true,
    reason: "UPLOAD_METADATA_ACCEPTED",
    maxBytes: MAX_DOCUMENT_BYTES,
  });
}
