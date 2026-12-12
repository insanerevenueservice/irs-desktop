const allowedOrigins = new Set([
  "https://insanerevenueservice.github.io",
  "https://insaneservice.github.io",
]);

Deno.serve(async (request) => {
  const origin = request.headers.get("Origin") || "";
  const corsHeaders = {
    "Access-Control-Allow-Origin": allowedOrigins.has(origin) ? origin : "null",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };

  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  try {
    const body = await request.json();
    const sessionId = typeof body.session_id === "string" ? body.session_id : "";
    const action = typeof body.action === "string" ? body.action : "";

    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sessionId) ||
      !["start", "heartbeat", "end"].includes(action)
    ) {
      return new Response("Invalid visit event", { status: 400, headers: corsHeaders });
    }

    // Cloudflare supplies a country code; this function never reads or stores an IP address.
    const headerCountry = (request.headers.get("x-visitor-country") || "").trim().toUpperCase();
    const country = /^[A-Z]{2}$/.test(headerCountry) && headerCountry !== "XX"
      ? headerCountry
      : null;

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) {
      return new Response("Server configuration missing", { status: 500, headers: corsHeaders });
    }

    const result = await fetch(`${supabaseUrl}/rest/v1/rpc/record_site_visit`, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        p_session_id: sessionId,
        p_action: action,
        p_country: country,
      }),
    });

    if (!result.ok) {
      return new Response("Could not record visit", { status: 502, headers: corsHeaders });
    }
    return new Response(null, { status: 204, headers: corsHeaders });
  } catch {
    return new Response("Invalid request", { status: 400, headers: corsHeaders });
  }
});
