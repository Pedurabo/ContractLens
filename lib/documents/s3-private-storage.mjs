import { createHash, createHmac, randomUUID } from "node:crypto";

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

function hmac(key, value, encoding) {
  return createHmac("sha256", key).update(value).digest(encoding);
}

function required(env, name) {
  const value = env[name];
  if (typeof value !== "string" || !value.trim()) throw new Error(`Missing storage configuration: ${name}`);
  return value.trim();
}

function encodePath(path) {
  return path.split("/").map((part) => encodeURIComponent(decodeURIComponent(part))).join("/");
}

function objectKey(organizationId, documentId, nonce) {
  for (const value of [organizationId, documentId]) {
    if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(value)) {
      throw new Error("Invalid tenant-bound object identity.");
    }
  }
  if (typeof nonce !== "string" || !/^[0-9a-f-]{36}$/i.test(nonce)) throw new Error("Invalid object reference.");
  return `organizations/${organizationId}/documents/${documentId}/${nonce}`;
}

function makeRequest({ method, url, bytes, contentType, checksum, config, now }) {
  const date = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const day = date.slice(0, 8);
  const payloadHash = sha256(bytes);
  const headers = {
    "content-type": contentType,
    host: url.host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": date,
    ...(checksum ? { "x-amz-meta-sha256": checksum } : {}),
  };
  const signedHeaders = Object.keys(headers).sort().join(";");
  const canonicalHeaders = Object.keys(headers).sort().map((key) => `${key}:${headers[key].trim()}\n`).join("");
  const canonicalRequest = [method, encodePath(url.pathname), url.searchParams.toString(), canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const scope = `${day}/${config.region}/s3/aws4_request`;
  const toSign = `AWS4-HMAC-SHA256\n${date}\n${scope}\n${sha256(canonicalRequest)}`;
  const dateKey = hmac(`AWS4${config.secretKey}`, day);
  const regionKey = hmac(dateKey, config.region);
  const serviceKey = hmac(regionKey, "s3");
  const signingKey = hmac(serviceKey, "aws4_request");
  const signature = hmac(signingKey, toSign, "hex");
  headers.authorization = `AWS4-HMAC-SHA256 Credential=${config.accessKey}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  return headers;
}

export function createPrivateObjectStorage({ env = process.env, fetchImpl = fetch, clock = () => new Date(), uuid = randomUUID } = {}) {
  function configuration() {
    const endpoint = new URL(required(env, "OBJECT_STORAGE_ENDPOINT"));
    if (endpoint.protocol !== "https:" && env.NODE_ENV === "production") throw new Error("Object storage must use HTTPS in production.");
    if (endpoint.username || endpoint.password || endpoint.search || endpoint.hash) throw new Error("Invalid object storage endpoint.");
    return {
      endpoint,
      bucket: required(env, "OBJECT_STORAGE_BUCKET"),
      region: required(env, "OBJECT_STORAGE_REGION"),
      accessKey: required(env, "OBJECT_STORAGE_ACCESS_KEY_ID"),
      secretKey: required(env, "OBJECT_STORAGE_SECRET_ACCESS_KEY"),
    };
  }

  function address(config, key) {
    const url = new URL(config.endpoint);
    url.pathname = `${url.pathname.replace(/\/$/, "")}/${encodeURIComponent(config.bucket)}/${encodePath(key)}`;
    return url;
  }

  async function request(method, ref, bytes = new Uint8Array(), contentType = "application/octet-stream", checksum) {
    const config = configuration();
    const url = address(config, objectKey(ref.organizationId, ref.documentId, ref.id));
    const response = await fetchImpl(url, {
      method,
      headers: makeRequest({ method, url, bytes, contentType, checksum, config, now: clock() }),
      ...(method === "PUT" ? { body: bytes } : {}),
      cache: "no-store",
      redirect: "error",
    });
    if (method === "DELETE" && response.status === 404) {
      try { await response.body?.cancel(); } catch { /* best effort */ }
      return response;
    }
    if (!response.ok) {
      try { await response.body?.cancel(); } catch { /* best effort */ }
      throw new Error(`Private object storage ${method} failed with status ${response.status}.`);
    }
    return response;
  }

  return Object.freeze({
    async put({ organizationId, documentId, bytes, contentType, objectReferenceId }) {
      if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0) throw new Error("Object bytes are required.");
      if (typeof contentType !== "string" || !contentType.trim()) throw new Error("Object content type is required.");
      const ref = Object.freeze({ organizationId, documentId, id: objectReferenceId ?? uuid() });
      const checksum = sha256(bytes);
      await request("PUT", ref, bytes, contentType, checksum);
      return Object.freeze({ ...ref, checksum, size: bytes.byteLength, contentType });
    },
    async get(ref) {
      const response = await request("GET", ref);
      const bytes = new Uint8Array(await response.arrayBuffer());
      const expected = ref?.checksum;
      const actual = sha256(bytes);
      const declared = response.headers.get("x-amz-meta-sha256");
      if (typeof expected !== "string" || typeof declared !== "string" || expected !== declared || actual !== expected || (ref.size !== undefined && bytes.byteLength !== ref.size)) {
        throw new Error("Private object integrity verification failed.");
      }
      return bytes;
    },
    async delete(ref) {
      await request("DELETE", ref);
      return true;
    },
  });
}

export function validateDocumentContent(bytes, expectedMimeType) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 8) return false;
  if (expectedMimeType === "application/pdf") return Buffer.from(bytes.subarray(0, 5)).toString("ascii") === "%PDF-";
  if (expectedMimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    return bytes[0] === 0x50 && bytes[1] === 0x4b && [0x03, 0x05, 0x07].includes(bytes[2]) && [0x04, 0x06, 0x08].includes(bytes[3]);
  }
  return false;
}
