import { readFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";

const api = "http://localhost:3000/api/reports/classify-image";
const samples = [
  { name: "waste-roadside.jpg", category: "waste" },
  { name: "waste-bin.jpg", category: "waste" },
  { name: "flooding.jpg", category: "flooding" },
  { name: "pothole.jpg", category: "road" },
  { name: "demo-document.jpg", category: null, reason: "document" },
];

async function classify(image) {
  const startedAt = performance.now();
  const response = await fetch(api, {
    method: "POST",
    headers: { "Content-Type": "image/jpeg" },
    body: image,
    signal: AbortSignal.timeout(8_000),
  });
  const result = await response.json();
  return { status: response.status, result, elapsedMs: Math.round(performance.now() - startedAt) };
}

let ready = 0;
for (const sample of samples) {
  try {
    const image = await readFile(new URL(`../public/report-previews/${sample.name}`, import.meta.url));
    const warm = await classify(image);
    if (warm.status !== 200) throw new Error(`HTTP ${warm.status}`);
    if (warm.result.category !== sample.category || (sample.reason && warm.result.reason !== sample.reason)) {
      throw new Error("Kết quả AI chưa khớp loại sự cố dự kiến.");
    }
    const repeat = await classify(image);
    if (repeat.status !== 200 || JSON.stringify(warm.result) !== JSON.stringify(repeat.result)) {
      throw new Error("Kết quả phân tích lại chưa khớp lần đầu.");
    }
    if (repeat.elapsedMs > 1000) throw new Error("Lần lặp lại vượt quá 1 giây.");
    console.log(`${sample.name} · lần đầu ${warm.elapsedMs} ms · lần lặp lại ${repeat.elapsedMs} ms`);
    ready++;
  } catch (error) {
    console.error(`${sample.name} · ${error instanceof Error ? error.message : "Chưa kiểm tra được."}`);
  }
}

console.log(`${ready}/${samples.length} ảnh mẫu trả đúng và mất dưới 1 giây ở lần lặp lại.`);
if (ready !== samples.length) process.exitCode = 1;
