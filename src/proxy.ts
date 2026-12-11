import { estimateCost } from "./cost.js";
import { logUsage, type UsageRecord } from "./log.js";

export interface ProxyConfig {
  upstream: string; // e.g. https://api.openai.com
  apiKey?: string;
  provider: "openai" | "anthropic" | "ollama";
}

export async function proxyChatCompletion(body: unknown, cfg: ProxyConfig): Promise<{ status: number; data: unknown; usage: { promptTokens: number; completionTokens: number; totalTokens: number }; model: string; latencyMs: number }> {
  const start = Date.now();
  const b = body as { model?: string; messages?: unknown[]; stream?: boolean };
  const model = b.model ?? "gpt-4o-mini";

  let url = "";
  let headers: Record<string, string> = { "content-type": "application/json" };
  let upstreamBody: unknown = body;

  if (cfg.provider === "openai") {
    url = `${cfg.upstream.replace(/\/$/, "")}/v1/chat/completions`;
    if (cfg.apiKey) headers.authorization = `Bearer ${cfg.apiKey}`;
  } else if (cfg.provider === "anthropic") {
    url = `${cfg.upstream.replace(/\/$/, "")}/v1/messages`;
    if (cfg.apiKey) headers["x-api-key"] = cfg.apiKey;
    headers["anthropic-version"] = "2023-06-01";
    // convert openai-style body to anthropic
    upstreamBody = {
      model,
      max_tokens: (body as { max_tokens?: number }).max_tokens ?? 1024,
      messages: ((b.messages as any[]) ?? []).filter((m: any) => m.role !== "system").map((m: any) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content ?? "" })),
      system: ((b.messages as any[]) ?? []).find((m: any) => m.role === "system")?.content,
    };
  } else {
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
  const usage = (data as { usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number } }).usage;
  if (usage) {
    promptTokens = usage.prompt_tokens ?? 0;
    completionTokens = usage.completion_tokens ?? 0;
    totalTokens = usage.total_tokens ?? promptTokens + completionTokens;
  } else if (cfg.provider === "ollama") {
    promptTokens = (data as { prompt_eval_count?: number }).prompt_eval_count ?? 0;
    completionTokens = (data as { eval_count?: number }).eval_count ?? 0;
    totalTokens = promptTokens + completionTokens;
  }

  const cost = estimateCost(model, promptTokens, completionTokens);
  const rec: UsageRecord = { ts: Date.now(), model, provider: cfg.provider, promptTokens, completionTokens, totalTokens, cost, latencyMs, status: res.status };
  logUsage(rec);

  return { status: res.status, data, usage: { promptTokens, completionTokens, totalTokens }, model, latencyMs };
}