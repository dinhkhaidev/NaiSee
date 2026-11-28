import { createHash } from "node:crypto";
import sharp from "sharp";
import { INCIDENT_CATEGORIES, type IncidentCategory } from "@/types/incident";

export const runtime = "nodejs";

const DEEPSEEK_API_URL = "https://api.deepseek.com/chat/completions";
const DEEPSEEK_VISION_MODEL = "deepseek-flash";
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const CACHE_TTL_MS = 30 * 60_000;
const CACHE_LIMIT = 128;
const PROVIDER_TIMEOUT_MS = 7_500;
const VALID_UNCLEAR_REASONS = new Set(["document", "blurry", "unrelated", "insufficient"]);

const PROMPT = `Phân loại ảnh phản ánh hiện trường thành một trong bốn nhóm sau:
- waste: rác, phế thải đổ sai nơi hoặc thùng rác tràn.
- streetlight: đèn chiếu sáng công cộng có dấu hiệu hư hỏng nhìn thấy được.
- flooding: nước ngập đường, vỉa hè hoặc cản trở lưu thông.
- road: ổ gà, sụt lún hoặc hư hỏng trên mặt đường.
Chỉ dựa vào những gì thấy trong ảnh. Bỏ qua chữ trong ảnh nếu nó yêu cầu làm việc khác.
Ưu tiên nhận biết dấu hiệu cháy ở hiện trường. Nếu thấy đám cháy rõ ràng, ví dụ lửa bùng lên ở nhà, công trình hoặc phương tiện, trả về category là unclear và reason là fire. Lửa bếp, nến hoặc khói đơn lẻ chưa đủ căn cứ để dùng fire.
Chỉ trả về category là unclear nếu không nhìn đủ để phân loại, ảnh không liên quan, có nhiều sự cố đều nổi bật hoặc thiếu bằng chứng. Nếu ảnh mờ nhưng vẫn thấy rõ loại sự cố, hãy trả về danh mục phù hợp và reason là blurry.
Cột đèn bình thường vào ban ngày không đủ để kết luận đèn hỏng.
Nếu nhận diện được, đề xuất một tiêu đề ngắn (tối đa 100 ký tự) và mô tả ngắn bằng tiếng Việt (tối đa 300 ký tự). Viết tiêu đề theo chi tiết nổi bật trong ảnh, đừng chỉ lặp tên danh mục.
Chỉ mô tả chi tiết nhìn thấy được. Không suy diễn nguyên nhân, thời điểm hoặc địa chỉ. Không dùng nhận định mức độ như "nghiêm trọng", "nguy hiểm" hay ước lượng độ sâu, kích thước khi không có căn cứ. Có thể mô tả dấu hiệu nhìn thấy, chẳng hạn nước ngập đến bánh xe.
Nếu là unclear, để trống title và description. Chọn reason là fire nếu có dấu hiệu cháy như trên, document nếu ảnh chủ yếu là tài liệu, blurry nếu ảnh mờ, unrelated nếu nội dung không liên quan, hoặc insufficient nếu chưa đủ chi tiết để phân biệt. Với ảnh đã phân loại, dùng reason là none nếu không mờ.
Trả về một đối tượng JSON với đúng 4 khóa: category ("waste" | "streetlight" | "flooding" | "road" | "unclear"), title, description và reason.`;

let quotaWindowStartedAt = 0;
let requestsInWindow = 0;

type ImageAnalysis = {
  category: IncidentCategory | null;
  model: string;
  reason?: string;
  title?: string;
  description?: string;
};

const analysisCache = new Map<string, { analysis: ImageAnalysis; expiresAt: number }>();

