import { INCIDENT_CATEGORIES, type IncidentCategory } from "@/types/incident";
import {
  TRAN_BIEN_POIS,
  NEIGHBORHOOD_OPTIONS,
  distanceMetersBetween,
  normalizeNeighborhood,
  type TranBienPoi,
} from "@/lib/tran-bien-pois";

export const runtime = "nodejs";

const MAX_AUDIO_BYTES = 3 * 1024 * 1024;
const CACHE_TTL_MS = 15 * 60_000;
const CACHE_LIMIT = 128;

const GEMINI_MODELS = [
  { name: "gemini-3.5-flash-lite", timeoutMs: 12000 },
  { name: "gemini-3.1-flash-lite", timeoutMs: 18000 },
] as const;

const ALLOWED_AUDIO_TYPES = new Set([
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/ogg",
  "audio/webm",
  "audio/mp4",
  "audio/mpeg",
  "audio/aac",
]);

const CATEGORY_LABELS: Record<IncidentCategory, string> = {
  waste: "Rác thải",
  streetlight: "Đèn chiếu sáng",
  flooding: "Ngập úng",
  road: "Mặt đường / Ổ gà",
  other: "Vấn đề khác",
};

export interface VoiceLocationCandidate {
  id: string;
  label: string;
  hint: string;
  address: string;
  neighborhood: string;
  lat: number;
  lng: number;
  source: "local-poi" | "geoapify" | "arcgis";
}

export interface VoiceAssistantResponse {
  transcript: string;
  category: IncidentCategory | "";
  categoryLabel: string;
  candidates: VoiceLocationCandidate[];
  detectedNeighborhood: string;
  needsClarification: boolean;
  readyForPreview: boolean;
  reasoning: string;
  followUpChoices: string[];
  aiReply: string;
  model: string;
}

const POI_BY_ID = new Map<string, TranBienPoi>(TRAN_BIEN_POIS.map((item) => [item.id, item]));
const COMPACT_POIS = TRAN_BIEN_POIS.map(({ id, label, neighborhood, hint, aliases }) => ({
  id,
  label,
  neighborhood,
  hint,
  ...(aliases ? { aliases } : {}),
}));

const SYSTEM_PROMPT = `Bạn là Trợ lý Suy luận Vị trí NaiSee dành riêng cho người dân (đặc biệt người cao tuổi) tại Phường Trấn Biên, TP. Biên Hòa, Đồng Nai.
Người cao tuổi thường KHÔNG nhớ số nhà hay tên đường chính xác, hay dùng tên phường cũ (Quyết Thắng, Hòa Bình, Thanh Bình, Quang Vinh, Trung Dũng, Thống Nhất, Hiệp Hòa, Bửu Long), tên dân gian ("Chợ Đồn" = Chợ Hiệp Hòa, "Cầu Mới" = Cầu Hóa An, "bờ kè" = Đường Nguyễn Văn Trị / Quảng trường Sông Phố, "Cù lao Phố" = Hiệp Hòa / Đặng Văn Trơn), hoặc mô tả hướng đi ("qua cầu...", "gần cổng chợ...").

Danh sách mốc thực địa đã kiểm chứng tại Phường Trấn Biên:
${JSON.stringify(COMPACT_POIS)}

Trả về ĐÚNG 1 JSON object với đủ các khóa sau:
{
  "transcript": "câu kể sạch bằng tiếng Việt, sửa lỗi nghe nhầm địa danh ('trần biên'->'Trấn Biên', 'cách mạng'->'Cách Mạng Tháng Tám', 'đặng văn trơn'->'Đặng Văn Trơn')",
  "categoryDecision": "keep | waste | streetlight | flooding | road | other | unknown (nếu người dân có kể vấn đề như 'đèn tắt', 'ngập nước', 'ổ gà', 'rác' thì chọn loại tương ứng, ngược lại 'keep')",
  "matchedLocalIds": ["tối đa 3 id từ danh sách mốc trên khi suy luận khớp hợp lý nhất; TUYỆT ĐỐI KHÔNG chọn id đã nằm trong danh sách bị từ chối; nếu nêu số nhà/số hẻm KHÁC mốc danh sách (vd 'hẻm 200') thì để []"],
  "geocodeQuery": "chuỗi tìm kiếm sạch (kèm ', Biên Hòa, Đồng Nai') nếu nêu tên đường/số nhà/hẻm chưa có sát trong danh sách mốc hoặc khi cần tìm lựa chọn khác sau khi bị từ chối; ngược lại để ''",
  "detectedNeighborhood": "'Khu phố 1'..'Khu phố 4' nếu suy ra hoặc có nhắc, ngược lại ''",
  "needsClarification": true hoặc false (false khi có đủ dữ kiện suy ra mốc hoặc đường; true KHI câu quá mơ hồ như 'chỗ cây xoài trước ngõ' hoặc mọi gợi ý gần đúng đều đã bị từ chối),
  "reasoning": "1 câu ngắn dễ hiểu (<=160 ký tự) giải thích VÌ SAO AI suy ra vị trí này từ lời kể (vd: 'Nhắc Chợ Đồn bên Cù lao Phố -> khu vực Chợ Hiệp Hòa, đường Đặng Văn Trơn (KP 4)')",
  "followUpChoices": ["2-3 tên mốc THẬT cụ thể tại Trấn Biên giúp thu hẹp khi còn phân vân hoặc sau khi bị từ chối (vd: 'Chợ Biên Hòa', 'Bờ kè Nguyễn Văn Trị', 'Vòng xoay Biên Hùng')"],
  "aiReply": "1 câu hỏi xưng hô ấm áp, thuyết phục (<=220 ký tự): nếu có vị trí, hỏi thẳng kiểu 'Có phải chỗ bác muốn báo ở [Tên địa điểm] không ạ?'; nếu mơ hồ, hỏi thu hẹp dựa theo các mốc gần đó."
}`;

