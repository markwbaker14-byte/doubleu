import { handleRefineTask } from "./refineTask";
import { handleRecap } from "./recap";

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
    if (url.pathname === "/ws") {
      const id = env.QUIET_ROOM.idFromName("the-quiet-room");
      const stub = env.QUIET_ROOM.get(id);
      return stub.fetch(req);
    }
    if (url.pathname === "/api/refine-task" && req.method === "POST") {
      return handleRefineTask(req, env);
    }
    if (url.pathname === "/api/recap" && req.method === "POST") {
      return handleRecap(req, env);
    }
    return new Response("Not found", { status: 404 });
  },
};

export { QuietRoom } from "./quietRoom";
