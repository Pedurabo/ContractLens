import type { Prisma } from "../../src/generated/prisma/client";

const AUTHORIZATION_PATHS = new Set([
  "SHARE_GRANT",
  "INTERNAL_TENANT",
  "UNSUPPORTED_PRINCIPAL",
]);

const ALLOWED_KEYS = new Set([
  "policyVersion",
  "assuranceEvidenceId",
  "authorizationPath",
  "visibleDocumentCount",
  "parentDocumentId",
  "lineageValidated",
  "authorizationReason",
]);

const SAFE_IDENTIFIER = /^[A-Za-z0-9_-]{1,128}$/;
const POLICY_REASON = /^[A-Z][A-Z0-9_]{1,63}$/;

function invalidMetadata(): never {
  throw new Error("Invalid authorization audit metadata");
}

/**
 * Enforces the small, scalar-only metadata contract used by authorization
 * audit callers. Rejected values are never included in error messages.
 */
export function validateAuthorizationAuditMetadata(
  metadata: Prisma.InputJsonValue | undefined,
): Prisma.InputJsonValue | undefined {
  if (metadata === undefined) return undefined;

  if (
    metadata === null ||
    typeof metadata !== "object" ||
    Array.isArray(metadata)
  ) {
    return invalidMetadata();
  }

  const prototype = Object.getPrototypeOf(metadata);
  if (prototype !== Object.prototype && prototype !== null) {
    return invalidMetadata();
  }

  const fields = metadata as Record<string, unknown>;
  const keys = Object.keys(fields);

  if (
    keys.length === 0 ||
    keys.some((key) => !ALLOWED_KEYS.has(key))
  ) {
    return invalidMetadata();
  }

  for (const [key, value] of Object.entries(fields)) {
    switch (key) {
      case "policyVersion":
        if (value !== "p1-f2-v1") return invalidMetadata();
        break;

      case "assuranceEvidenceId":
        if (
          value !== null &&
          (typeof value !== "string" || !SAFE_IDENTIFIER.test(value))
        ) {
          return invalidMetadata();
        }
        break;

      case "authorizationPath":
        if (
          typeof value !== "string" ||
          !AUTHORIZATION_PATHS.has(value)
        ) {
          return invalidMetadata();
        }
        break;

      case "visibleDocumentCount":
        if (
          typeof value !== "number" ||
          !Number.isSafeInteger(value) ||
          value < 0 ||
          value > 1_000_000
        ) {
          return invalidMetadata();
        }
        break;

      case "parentDocumentId":
        if (
          typeof value !== "string" ||
          !SAFE_IDENTIFIER.test(value)
        ) {
          return invalidMetadata();
        }
        break;

      case "lineageValidated":
        if (typeof value !== "boolean") return invalidMetadata();
        break;

      case "authorizationReason":
        if (
          typeof value !== "string" ||
          value.length > 64 ||
          !POLICY_REASON.test(value)
        ) {
          return invalidMetadata();
        }
        break;

      default:
        return invalidMetadata();
    }
  }

  return metadata;
}