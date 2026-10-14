import { NextRequest } from "next/server";

// Allow long-running AI workflow execution on Vercel (up to 300 seconds on Hobby / Pro)
export const maxDuration = 300;
export const dynamic = "force-dynamic";

/**
 * POST /api/research
 *
 * Proxy to the Python FastAPI backend with immediate streaming.
 * Auth is enforced by middleware.ts (returns 401 before this route runs).
 *
 * To avoid Vercel's 25-second "did not return an initial response within 25s" timeout
 * (especially when the backend on Render needs to cold-start for 60-90s),
 * this route immediately returns an SSE response stream and sends keep-alive pings
 * until the backend establishes its connection and streams data.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const company = typeof body.company === "string" ? body.company.trim() : "";

    if (!company) {
      return new Response(JSON.stringify({ error: "Company name required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const backendUrl = process.env.PYTHON_BACKEND_URL;
    if (!backendUrl) {
      return new Response(
        JSON.stringify({ error: "AI backend not configured. Set PYTHON_BACKEND_URL." }),
        { status: 503, headers: { "Content-Type": "application/json" } }
      );
    }

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        // 1. Immediately send initial SSE message so Vercel gets response headers and bytes in < 10ms
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({
              type: "log",
              message: `◈ MERIDIAN — Initiating research pipeline for ${company}...`,
            })}\n\n`
          )
        );

        // 2. Heartbeat interval to keep connection alive while waiting for Render to wake up (Render cold starts)
        let pingCount = 0;
        const pingInterval = setInterval(() => {
          pingCount++;
          try {
            if (pingCount % 3 === 0) {
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({
                    type: "log",
                    message: "◈ MERIDIAN — Waking up AI inference engine (Render cold start in progress)...",
                  })}\n\n`
                )
              );
            } else {
              // SSE comment keep-alive
              controller.enqueue(encoder.encode(": keep-alive\n\n"));
            }
          } catch {
            clearInterval(pingInterval);
          }
        }, 4000);

        try {
          const upstream = await fetch(`${backendUrl}/research`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ company }),
          });

          clearInterval(pingInterval);

          if (!upstream.ok) {
            const errText = await upstream.text().catch(() => "Unknown backend error");
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  type: "error",
                  message: `Backend error (${upstream.status}): ${errText}`,
                })}\n\n`
              )
            );
            controller.enqueue(encoder.encode("data: [DONE]\n\n"));
            controller.close();
            return;
          }

          if (!upstream.body) {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  type: "error",
                  message: "Backend returned an empty response body.",
                })}\n\n`
              )
            );
            controller.enqueue(encoder.encode("data: [DONE]\n\n"));
            controller.close();
            return;
          }

          const reader = upstream.body.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            controller.enqueue(value);
          }
          controller.close();
        } catch (err: any) {
          clearInterval(pingInterval);
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "error",
                message: err?.message || "Failed to communicate with research backend",
              })}\n\n`
            )
          );
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: "Invalid request payload" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
}
