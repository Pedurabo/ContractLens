import http from "node:http";

const messages = [];
const server = http.createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://127.0.0.1:4010");
  response.setHeader("content-type", "application/json");

  if (request.method === "GET" && url.pathname === "/health") {
    response.writeHead(200).end(JSON.stringify({ ok: true }));
    return;
  }

  if (request.method === "POST" && url.pathname === "/emails") {
    if (request.headers.authorization !== "Bearer ci-resend-test-key") {
      response.writeHead(401).end(JSON.stringify({ error: "unauthorized" }));
      return;
    }
    let body = "";
    for await (const chunk of request) body += chunk;
    try {
      const message = JSON.parse(body);
      if (!message.from || !Array.isArray(message.to) || !message.to[0] || !message.text || !message.html) {
        response.writeHead(400).end(JSON.stringify({ error: "invalid message" }));
        return;
      }
      messages.push({ id: "mock-email-" + messages.length, ...message });
      response.writeHead(200).end(JSON.stringify({ id: "mock-email-" + (messages.length - 1) }));
    } catch {
      response.writeHead(400).end(JSON.stringify({ error: "invalid JSON" }));
    }
    return;
  }

  if (request.method === "GET" && url.pathname === "/messages/latest") {
    const recipient = url.searchParams.get("to");
    const message = [...messages].reverse().find((item) => item.to.includes(recipient));
    if (!message) {
      response.writeHead(404).end(JSON.stringify({ error: "message not found" }));
      return;
    }
    response.writeHead(200).end(JSON.stringify(message));
    return;
  }

  response.writeHead(404).end(JSON.stringify({ error: "not found" }));
});

server.listen(4010, "127.0.0.1");