let quotaWindowStartedAt = 0;
let requestsInWindow = 0;
const textCache = new Map<string, { data: VoiceAssistantResponse; expiresAt: number }>();

function normalizeAudioMime(rawType: string): string | null {
  const base = rawType.split(";")[0].trim().toLowerCase();
  if (base === "audio/x-m4a" || base === "audio/m4a") return "audio/mp4";
  if (base === "audio/mp3") return "audio/mpeg";
  if (base === "audio/x-wav" || base === "audio/wave") return "audio/wav";
  return ALLOWED_AUDIO_TYPES.has(base) ? base : null;
}

function normalizeVietnamese(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function localKeywordSearch(queryText: string): VoiceLocationCandidate[] {
  const tokens = normalizeVietnamese(queryText)
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2);
  if (tokens.length === 0) return [];
  return TRAN_BIEN_POIS
    .map((poi) => {
      const haystack = normalizeVietnamese(`${poi.label} ${poi.hint} ${poi.aliases ?? ""} ${poi.neighborhood}`);
      const hits = tokens.filter((token) => haystack.includes(token)).length;
      return { poi, hits };
    })
    .filter((item) => item.hits >= 2)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 3)
    .map(({ poi }) => ({ ...poi, source: "local-poi" as const }));
}

async function queryGeoapify(
  geocodeQuery: string,
  signal: AbortSignal,
  wardHint = "",
): Promise<VoiceLocationCandidate[]> {
  const key = process.env.GEOAPIFY_API_KEY?.trim();
  if (!key) return [];
  const allowWiderDongNai = Boolean(wardHint && !/trấn\s*biên/iu.test(wardHint));
  const fullText = /đồng nai/iu.test(geocodeQuery)
    ? geocodeQuery
    : wardHint && !normalizeVietnamese(geocodeQuery).includes(normalizeVietnamese(wardHint))
      ? `${geocodeQuery}, ${wardHint}, Đồng Nai`
      : `${geocodeQuery}, Đồng Nai`;
  const url = new URL("https://api.geoapify.com/v1/geocode/search");
  url.search = new URLSearchParams({
    apiKey: key,
    format: "json",
    lang: "vi",
    limit: "3",
    text: fullText,
    filter: "countrycode:vn",
    bias: "proximity:106.827,10.952",
  }).toString();

  try {
    const response = await fetch(url, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(4500)]),
      cache: "no-store",
    });
    if (!response.ok) return [];
    const data = await response.json();
    const results: Array<{
      formatted?: string;
      state?: string;
      lat?: number;
      lon?: number;
      country_code?: string;
    }> = Array.isArray(data?.results) ? data.results : [];

    const minLat = allowWiderDongNai ? 10.55 : 10.88;
    const maxLat = allowWiderDongNai ? 11.95 : 11.02;
    const minLon = allowWiderDongNai ? 106.55 : 106.75;
    const maxLon = allowWiderDongNai ? 107.65 : 106.92;

    return results
      .filter(
        (r) =>
          typeof r.formatted === "string" &&
          r.country_code === "vn" &&
          Number.isFinite(r.lat) &&
          Number.isFinite(r.lon) &&
          r.lat! >= minLat &&
          r.lat! <= maxLat &&
          r.lon! >= minLon &&
          r.lon! <= maxLon,
      )
      .map((r, idx) => {
        const clean = r.formatted!.replace(/(?:\s+\d{5,6})?,\s*(?:Việt Nam|Vietnam)$/iu, "").trim();
        return {
          id: `geoapify-${idx}-${Math.round(r.lat! * 1e5)}`,
          label: clean,
          hint: "Địa chỉ trên bản đồ Đồng Nai",
          address: clean,
          neighborhood: normalizeNeighborhood(clean) || wardHint,
          lat: Number(r.lat!.toFixed(6)),
          lng: Number(r.lon!.toFixed(6)),
          source: "geoapify" as const,
        };
      });
  } catch {
    return [];
  }
}

