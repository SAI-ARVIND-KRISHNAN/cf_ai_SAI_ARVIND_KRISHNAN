// Durable Object: coordinates one chat session and stores memory
export class SessionDO {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }

  async fetch(req) {
    const url = new URL(req.url);

    if (req.method === "POST" && url.pathname === "/session") {
      // 1) Parse user message
      let payload = {};
      try {
        payload = await req.json();
      } catch (e) {
        return new Response("Bad request: invalid JSON", { status: 400 });
      }
      const message = String(payload.message || "").slice(0, 4000);
      if (!message) return new Response("Missing message", { status: 400 });

      // 2) Load memory (chat history)
      let mem = await this.state.storage.get("messages");
      if (!Array.isArray(mem)) mem = [];

      const system = {
        role: "system",
        content:
          "You are a concise, helpful assistant. Keep answers short and correct. If asked for code, return minimal working examples."
      };

      const MAX_TURNS = 12;
      const recent = mem.slice(-MAX_TURNS);
      const messages = [system, ...recent, { role: "user", content: message }];

      try {

      // 3) Call LLM (Workers AI → Llama 3.3 Instruct)
      const result = await this.env.AI.run("@cf/meta/llama-3.3-70b-instruct", {
        messages
      });

      const reply =
        (result && result.response) ||
        (result && result.output_text) ||
        "[no response]";

      // 4) Save memory/state back
      const updated = [
        ...recent,
        { role: "user", content: message },
        { role: "assistant", content: reply }
      ];
      await this.state.storage.put("messages", updated);

      return new Response(JSON.stringify({ reply }), {
        headers: {
          "content-type": "application/json",
          "Access-Control-Allow-Origin": "*"
        }
      });

     } catch (e) {
      return new Response(
    JSON.stringify({ reply: "AI error: " + err.message }),
    { headers: { "content-type": "application/json" }, status: 500 }
  );
     }
    }

    // Optional endpoints:
    // GET /memory → returns stored turns
    if (req.method === "GET" && url.pathname === "/memory") {
      const mem = (await this.state.storage.get("messages")) || [];
      return new Response(JSON.stringify(mem), {
        headers: { "content-type": "application/json" }
      });
    }

    // DELETE /memory → clears memory
    if (req.method === "DELETE" && url.pathname === "/memory") {
      await this.state.storage.delete("messages");
      return new Response("ok", { status: 200 });
    }

    return new Response("DO: Not found", { status: 404 });
  }
}
