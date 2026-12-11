import { appendFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const LOG_DIR = process.env.LOG_DIR ?? "./data";
const LOG_FILE = join(LOG_DIR, "usage.jsonl");
function ensureDir() {
    if (!existsSync(LOG_DIR))
        mkdirSync(LOG_DIR, { recursive: true });
}
export function logUsage(rec) {
    ensureDir();
    appendFileSync(LOG_FILE, JSON.stringify(rec) + "\n");
}
export function readUsage() {
    if (!existsSync(LOG_FILE))
        return [];
    const lines = readFileSync(LOG_FILE, "utf8").trim().split("\n").filter(Boolean);
    const out = [];
    for (const l of lines) {
        try {
            out.push(JSON.parse(l));
        }
        catch { /* skip */ }
    }
    return out;
}
export function stats() {
    const recs = readUsage();
    const byModel = {};
    let totalTokens = 0;
    let totalCost = 0;
    for (const r of recs) {
        totalTokens += r.totalTokens;
        totalCost += r.cost;
        if (!byModel[r.model])
            byModel[r.model] = { requests: 0, tokens: 0, cost: 0 };
        byModel[r.model].requests++;
        byModel[r.model].tokens += r.totalTokens;
        byModel[r.model].cost += r.cost;
    }
    return { totalRequests: recs.length, totalTokens, totalCost, byModel };
}
