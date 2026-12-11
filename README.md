# llm-cost-tracker

Track token usage and cost across OpenAI, Anthropic, Ollama and other LLM providers.

## Features

- Drop-in proxy (OpenAI-compatible endpoint)
- Per-request token & cost logging
- SQLite storage
- Web dashboard (usage, cost, latency)
- Budget alerts

## Quick start

```bash
npm install
npm run dev
# point your client to http://localhost:3000/v1
```

## License

MIT