// app/api/stream/route.ts
// ─────────────────────────────────────────────────────────────────────────────
// Proxies the SSE stream from the mock API (localhost:3001) to the Next.js app
// so components can connect to a same-origin /api/stream URL.
//
// DO NOT MODIFY — candidates should fix the frontend, not the API layer.

export const dynamic = 'force-dynamic';

export async function GET() {
  const MOCK_API = process.env.MOCK_API_URL ?? 'http://localhost:3001';

  const upstream = await fetch(`${MOCK_API}/api/stream`, {
    headers: { Accept: 'text/event-stream' },
    // @ts-expect-error — Node.js fetch supports duplex
    duplex: 'half',
  });

  return new Response(upstream.body, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
