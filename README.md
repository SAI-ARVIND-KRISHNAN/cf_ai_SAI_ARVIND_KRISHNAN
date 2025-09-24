# cf_ai_chatbot

An **AI-powered chat application** built on **Cloudflare Workers** using **Workers AI (Meta Llama 3.3)** and **Durable Objects** for memory.  
This project fulfills the optional Cloudflare assignment requirements:

- **LLM:** Uses `@cf/meta/llama-3.3-70b-instruct` model on Workers AI  
- **Workflow / coordination:** Managed with **Durable Objects** to coordinate per-session requests  
- **User input:** Chat UI served by the Worker (with optional browser voice input)  
- **Memory/state:** Conversation history persisted in Durable Object storage  

---

## Features
- Conversational chat with context retention (last 12 turns remembered)  
- Built on Cloudflare Workers (serverless edge)  
- Llama 3.3 model integration via Workers AI  
- Durable Object manages workflow & memory state  
- Simple web UI with text chat and optional voice input (Web Speech API)  

---

## Project Structure
```
cf_ai_chatbot/
├── wrangler.toml          # Worker + DO config
├── src/
│   ├── index.js           # Main Worker, routes requests + serves UI
│   └── session-do.js      # Durable Object (LLM call + memory)
├── README.md              # Project documentation
└── PROMPTS.md             # AI prompts used in development
```

---

## Requirements
- Node.js 18+  
- Wrangler CLI (`npm install -g wrangler`)  
- Cloudflare account with Workers + Workers AI enabled  
- A workers.dev subdomain (set up in Cloudflare dashboard under **Workers & Pages**)  

---

## ▶Running locally
```bash
# install dependencies (if any)
npm install

# login to Cloudflare
npx wrangler login

# start local dev server (remote mode to enable Workers AI)
npx wrangler dev --remote
```

Visit [http://localhost:8787](http://localhost:8787) to try the chat UI.  

---

## Deploying
```bash
npx wrangler deploy
```

Your Worker will be available at:  
```
https://cf-ai-chatbot.<your-subdomain>.workers.dev
```

---

## 🔑 Endpoints
- `/` → Web chat UI  
- `/api/chat` → POST endpoint for sending messages (`{ "message": "..." }`)  
- `/api/memory` (GET) → Retrieve stored conversation memory  
- `/api/memory` (DELETE) → Clear memory  

---

## Optional Voice Input
The UI includes a 🎤 button that uses the browser’s SpeechRecognition API (if supported). Speak into your mic and your words will be sent as chat input.  

---

## How It Meets Assignment Requirements
- **LLM:** Uses Meta’s Llama 3.3 via Workers AI  
- **Workflow/coordination:** Durable Object routes session requests and orchestrates AI calls  
- **User input:** Chat UI (text + voice) via Cloudflare Pages-style Worker response  
- **Memory/state:** Durable Object storage persists session history  

---

## License
MIT — free to use for educational purposes.  
