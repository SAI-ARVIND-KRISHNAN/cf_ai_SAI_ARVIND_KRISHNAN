import { SessionDO } from "./session-do.js";

// Main Worker: serves UI and forwards chat to the Durable Object
export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    // Chat endpoint → forwards to Durable Object for coordination + memory + LLM
    if (url.pathname === "/api/chat" && req.method === "POST") {
      const id = env.SESSION_DO.idFromName("global-session"); // or use per-user id if you prefer
      const stub = env.SESSION_DO.get(id);
      return stub.fetch("http://do/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: await req.text()
      });
    }

    // Optional: expose memory ops
    if (url.pathname === "/api/memory" && req.method === "GET") {
      const id = env.SESSION_DO.idFromName("global-session");
      const stub = env.SESSION_DO.get(id);
      return stub.fetch("http://do/memory", { method: "GET" });
    }
    if (url.pathname === "/api/memory" && req.method === "DELETE") {
      const id = env.SESSION_DO.idFromName("global-session");
      const stub = env.SESSION_DO.get(id);
      return stub.fetch("http://do/memory", { method: "DELETE" });
    }

    // Serve a minimal chat UI (chat input + optional voice)
    if (url.pathname === "/") {
      return new Response(
        `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Cloudflare AI Chat (Llama 3.3 + Durable Objects)</title>
  <style>
    body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; margin: 0; background: #0b0c0f; color: #e6e6e6; }
    .wrap { max-width: 860px; margin: 0 auto; padding: 24px; }
    h1 { font-size: 18px; margin: 0 0 12px; }
    .chat { background:#12141a; border:1px solid #23252b; border-radius:14px; min-height: 50vh; padding:16px; display:flex; flex-direction:column; gap:10px; }
    .msg { padding: 10px 12px; border-radius: 10px; white-space: pre-wrap; line-height: 1.45; }
    .user { background:#1e2535; }
    .bot { background:#171e2a; border: 1px solid #2a3344; }
    form { display:flex; gap:8px; margin-top: 12px; }
    textarea { flex:1; min-height: 54px; resize: vertical; padding: 10px; border-radius: 12px; border:1px solid #2a2f39; background:#0f1117; color:#e6e6e6; }
    button { padding: 0 16px; height: 54px; border-radius: 12px; border:1px solid #2a3344; background:#1c2432; color:#e6e6e6; }
    .row { display:flex; gap:8px; align-items:center; margin-bottom:8px; }
    .pill{padding:4px 8px; border:1px solid #2a3344; border-radius:999px; font-size:12px;}
    .small{font-size:12px; color:#a1a1aa;}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="row">
      <h1>Cloudflare AI Chat</h1>
      <span class="pill">Llama 3.3 • Durable Objects • Memory</span>
    </div>

    <div id="chat" class="chat"></div>

    <form id="f">
      <textarea id="t" placeholder="Type a message…"></textarea>
      <button id="send" type="submit">Send</button>
      <button id="mic" type="button" title="Voice input (browser speech)">🎤</button>
    </form>

    <p class="small">This demo stores conversation context in a Durable Object. Voice input uses your browser's SpeechRecognition if available.</p>
  </div>

  <script>
    const chat = document.getElementById('chat');
    const form = document.getElementById('f');
    const box  = document.getElementById('t');
    const mic  = document.getElementById('mic');

    function add(role, text) {
      const div = document.createElement('div');
      div.className = 'msg ' + (role === 'user' ? 'user' : 'bot');
      div.textContent = text;
      chat.appendChild(div);
      chat.scrollTop = chat.scrollHeight;
    }

    async function sendMessage(text) {
        add('user', text);
        box.value = '';
        try {
            const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ message: text })
            });

            if (!res.ok) {
            const errText = await res.text();
            add('assistant', "Error: " + errText);
            return;
            }

            const data = await res.json();
            add('assistant', data.reply || '[no response]');
        } catch (e) {
            add('assistant', 'Network error: ' + (e.message || e));
        }
    }


    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const msg = box.value.trim();
      if (!msg) return;
      sendMessage(msg);
    });

    // Optional: simple voice input (browser SpeechRecognition)
    (function setupVoice(){
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        mic.disabled = true;
        mic.title = 'SpeechRecognition not supported in this browser';
        return;
      }
      const rec = new SR();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      mic.addEventListener('click', () => {
        rec.start();
        mic.textContent = '🎙️';
      });

      rec.onresult = (e) => {
        mic.textContent = '🎤';
        const transcript = e.results[0][0].transcript || '';
        if (transcript.trim()) {
          sendMessage(transcript.trim());
        }
      };
      rec.onerror = () => { mic.textContent = '🎤'; };
      rec.onend = () => { mic.textContent = '🎤'; };
    })();

    // Greet
    add('assistant', 'Hi! I remember context for this session. Ask me anything.');
  </script>
</body>
</html>`,
        { headers: { "content-type": "text/html; charset=utf-8" } }
      );
    }

    return new Response("Not found", { status: 404 });
  }
};

// Export Durable Object class so Wrangler can bind it
export { SessionDO };
