let windowStarted = 0;
let requests = 0;
const dongNaiName = /[đd][ồo]ng\s+nai\b/iu;

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return new Response(null, { status: 403 });
  const key = process.env.GEOAPIFY_API_KEY?.trim();
  if (!key) return new Response(null, { status: 503 });

  const body = await request.json().catch(() => null);
  const text = typeof body?.query === "string" ? body.query.trim() : "";
  const isSearch = text.length >= 3 && text.length <= 180;
  const isReverse = Number.isFinite(body?.lat) && Math.abs(body.lat) <= 90
    && Number.isFinite(body?.lng) && Math.abs(body.lng) <= 180;
  if (!isSearch && !isReverse) return new Response(null, { status: 400 });

  const now = Date.now();
  if (now - windowStarted >= 60_000) {
    windowStarted = now;
    requests = 0;
  }
  if (requests >= 60) return new Response(null, { status: 429 });
  requests++;

  const url = new URL(`https://api.geoapify.com/v1/geocode/${isSearch ? "search" : "reverse"}`);
  url.search = new URLSearchParams({ apiKey: key, format: "json", lang: "vi", limit: isSearch ? "5" : "1" }).toString();
  if (isSearch) {
    url.searchParams.set("text", dongNaiName.test(text) ? text : `${text}, Đồng Nai`);
    url.searchParams.set("filter", "countrycode:vn");
    url.searchParams.set("bias", "proximity:106.8431,10.9578");
  } else {
    url.searchParams.set("lat", String(body.lat));
    url.searchParams.set("lon", String(body.lng));
    url.searchParams.set("type", "street");
  }

  try {
    const response = await fetch(url, { signal: AbortSignal.any([request.signal, AbortSignal.timeout(5000)]), cache: "no-store" });
    if (!response.ok) return new Response(null, { status: 502 });
    const data = await response.json();
    const results: { formatted?: string; state?: string; lat?: number; lon?: number; country_code?: string }[] = data.results ?? [];
    return Response.json(results.flatMap(({ formatted, state, lat, lon, country_code }) =>
      typeof formatted === "string" && Number.isFinite(lat) && Number.isFinite(lon) && country_code === "vn"
        && (!isSearch || dongNaiName.test(`${state ?? ""} ${formatted}`))
        ? [{ address: formatted, lat, lng: lon }]
        : []));
  } catch {
    return new Response(null, { status: 502 });
  }
}
