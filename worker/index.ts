export interface Env {
  QUIET_ROOM: DurableObjectNamespace;
  SPEND_CAP: KVNamespace;
  ANTHROPIC_API_KEY: string;
  ANTHROPIC_MODEL: string;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === "/health") return new Response("ok");
    return new Response("Not found", { status: 404 });
  },
};

// Re-export the DO class — added in Task 5.
// export { QuietRoom } from "./quietRoom";  // uncomment in Task 10
