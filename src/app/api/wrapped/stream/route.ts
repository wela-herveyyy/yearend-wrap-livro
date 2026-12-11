import { cookies } from "next/headers";
import {
  FrappeError,
  frappeGetLoggedUser,
  SESSION_COOKIE_NAME,
} from "@/lib/frappe";
import { fetchAndBuildWrapped } from "@/lib/wrapped-aggregator";
import { getCachedWrapped, setCachedWrapped } from "@/lib/wrapped-cache";
import type { WrappedProgressEvent } from "@/lib/wrapped-types";

export async function GET(req: Request) {
  const cookieStore = await cookies();
  const sid =
    cookieStore.get(SESSION_COOKIE_NAME)?.value ||
    cookieStore.get("sid")?.value;

  const url = new URL(req.url);
  const rawYear = Number(url.searchParams.get("year") || new Date().getFullYear());
  const year =
    Number.isInteger(rawYear) && rawYear >= 2020 && rawYear <= 2030
      ? rawYear
      : new Date().getFullYear();
  const forceRefresh = url.searchParams.get("refresh") === "1";

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        );
      };

      if (!sid) {
        send("fail", { error: "Authentication required." });
        controller.close();
        return;
      }

      try {
        send("progress", {
          step: "session",
          label: "Frappe session",
          status: "loading",
          detail: "Verifying erp.livro.systems token...",
        } satisfies WrappedProgressEvent);

        const userEmail = await frappeGetLoggedUser(sid);

        send("progress", {
          step: "session",
          label: "Frappe session",
          status: "done",
          detail: userEmail,
        } satisfies WrappedProgressEvent);

        if (!forceRefresh) {
          const cached = getCachedWrapped(userEmail, year);
          if (cached) {
            send("progress", {
              step: "compile",
              label: "Archetype & story",
              status: "done",
              detail: "Loaded from cache",
            } satisfies WrappedProgressEvent);
            send("complete", cached);
            return;
          }
        }

        const report = await fetchAndBuildWrapped(sid, userEmail, year, (ev) => {
          send("progress", ev);
        });

        setCachedWrapped(userEmail, year, report);
        send("complete", report);
      } catch (err) {
        const message =
          err instanceof FrappeError
            ? err.message
            : "Failed to build Livro Wrapped from erp.livro.systems.";
        send("fail", { error: message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
