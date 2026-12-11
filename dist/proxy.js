import { estimateCost } from "./cost.js";
import { logUsage } from "./log.js";
export async function proxyChatCompletion(body, cfg) {
    const start = Date.now();
    const b = body;
    const model = b.model ?? "gpt-4o-mini";
    let url = "";
    let headers = { "content-type": "application/json" };
    let upstreamBody = body;
    if (cfg.provider === "openai") {
        url = `${cfg.upstream.replace(/\/$/, "")}/v1/chat/completions`;
        if (cfg.apiKey)
            headers.authorization = `Bearer ${cfg.apiKey}`;
    }
    else if (cfg.provider === "anthropic") {
        url = `${cfg.upstream.replace(/\/$/, "")}/v1/messages`;
        if (cfg.apiKey)
            headers["x-api-key"] = cfg.apiKey;
        headers["anthropic-version"] = "2023-06-01";
        // convert openai-style body to anthropic
        upstreamBody = {
            model,
            max_tokens: body.max_tokens ?? 1024,
            messages: (b.messages ?? []).filter((m) => m.role !== "system").map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content ?? "" })),
            system: (b.messages ?? []).find((m) => m.role === "system")?.content,
        };
    }
    else {
        url = `${cfg.upstream.replace(/\/$/, "")}/api/chat`;
        upstreamBody = { model, messages: b.messages, stream: false };
    }
    const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(upstreamBody) });
    const data = await res.json();
    const latencyMs = Date.now() - start;
    let promptTokens = 0;
    let completionTokens = 0;
    let totalTokens = 0;
    // OpenAI usage
    const usage = data.usage;
    if (usage) {
        promptTokens = usage.prompt_tokens ?? 0;
        completionTokens = usage.completion_tokens ?? 0;
        totalTokens = usage.total_tokens ?? promptTokens + completionTokens;
    }
    else if (cfg.provider === "ollama") {
        promptTokens = data.prompt_eval_count ?? 0;
        completionTokens = data.eval_count ?? 0;
        totalTokens = promptTokens + completionTokens;
    }
    const cost = estimateCost(model, promptTokens, completionTokens);
    const rec = { ts: Date.now(), model, provider: cfg.provider, promptTokens, completionTokens, totalTokens, cost, latencyMs, status: res.status };
    logUsage(rec);
    return { status: res.status, data, usage: { promptTokens, completionTokens, totalTokens }, model, latencyMs };
}
