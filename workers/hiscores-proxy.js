const ALLOWED_ORIGINS = new Set([
  "https://lemmyh.github.io",
  "http://localhost:5173"
]);

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(origin) ? origin : "https://lemmyh.github.io",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

export default {
  async fetch(request) {
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== "GET") {
      return Response.json({ error: "Method not allowed" }, { status: 405, headers });
    }

    const url = new URL(request.url);
    if (url.pathname !== "/hiscores") {
      return Response.json({ error: "Not found" }, { status: 404, headers });
    }

    const player = (url.searchParams.get("player") || "").trim();
    if (!player || player.length > 12 || !/^[a-zA-Z0-9 _-]+$/.test(player)) {
      return Response.json({ error: "Enter a valid OSRS display name" }, { status: 400, headers });
    }

    const upstream = new URL("https://secure.runescape.com/m=hiscore_oldschool/index_lite.json");
    upstream.searchParams.set("player", player);

    try {
      const response = await fetch(upstream.toString(), {
        headers: { "Accept": "application/json", "User-Agent": "Gielinor-Farming-Tracker/1.0" },
        cf: { cacheTtl: 60, cacheEverything: true }
      });
      if (response.status === 404) {
        return Response.json({ error: "Player not found on the normal Hiscores" }, { status: 404, headers });
      }
      if (!response.ok) {
        return Response.json({ error: "Jagex Hiscores temporarily unavailable" }, { status: 502, headers });
      }
      const data = await response.json();
      return Response.json(data, {
        status: 200,
        headers: { ...headers, "Cache-Control": "public, max-age=60" }
      });
    } catch {
      return Response.json({ error: "Could not reach Jagex Hiscores" }, { status: 502, headers });
    }
  }
};