async function queryArcGis(geocodeQuery: string, signal: AbortSignal): Promise<VoiceLocationCandidate[]> {
  const url = new URL("https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates");
  url.search = new URLSearchParams({
    SingleLine: geocodeQuery,
    location: "106.827,10.952",
    searchExtent: "106.77,10.90,106.89,11.00",
    maxLocations: "3",
    outFields: "PlaceName,Place_addr,Type",
    f: "json",
  }).toString();

  try {
    const response = await fetch(url, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(5500)]),
      cache: "no-store",
    });
    if (!response.ok) return [];
    const data = await response.json();
    const raw: Array<{
      address?: string;
      score?: number;
      location?: { x?: number; y?: number };
      attributes?: { Type?: string };
    }> = Array.isArray(data?.candidates) ? data.candidates : [];

    return raw
      .filter((c) => {
        const lat = c.location?.y;
        const lng = c.location?.x;
        const cleanAddr = typeof c.address === "string" ? c.address.trim() : "";
        const isGenericCityFallback =
          /^biên hòa,\s*đồng nai$/iu.test(cleanAddr) ||
          (Number.isFinite(lat) &&
            Number.isFinite(lng) &&
            Math.abs(lat! - 10.95019) < 0.00025 &&
            Math.abs(lng! - 106.82174) < 0.00025);
        return (
          Boolean(cleanAddr) &&
          !isGenericCityFallback &&
          typeof c.score === "number" &&
          c.score >= 78 &&
          Number.isFinite(lat) &&
          Number.isFinite(lng) &&
          lat! >= 10.90 &&
          lat! <= 11.00 &&
          lng! >= 106.77 &&
          lng! <= 106.89
        );
      })
      .map((c, idx) => {
        const clean = c.address!.replace(/,\s*(?:\d{5,6},?\s*)?(?:VNM|Vietnam|Việt Nam)$/iu, "").trim();
        return {
          id: `arcgis-${idx}-${Math.round(c.location!.y! * 1e5)}`,
          label: clean,
          hint: "Gợi ý trên bản đồ Phường Trấn Biên",
          address: clean,
          neighborhood: normalizeNeighborhood(clean),
          lat: Number(c.location!.y!.toFixed(6)),
          lng: Number(c.location!.x!.toFixed(6)),
          source: "arcgis" as const,
        };
      });
  } catch {
    return [];
  }
}

function appendUniqueCandidate(list: VoiceLocationCandidate[], candidate: VoiceLocationCandidate) {
  if (list.length >= 3) return;
  const duplicate = list.some(
    (existing) => distanceMetersBetween(existing.lat, existing.lng, candidate.lat, candidate.lng) < 40,
  );
  if (!duplicate) list.push(candidate);
}

type NluOutput = {
  transcript?: string;
  categoryDecision?: string;
  matchedLocalIds?: string[];
  geocodeQuery?: string;
  detectedNeighborhood?: string;
  needsClarification?: boolean;
  reasoning?: string;
  followUpChoices?: string[];
  aiReply?: string;
};

