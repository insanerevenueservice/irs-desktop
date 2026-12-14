const SUPABASE_VISIT_URL =
  "https://wyygbaxkwqjuloywnxns.supabase.co/functions/v1/track-visit";

const ALLOWED_ORIGIN = "https://insanerevenueservice.github.io";

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, apikey, Authorization",
    "Vary": "Origin"
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";

    if (origin !== ALLOWED_ORIGIN) {
      return new Response("Forbidden", { status: 403 });
    }

    const headers = corsHeaders(origin);

    // Skip analytics entirely for the IP stored in the EXCLUDED_IP Worker secret.
    const visitorIp = request.headers.get("CF-Connecting-IP") || "";
    const excludedIp = typeof env.EXCLUDED_IP === "string" ? env.EXCLUDED_IP.trim() : "";
    if (excludedIp && visitorIp && visitorIp === excludedIp) {
      return new Response(null, { status: 204, headers: { ...headers, "Cache-Control": "no-store" } });
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", {
        status: 405,
        headers: { ...headers, "Allow": "POST, OPTIONS" }
      });
    }

    const country = request.cf?.country;
    const countryCode =
      typeof country === "string" && /^[A-Z]{2}$/.test(country) && country !== "XX"
        ? country
        : "";

    const upstreamHeaders = new Headers({
      "Content-Type": "application/json"
    });

    if (countryCode) {
      upstreamHeaders.set("x-visitor-country", countryCode);
    }

    try {
      const upstream = await fetch(SUPABASE_VISIT_URL, {
        method: "POST",
        headers: upstreamHeaders,
        body: await request.text()
      });

      return new Response(upstream.body, {
        status: upstream.status,
        headers: {
          ...headers,
          "Content-Type": upstream.headers.get("Content-Type") || "application/json",
          "Cache-Control": "no-store"
        }
      });
    } catch {
      return new Response("Analytics temporarily unavailable", {
        status: 502,
        headers
      });
    }
  }
};
