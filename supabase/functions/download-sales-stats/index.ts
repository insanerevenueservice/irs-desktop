const allowedOrigins = new Set([
  "https://insanerevenueservice.github.io",
  "https://insaneservice.github.io",
]);

Deno.serve(async (request) => {
  const origin = request.headers.get("Origin") || "";
  const corsHeaders = {
    "Access-Control-Allow-Origin": allowedOrigins.has(origin) ? origin : "null",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Content-Type": "application/json",
    "Vary": "Origin",
  };

  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "GET") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: corsHeaders,
    });
  }
  if (!allowedOrigins.has(origin)) {
    return new Response(JSON.stringify({ error: "Origin not allowed" }), {
      status: 403,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) {
      return new Response(JSON.stringify({ error: "Server configuration missing" }), {
        status: 500,
        headers: corsHeaders,
      });
    }

    const result = await fetch(`${supabaseUrl}/rest/v1/rpc/get_download_sales_total`, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
      },
      body: "{}",
    });

    if (!result.ok) {
      return new Response(JSON.stringify({ error: "Could not load download earnings" }), {
        status: 502,
        headers: corsHeaders,
      });
    }

    const totalEur = Number(await result.json());
    if (!Number.isFinite(totalEur) || totalEur < 0) {
      return new Response(JSON.stringify({ error: "Invalid earnings total" }), {
        status: 502,
        headers: corsHeaders,
      });
    }

    const downloadEarnings = Math.round((totalEur + Number.EPSILON) * 100) / 100;
    const spotifyStreams = Math.ceil(totalEur / 0.0004);

    return new Response(JSON.stringify({
      download_earnings_eur: downloadEarnings,
      spotify_stream_equivalent: spotifyStreams,
    }), {
      headers: {
        ...corsHeaders,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Unable to calculate download earnings" }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