async function runDeepSeekPipeline(
  apiKey: string,
  input: {
    audioBytes?: ArrayBuffer;
    audioMime?: string;
    queryText: string;
    contextInfo: string;
  },
  signal: AbortSignal,
): Promise<{ ok: true; nlu: NluOutput; model: string } | { ok: false; status: number }> {
  let effectiveText = input.queryText;

  if (input.audioBytes) {
    const mime = input.audioMime || "audio/wav";
    // DeepSeek ASR supports WAV and Ogg Opus directly.
    if (mime !== "audio/wav" && mime !== "audio/ogg") {
      return { ok: false, status: 415 };
    }
    const form = new FormData();
    const ext = mime === "audio/ogg" ? "ogg" : "wav";
    form.append("file", new Blob([input.audioBytes], { type: mime }), `voice.${ext}`);
    try {
      const asrRes = await fetch("https://api.deepseek.com/v1/tools/asr", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}` },
        body: form,
        signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
      });
      if (!asrRes.ok) {
        return { ok: false, status: asrRes.status };
      }
      const asrData = await asrRes.json();
      effectiveText = typeof asrData?.text === "string" ? asrData.text.trim() : "";
      if (!effectiveText) {
        return {
          ok: true,
          nlu: {
            transcript: "",
            categoryDecision: "keep",
            matchedLocalIds: [],
            geocodeQuery: "",
            detectedNeighborhood: "",
            needsClarification: true,
            aiReply: "Con chưa nghe rõ lời nói. Bác thử nói lại gần mic hoặc gõ tên đường giúp con nhé.",
          },
          model: "deepseek-asr+flash",
        };
      }
    } catch {
      return { ok: false, status: 502 };
    }
  }

  try {
    const chatRes = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
      body: JSON.stringify({
        model: "deepseek-flash",
        response_format: { type: "json_object" },
        temperature: 0.1,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `${input.contextInfo}\nLời người dân: "${effectiveText}"` },
        ],
      }),
    });
    if (!chatRes.ok) {
      return { ok: false, status: chatRes.status };
    }
    const data = await chatRes.json();
    const rawContent = data?.choices?.[0]?.message?.content;
    if (typeof rawContent !== "string" || !rawContent) {
      return { ok: false, status: 502 };
    }
    const parsed = JSON.parse(rawContent) as NluOutput;
    if (!parsed.transcript) parsed.transcript = effectiveText;
    return {
      ok: true,
      nlu: parsed,
      model: input.audioBytes ? "deepseek-asr+flash" : "deepseek-flash",
    };
  } catch {
    return { ok: false, status: 502 };
  }
}

async function runGeminiFallback(
  apiKey: string,
  input: {
    audioBytes?: ArrayBuffer;
    audioMime?: string;
    queryText: string;
    contextInfo: string;
  },
  signal: AbortSignal,
): Promise<{ ok: true; nlu: NluOutput; model: string } | { ok: false; status: number }> {
  const parts: Array<Record<string, unknown>> = [
    {
      text: input.audioBytes
        ? `${SYSTEM_PROMPT}\n${input.contextInfo}\nHãy nghe đoạn ghi âm của người dân và trả về JSON.`
        : `${SYSTEM_PROMPT}\n${input.contextInfo}\nLời người dân: "${input.queryText}"`,
    },
  ];
  if (input.audioBytes) {
    parts.push({
      inlineData: {
        data: Buffer.from(input.audioBytes).toString("base64"),
        mimeType: input.audioMime || "audio/wav",
      },
    });
  }

  const requestBody = JSON.stringify({
    contents: [{ parts }],
    generationConfig: {
      thinkingConfig: { thinkingLevel: "MINIMAL" },
      responseMimeType: "application/json",
      responseJsonSchema: {
        type: "object",
        properties: {
          transcript: { type: "string" },
          categoryDecision: { type: "string", enum: ["keep", ...INCIDENT_CATEGORIES, "unknown"] },
          matchedLocalIds: { type: "array", items: { type: "string" } },
          geocodeQuery: { type: "string" },
          detectedNeighborhood: { type: "string" },
          needsClarification: { type: "boolean" },
          reasoning: { type: "string" },
          followUpChoices: { type: "array", items: { type: "string" } },
          aiReply: { type: "string" },
        },
        required: [
          "transcript",
          "categoryDecision",
          "matchedLocalIds",
          "geocodeQuery",
          "detectedNeighborhood",
          "needsClarification",
          "reasoning",
          "followUpChoices",
          "aiReply",
        ],
      },
    },
  });

  let lastStatus = 502;
  for (const { name, timeoutMs } of GEMINI_MODELS) {
    const timeout = AbortSignal.timeout(timeoutMs);
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${name}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          signal: AbortSignal.any([signal, timeout]),
          body: requestBody,
        },
      );
      if (response.status === 429 || response.status === 408 || response.status >= 500) {
        lastStatus = response.status;
        void response.body?.cancel().catch(() => {});
        continue;
      }
      if (!response.ok) {
        lastStatus = response.status;
        continue;
      }
      const result = await response.json();
      const candidate = result.candidates?.[0];
      const output = candidate?.content?.parts
        ?.filter((part: { thought?: boolean }) => !part.thought)
        .map((part: { text?: string }) => part.text ?? "")
        .join("");
      if (!output || candidate.finishReason !== "STOP") {
        lastStatus = 502;
        continue;
      }
      return { ok: true, nlu: JSON.parse(output) as NluOutput, model: name };
    } catch {
      if (signal.aborted) return { ok: false, status: 499 };
      lastStatus = timeout.aborted ? 504 : 502;
    }
  }
  return { ok: false, status: lastStatus };
}

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ error: "cross_site_request" }, { status: 403 });
  }

  const deepseekKey = process.env.DEEPSEEK_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (!deepseekKey && !geminiKey) {
    return Response.json({ error: "ai_not_configured" }, { status: 503 });
  }

  const now = Date.now();
  if (now - quotaWindowStartedAt >= 60_000) {
    quotaWindowStartedAt = now;
    requestsInWindow = 0;
  }
  if (requestsInWindow >= 30) {
    const retryAfter = Math.ceil((quotaWindowStartedAt + 60_000 - now) / 1000);
    return Response.json(
      { error: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }
  requestsInWindow++;

  const contentType = request.headers.get("content-type") ?? "";
  let queryText = "";
  let currentCategoryRaw = "";
  let currentTitle = "";
  let neighborhoodHint = "";
  let wardHint = "";
  let excludedIds: string[] = [];
  let excludedLabels: string[] = [];
  let previousQuery = "";
  let audioBytes: ArrayBuffer | undefined;
  let audioMime: string | undefined;

  if (contentType.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return Response.json({ error: "invalid_form_data" }, { status: 400 });
    }
    const audioField = formData.get("audio");
    const catField = formData.get("currentCategory");
    const titleField = formData.get("currentTitle");
    const nhField = formData.get("neighborhood");
    const prevField = formData.get("previousQuery");
    const exIdsField = formData.get("excludedIds");
    const exLabelsField = formData.get("excludedLabels");
    if (typeof catField === "string") currentCategoryRaw = catField.trim();
    if (typeof titleField === "string") currentTitle = titleField.trim().slice(0, 120);
    if (typeof nhField === "string") {
      neighborhoodHint = normalizeNeighborhood(nhField);
      if (!neighborhoodHint) wardHint = nhField.trim().slice(0, 80);
    }
    if (typeof prevField === "string") previousQuery = prevField.trim().slice(0, 240);
    if (typeof exIdsField === "string") {
      try {
        const arr = JSON.parse(exIdsField);
        if (Array.isArray(arr)) excludedIds = arr.filter((v): v is string => typeof v === "string").slice(0, 10);
      } catch {}
    }
    if (typeof exLabelsField === "string") {
      try {
        const arr = JSON.parse(exLabelsField);
        if (Array.isArray(arr)) excludedLabels = arr.filter((v): v is string => typeof v === "string").slice(0, 10);
      } catch {}
    }

    if (!(audioField instanceof Blob) || audioField.size === 0) {
      return Response.json({ error: "missing_audio" }, { status: 400 });
    }
    if (audioField.size > MAX_AUDIO_BYTES) {
      return Response.json({ error: "audio_too_large" }, { status: 413 });
    }
    const normalizedMime = normalizeAudioMime(audioField.type);
    if (!normalizedMime) {
      return Response.json({ error: "unsupported_audio_type" }, { status: 415 });
    }
    audioBytes = await audioField.arrayBuffer();
    audioMime = normalizedMime;
  } else {
    const body = await request.json().catch(() => null);
    queryText = typeof body?.query === "string" ? body.query.trim() : "";
    currentCategoryRaw = typeof body?.currentCategory === "string" ? body.currentCategory.trim() : "";
    currentTitle = typeof body?.currentTitle === "string" ? body.currentTitle.trim().slice(0, 120) : "";
    neighborhoodHint = normalizeNeighborhood(body?.neighborhood);
    if (!neighborhoodHint && typeof body?.neighborhood === "string") {
      wardHint = body.neighborhood.trim().slice(0, 80);
    }
    previousQuery = typeof body?.previousQuery === "string" ? body.previousQuery.trim().slice(0, 240) : "";
    if (Array.isArray(body?.excludedIds)) {
      excludedIds = body.excludedIds.filter((v: unknown): v is string => typeof v === "string").slice(0, 10);
    }
    if (Array.isArray(body?.excludedLabels)) {
      excludedLabels = body.excludedLabels.filter((v: unknown): v is string => typeof v === "string").slice(0, 10);
    }
    if (queryText.length < 2 || queryText.length > 240) {
      return Response.json({ error: "invalid_query" }, { status: 400 });
    }
  }

  const excludedIdSet = new Set(excludedIds);
  const excludedLabelSet = new Set(excludedLabels.map((l) => l.trim().toLowerCase()));
  const isExcludedCandidate = (candidate: VoiceLocationCandidate) =>
    excludedIdSet.has(candidate.id) || excludedLabelSet.has(candidate.label.trim().toLowerCase());

  const currentCategory: IncidentCategory | "" = INCIDENT_CATEGORIES.includes(currentCategoryRaw as IncidentCategory)
    ? (currentCategoryRaw as IncidentCategory)
    : "";

  const cacheKey = !audioBytes && excludedIds.length === 0 && excludedLabels.length === 0 && !previousQuery
    ? `${currentCategory}::${neighborhoodHint || wardHint}::${queryText.toLowerCase()}`
    : "";
  if (cacheKey) {
    const cached = textCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return Response.json(cached.data);
    }
    textCache.delete(cacheKey);
  }

  const contextInfo = [
    `Gợi ý ảnh hiện tại: category="${currentCategory || "unknown"}", title="${currentTitle}".`,
    neighborhoodHint ? `Khu phố đang chọn: "${neighborhoodHint}".` : "",
    wardHint ? `Phường/xã đang chọn tại Đồng Nai: "${wardHint}".` : "",
    previousQuery ? `Mô tả trước đó của người dân: "${previousQuery}".` : "",
    excludedLabels.length > 0
      ? `Người dùng ĐÃ TỪ CHỐI các gợi ý sau (không lặp lại, hãy tìm vị trí khác gần tuyến đường/khu vực hơn hoặc hỏi lại cụ thể): ${excludedLabels.join(" | ")}.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  let nluResult: NluOutput | null = null;
  let usedModel = "";
  let lastStatus = 502;

  if (deepseekKey) {
    const ds = await runDeepSeekPipeline(
      deepseekKey,
      { audioBytes, audioMime, queryText, contextInfo },
      request.signal,
    );
    if (ds.ok) {
      nluResult = ds.nlu;
      usedModel = ds.model;
    } else {
      lastStatus = ds.status;
    }
  }

  if (!nluResult && geminiKey && !request.signal.aborted) {
    const gm = await runGeminiFallback(
      geminiKey,
      { audioBytes, audioMime, queryText, contextInfo },
      request.signal,
    );
    if (gm.ok) {
      nluResult = gm.nlu;
      usedModel = gm.model;
    } else {
      lastStatus = gm.status;
    }
  }

  if (!nluResult) {
    if (!audioBytes && queryText) {
      const localHits = localKeywordSearch(queryText);
      const geoHits = localHits.length ? [] : await queryGeoapify(queryText, request.signal, wardHint);
      const arcHits = localHits.length || geoHits.length ? [] : await queryArcGis(`${queryText}, ${wardHint || "Trấn Biên"}, Biên Hòa, Đồng Nai`, request.signal);
      const fallbackCandidates = [...localHits, ...geoHits, ...arcHits]
        .filter((item) => !isExcludedCandidate(item))
        .slice(0, 3);
      if (fallbackCandidates.length > 0) {
        return Response.json({
          transcript: queryText,
          category: currentCategory,
          categoryLabel: currentCategory ? CATEGORY_LABELS[currentCategory] : "",
          candidates: fallbackCandidates,
          detectedNeighborhood: fallbackCandidates[0].neighborhood || neighborhoodHint,
          needsClarification: false,
          readyForPreview: Boolean(currentCategory) && fallbackCandidates.length > 0,
          reasoning: `Khớp theo tên mốc / tuyến đường "${fallbackCandidates[0].label}".`,
          followUpChoices: [],
          aiReply: `Có phải chỗ bạn muốn chọn là ${fallbackCandidates[0].label} không?`,
          model: "fallback",
        } satisfies VoiceAssistantResponse);
      }
    }
    return Response.json(
      { error: lastStatus === 429 ? "rate_limited" : "provider_unavailable" },
      { status: lastStatus === 429 ? 429 : lastStatus === 504 ? 504 : 502 },
    );
  }

  const transcript = (typeof nluResult.transcript === "string" ? nluResult.transcript : queryText).trim();
  const decision = nluResult.categoryDecision ?? "keep";
  const finalCategory: IncidentCategory | "" =
    decision === "keep"
      ? currentCategory
      : INCIDENT_CATEGORIES.includes(decision as IncidentCategory)
        ? (decision as IncidentCategory)
        : currentCategory;

  const detectedNeighborhood = normalizeNeighborhood(nluResult.detectedNeighborhood) || neighborhoodHint;
  const candidates: VoiceLocationCandidate[] = [];

  for (const id of Array.isArray(nluResult.matchedLocalIds) ? nluResult.matchedLocalIds : []) {
    const poi = POI_BY_ID.get(id);
    if (poi) {
      const cand: VoiceLocationCandidate = { ...poi, source: "local-poi" };
      if (!isExcludedCandidate(cand)) appendUniqueCandidate(candidates, cand);
    }
  }

  // Always ground geocodeQuery if no specific local landmark matched (fixes Case #3)
  const geocodeQuery = typeof nluResult.geocodeQuery === "string" ? nluResult.geocodeQuery.trim() : "";
  if (candidates.length === 0 && geocodeQuery.length >= 3) {
    const [geoapifyHits, arcgisHits] = await Promise.all([
      queryGeoapify(geocodeQuery, request.signal, wardHint),
      queryArcGis(geocodeQuery, request.signal),
    ]);
    for (const hit of [...geoapifyHits, ...arcgisHits]) {
      if (isExcludedCandidate(hit)) continue;
      appendUniqueCandidate(candidates, {
        ...hit,
        neighborhood: hit.neighborhood || detectedNeighborhood,
      });
    }

    // OSM/ArcGIS often lack exact alley/house numbers or the new "Trấn Biên" ward name; fall back to street level.
    if (candidates.length === 0) {
      const simplifiedQuery = geocodeQuery
        .replace(/\b(?:số\s+nhà|số|hẻm|ngõ|ngách|kiệt|tổ)\s*[0-9a-z/-]+/giu, " ")
        .replace(/,?\s*(?:phường\s+)?trấn\s+biên\b/giu, " ")
        .replace(/\s*,\s*,+/g, ",")
        .replace(/\s{2,}/g, " ")
        .replace(/^[\s,]+|[\s,]+$/g, "");
      if (simplifiedQuery.length >= 5 && simplifiedQuery !== geocodeQuery) {
        const [streetGeo, streetArc] = await Promise.all([
          queryGeoapify(simplifiedQuery, request.signal, wardHint),
          queryArcGis(simplifiedQuery, request.signal),
        ]);
        for (const hit of [...streetGeo, ...streetArc]) {
          if (isExcludedCandidate(hit)) continue;
          appendUniqueCandidate(candidates, {
            ...hit,
            hint: "Tìm theo tên đường — kéo ghim vào đúng số nhà/hẻm",
            neighborhood: hit.neighborhood || detectedNeighborhood,
          });
        }
      }
      if (candidates.length === 0) {
        for (const hit of localKeywordSearch(transcript)) {
          if (isExcludedCandidate(hit)) continue;
          appendUniqueCandidate(candidates, {
            ...hit,
            hint: "Điểm tham chiếu gần tuyến đường bạn nêu",
          });
        }
      }
    }
  }

  let needsClarification = candidates.length === 0 || nluResult.needsClarification === true;
  if (candidates.length > 0 && (Boolean(nluResult.matchedLocalIds?.length) || Boolean(geocodeQuery))) {
    needsClarification = false;
  }

  if (candidates.length === 0 && detectedNeighborhood) {
    for (const poi of TRAN_BIEN_POIS.filter((item) => item.neighborhood === detectedNeighborhood)) {
      const cand: VoiceLocationCandidate = { ...poi, source: "local-poi" };
      if (!isExcludedCandidate(cand)) appendUniqueCandidate(candidates, cand);
    }
    if (candidates.length > 0) needsClarification = true;
  }

  if (candidates.length === 0 && !NEIGHBORHOOD_OPTIONS.includes(detectedNeighborhood as (typeof NEIGHBORHOOD_OPTIONS)[number])) {
    needsClarification = true;
  }

  const readyForPreview = Boolean(finalCategory) && candidates.length > 0 && !needsClarification;
  let aiReply = typeof nluResult.aiReply === "string" ? nluResult.aiReply.trim().slice(0, 260) : "";
  let reasoning = typeof nluResult.reasoning === "string" ? nluResult.reasoning.trim().slice(0, 200) : "";

  const followUpChoices = Array.isArray(nluResult.followUpChoices)
    ? nluResult.followUpChoices
        .filter((item): item is string => typeof item === "string" && item.trim().length >= 3)
        .map((item) => item.trim().slice(0, 60))
        .filter((item) => !excludedLabelSet.has(item.toLowerCase()))
        .slice(0, 3)
    : [];

  if (candidates.length === 0) {
    if (!reasoning) {
      reasoning =
        excludedLabels.length > 0
          ? "Đã loại bỏ gợi ý trước đó nhưng mô tả hiện tại chưa đủ tên đường/mốc mới để chốt điểm."
          : "Chưa có tên đường hoặc mốc công cộng rõ ràng trong mô tả.";
    }
    if (followUpChoices.length === 0) {
      followUpChoices.push(
        "Gần Chợ Biên Hòa / Bờ kè",
        "Vòng xoay Biên Hùng / 30 Tháng 4",
        "Cầu Hiệp Hòa / Chợ Đồn",
      );
    }
    aiReply = excludedLabels.length > 0
      ? "Chưa đúng chỗ vừa rồi. Chỗ của bạn có gần một trong các mốc bên dưới không, hay bạn bấm Nói để kể thêm giúp AI nhé?"
      : "Bác/bạn đang đứng gần mốc nào nhất trong các chỗ quen bên dưới, hoặc bấm Nói kể thêm tên chợ, cầu, ngã tư nhé?";
  } else {
    if (!reasoning) {
      reasoning = `Suy luận từ lời kể khớp với khu vực ${candidates[0].label}.`;
    }
    if (!needsClarification && /ngoài mốc|không tìm thấy/iu.test(aiReply)) {
      aiReply = `Có phải bạn muốn chọn "${candidates[0].label}" không?`;
    } else if (!aiReply) {
      aiReply = `Có phải bạn muốn chọn "${candidates[0].label}" không?`;
    }
  }

  const payload: VoiceAssistantResponse = {
    transcript,
    category: finalCategory,
    categoryLabel: finalCategory ? CATEGORY_LABELS[finalCategory] : "",
    candidates,
    detectedNeighborhood,
    needsClarification,
    readyForPreview,
    reasoning,
    followUpChoices,
    aiReply,
    model: usedModel,
  };

  if (cacheKey) {
    if (textCache.size >= CACHE_LIMIT) {
      const oldest = textCache.keys().next().value;
      if (oldest !== undefined) textCache.delete(oldest);
    }
    textCache.set(cacheKey, { data: payload, expiresAt: Date.now() + CACHE_TTL_MS });
  }

  return Response.json(payload);
}
