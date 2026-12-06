const mockEndpoint = process.env.RESEND_MOCK_ENDPOINT;
if (!mockEndpoint) {
  throw new Error("RESEND_MOCK_ENDPOINT is required when the CI Resend fetch mock is loaded.");
}

const originalFetch = globalThis.fetch.bind(globalThis);
globalThis.fetch = (input, init) => {
  const target = input instanceof Request ? input.url : String(input);
  const url = new URL(target);
  if (url.origin === "https://api.resend.com" && url.pathname === "/emails") {
    return originalFetch(new URL("/emails", mockEndpoint), init);
  }
  return originalFetch(input, init);
};
