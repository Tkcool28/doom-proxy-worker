export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Simple health check
    if (url.pathname === "/health") {
      return json({ ok: true, service: "doom-proxy", ts: new Date().toISOString() });
    }

    if (url.pathname !== "/gkg") {
      return json({ error: "Not found", routes: ["/health", "/gkg"] }, 404);
    }

    const q = url.searchParams.get("query");
    const mode = url.searchParams.get("mode") || "ArtList";
    const format = url.searchParams.get("format") || "json";
    const maxrecords = url.searchParams.get("maxrecords") || "20";

    if (!q || !q.trim()) {
      return json({ error: "Missing ?query=" }, 400);
    }

    // GDELT DOC API endpoint (JSON)
    const gdelt = new URL("https://api.gdeltproject.org/api/v2/doc/doc");
    gdelt.searchParams.set("query", q);
    gdelt.searchParams.set("mode", mode);
    gdelt.searchParams.set("format", format);
    gdelt.searchParams.set("maxrecords", maxrecords);

    // Proxy request
    const resp = await fetch(gdelt.toString(), {
      headers: { "User-Agent": "doom-proxy/1.0 (+workers)" },
    });

    const text = await resp.text();

    // Return with CORS so your GitHub Pages site can read it
    return new Response(text, {
      status: resp.status,
      headers: {
        "content-type": resp.headers.get("content-type") || "application/json; charset=utf-8",
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET,OPTIONS",
        "access-control-allow-headers": "*",
        "cache-control": "no-store",
      },
    });
  },
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      "cache-control": "no-store",
    },
  });
}
