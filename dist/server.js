import http from "node:http";
import { URL } from "node:url";
import { proxyChatCompletion } from "./proxy.js";
import { stats, readUsage } from "./log.js";
const PORT = Number(process.env.PORT ?? 3000);
const UPSTREAM = process.env.UPSTREAM ?? "https://api.openai.com";
const API_KEY = process.env.API_KEY;
const PROVIDER = (process.env.PROVIDER ?? "openai");
function send(res, status, body, headers = {}) {
    res.writeHead(status, { "content-type": "application/json", ...headers });
    res.end(JSON.stringify(body));
}
function dashboardHtml() {
    const s = stats();
    const rows = Object.entries(s.byModel).map(([m, v]) => `<tr><td>${m}</td><td>${v.requests}</td><td>${v.tokens}</td><td>$${v.cost.toFixed(4)}</td></tr>`).join("");
    return `<!DOCTYPE html><html><head><title>LLM Cost Tracker</title><style>body{font-family:sans-serif;margin:40px;background:#111;color:#eee}table{border-collapse:collapse;width:100%}th,td{padding:8px;border:1px solid #333}th{background:#222}</style></head><body><h1>LLM Cost Tracker</h1><p>Requests: ${s.totalRequests} · Tokens: ${s.totalTokens} · Cost: $${s.totalCost.toFixed(4)}</p><table><tr><th>Model</th><th>Requests</th><th>Tokens</th><th>Cost</th></tr>${rows}</table></body></html>`;
}
const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
    if (req.method === "GET" && url.pathname === "/") {
        res.writeHead(200, { "content-type": "text/html" });
        res.end(dashboardHtml());
        return;
    }
    if (req.method === "GET" && url.pathname === "/api/stats") {
        send(res, 200, stats());
        return;
    }
    if (req.method === "GET" && url.pathname === "/api/usage") {
        send(res, 200, readUsage());
        return;
    }
    if (req.method === "POST" && url.pathname === "/v1/chat/completions") {
        let raw = "";
        req.on("data", (c) => (raw += c));
        req.on("end", async () => {
            try {
                const body = JSON.parse(raw);
                const result = await proxyChatCompletion(body, { upstream: UPSTREAM, apiKey: API_KEY, provider: PROVIDER });
                send(res, result.status, result.data);
            }
            catch (e) {
                send(res, 500, { error: e instanceof Error ? e.message : String(e) });
            }
        });
        return;
    }
    send(res, 404, { error: "Not found" });
});
server.listen(PORT, () => {
    console.log(`LLM Cost Tracker listening on http://localhost:${PORT}`);
    console.log(`Provider: ${PROVIDER}, upstream: ${UPSTREAM}`);
    console.log(`Point your client to http://localhost:${PORT}/v1/chat/completions`);
});
