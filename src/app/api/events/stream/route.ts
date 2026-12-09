import { subscribeDemoUpdates } from "@/lib/data/demo-store";
import { isSupabaseConfigured } from "@/lib/supabase/admin";

export async function GET() {
  if (isSupabaseConfigured()) {
    return new Response(
      JSON.stringify({ mode: "supabase", message: "Use Supabase Realtime" }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  const encoder = new TextEncoder();
  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          // Stream closed
        }
      };

      send("ready", { mode: "demo", ts: Date.now() });

      const unsub = subscribeDemoUpdates((payload) => {
        send("update", payload);
      });

      const heartbeat = setInterval(() => {
        send("ping", { ts: Date.now() });
      }, 20000);

      cleanup = () => {
        clearInterval(heartbeat);
        unsub();
      };
    },
    cancel() {
      cleanup?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
