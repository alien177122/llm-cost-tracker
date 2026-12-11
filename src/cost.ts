// Pricing per 1M tokens (input / output) USD
export const PRICING: Record<string, { input: number; output: number }> = {
  "gpt-4o": { input: 2.5, output: 10 },
  "gpt-4o-mini": { input: 0.15, output: 0.6 },
  "gpt-4-turbo": { input: 10, output: 30 },
  "claude-3-5-sonnet-20241022": { input: 3, output: 15 },
  "claude-3-haiku-20240307": { input: 0.25, output: 1.25 },
  "llama3.1": { input: 0, output: 0 },
};

export function estimateCost(model: string, promptTokens: number, completionTokens: number): number {
  const p = PRICING[model] ?? { input: 0, output: 0 };
  return (promptTokens / 1e6) * p.input + (completionTokens / 1e6) * p.output;
}