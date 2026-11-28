const ALLOWED_STYLES = new Set([
  "positron",
  "osm-bright",
  "osm-carto",
  "klokantech-basic",
]);

function parseTileCoord(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const num = Number(raw);
  return Number.isSafeInteger(num) ? num : null;
}

function getFallbackTileUrl(style: string, z: number, x: number, y: number): string {
  if (style === "positron") {
    return `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/${z}/${y}/${x}`;
  }
  return `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
}

async function fetchTileResponse(
  url: string,
  signal: AbortSignal,
  headers?: HeadersInit,
): Promise<Response | null> {
  try {
    const res = await fetch(url, {
      headers,
      signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "image/png";
    const buffer = await res.arrayBuffer();
    if (buffer.byteLength === 0) return null;

    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    return null;
  }
}

export async function GET(
  request: Request,
  context: { params: Promise<{ style: string; z: string; x: string; y: string }> },
) {
  const { style, z: rawZ, x: rawX, y: rawY } = await context.params;
  if (!ALLOWED_STYLES.has(style)) {
    return new Response(null, { status: 400 });
  }

  const z = parseTileCoord(rawZ);
  const x = parseTileCoord(rawX);
  const yMatch = /^(\d+)(@2x)?(?:\.png)?$/.exec(rawY);
  if (z === null || x === null || !yMatch || z < 0 || z > 20) {
    return new Response(null, { status: 400 });
  }

  const y = Number(yMatch[1]);
  const retinaSuffix = yMatch[2] ?? "";
  const maxCoord = 2 ** z;
  if (x < 0 || x >= maxCoord || y < 0 || y >= maxCoord) {
    return new Response(null, { status: 400 });
  }

  const apiKey = process.env.GEOAPIFY_API_KEY?.trim();
  if (apiKey) {
    const geoapifyUrl = `https://maps.geoapify.com/v1/tile/${style}/${z}/${x}/${y}${retinaSuffix}.png?apiKey=${encodeURIComponent(apiKey)}`;
    const primaryRes = await fetchTileResponse(geoapifyUrl, request.signal);
    if (primaryRes) {
      return primaryRes;
    }
  }

  const fallbackUrl = getFallbackTileUrl(style, z, x, y);
  const fallbackRes = await fetchTileResponse(fallbackUrl, request.signal, {
    "User-Agent": "NaiSee-ChamPho/1.0",
  });
  if (fallbackRes) {
    return fallbackRes;
  }

  return new Response(null, { status: 502 });
}
