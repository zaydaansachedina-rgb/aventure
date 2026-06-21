import { createServer } from "node:http";
import type { ApiResult, Venue } from "@aventure/shared";

const PORT = Number(process.env.PORT ?? 3001);

// Placeholder in-memory data until Supabase is wired up.
const venues: Venue[] = [];

function json<T>(result: ApiResult<T>) {
  return JSON.stringify(result);
}

const server = createServer((req, res) => {
  res.setHeader("Content-Type", "application/json");

  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200);
    res.end(json({ ok: true, data: { status: "up" } }));
    return;
  }

  if (req.method === "GET" && req.url === "/venues") {
    res.writeHead(200);
    res.end(json({ ok: true, data: venues }));
    return;
  }

  res.writeHead(404);
  res.end(json({ ok: false, error: "Not found" }));
});

server.listen(PORT, () => {
  console.log(`[api] listening on http://localhost:${PORT}`);
});
