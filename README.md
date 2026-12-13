# llm-cost-tracker

Track token usage and cost across OpenAI, Anthropic, Ollama and other LLM providers.

## Features

- Drop-in proxy (OpenAI-compatible endpoint)
- Per-request token & cost logging
- JSONL storage
- Web dashboard (usage, cost, latency)
- Budget alerts (planned)

## Quick start

```bash
npm install
PROVIDER=openai API_KEY=sk-... npm run dev
# point your client to http://localhost:3000/v1/chat/completions
# dashboard: http://localhost:3000
```

## Environment

- `PORT` (default 3000)
- `UPSTREAM` (default https://api.openai.com)
- `API_KEY`
- `PROVIDER` (openai | anthropic | ollama)
- `LOG_DIR` (default ./data)

## License

MIT