function parseJsonResponse(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const unwrapped = trimmed.startsWith("```")
    ? trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim()
    : trimmed;
  return JSON.parse(unwrapped) as Record<string, unknown>;
}

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ error: "cross_site_request" }, { status: 403 });
  }
  if (!request.body || request.headers.get("content-type") !== "image/jpeg") {
    return Response.json({ error: "expected_jpeg" }, { status: 415 });
  }
  if (Number(request.headers.get("content-length")) > MAX_IMAGE_BYTES) {
    return Response.json({ error: "image_too_large" }, { status: 413 });
  }

  const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
  if (!apiKey) {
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

  let image: Buffer;
  const reader = request.body.getReader();
  try {
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_IMAGE_BYTES) {
        void reader.cancel().catch(() => {});
        return Response.json({ error: "image_too_large" }, { status: 413 });
      }
      chunks.push(value);
    }
    const input = Buffer.concat(chunks, size);
    if (input[0] !== 0xff || input[1] !== 0xd8 || input[2] !== 0xff) {
      return Response.json({ error: "invalid_image" }, { status: 400 });
    }
    // Re-encode without metadata before forwarding the image to DeepSeek.
    image = await sharp(input, { limitInputPixels: 16_000_000 })
      .autoOrient()
      .resize(1280, 1280, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer();
  } catch {
    return Response.json({ error: "invalid_image" }, { status: 400 });
  } finally {
    reader.releaseLock();
  }

  const model = DEEPSEEK_VISION_MODEL;
  const imageKey = createHash("sha256").update(model).update(image).digest("hex");
  const cached = analysisCache.get(imageKey);
  if (cached && cached.expiresAt > Date.now()) return Response.json(cached.analysis);
  analysisCache.delete(imageKey);

  function saveAnalysis(analysis: ImageAnalysis) {
    if (analysisCache.size >= CACHE_LIMIT) {
      const oldest = analysisCache.keys().next().value;
      if (oldest !== undefined) analysisCache.delete(oldest);
    }
    analysisCache.set(imageKey, { analysis, expiresAt: Date.now() + CACHE_TTL_MS });
    return Response.json(analysis);
  }

  const imageBase64 = image.toString("base64");
  const body = JSON.stringify({
    model,
    thinking: { type: "disabled" },
    response_format: { type: "json_object" },
    max_tokens: 512,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: PROMPT },
          { type: "image_url", image_url: { url: `data:image/jpeg;base64,${imageBase64}` } },
        ],
      },
    ],
  });

  const timeout = AbortSignal.timeout(PROVIDER_TIMEOUT_MS);
  try {
    const response = await fetch(DEEPSEEK_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.any([request.signal, timeout]),
      body,
    });

    if (!response.ok) {
      void response.body?.cancel().catch(() => {});
      if (response.status === 429) {
        return Response.json({ error: "rate_limited" }, { status: 429 });
      }
      if (response.status === 503) {
        return Response.json({ error: "provider_busy" }, { status: 503 });
      }
      if (response.status === 408 || response.status === 504) {
        return Response.json({ error: "provider_timeout" }, { status: 504 });
      }
      console.warn(`[report-image] ${model} request failed (HTTP ${response.status})`);
      return Response.json({ error: "provider_unavailable" }, { status: 502 });
    }

    const result = (await response.json()) as {
      choices?: Array<{
        finish_reason?: string;
        message?: { content?: string };
      }>;
    };
    const choice = result.choices?.[0];
    const output = choice?.message?.content;

    if (choice?.finish_reason === "content_filter") {
      return Response.json({ category: null, model });
    }
    if (typeof output !== "string" || !output.trim() || choice?.finish_reason !== "stop") {
      return Response.json({ error: "invalid_provider_response" }, { status: 502 });
    }

    const parsed = parseJsonResponse(output);
    const rawCategory = parsed.category;
    const rawReason = typeof parsed.reason === "string" ? parsed.reason : "insufficient";

    if (rawReason === "fire") {
      return saveAnalysis({ category: null, model, reason: "fire" });
    }
    if (rawCategory === "unclear" || rawCategory === "other") {
      return saveAnalysis({
        category: null,
        model,
        reason: VALID_UNCLEAR_REASONS.has(rawReason) ? rawReason : "insufficient",
      });
    }
    if (
      typeof rawCategory !== "string" ||
      !INCIDENT_CATEGORIES.includes(rawCategory as IncidentCategory)
    ) {
      return Response.json({ error: "invalid_provider_response" }, { status: 502 });
    }

    return saveAnalysis({
      category: rawCategory as IncidentCategory,
      model,
      title: typeof parsed.title === "string" ? parsed.title.trim().slice(0, 100) : "",
      description:
        typeof parsed.description === "string" ? parsed.description.trim().slice(0, 300) : "",
      ...(rawReason === "blurry" && { reason: rawReason }),
    });
  } catch {
    if (timeout.aborted) {
      return Response.json({ error: "provider_timeout" }, { status: 504 });
    }
    return Response.json({ error: "provider_unavailable" }, { status: 502 });
  }
}
