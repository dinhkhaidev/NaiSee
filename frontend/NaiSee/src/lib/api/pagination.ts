import type { ApiEnvelope } from "@/lib/api/types";

const MAX_PAGINATED_FETCH_PAGES = 10;

/**
 * Fetches page 1 and, when totalPages > 1, loads remaining pages in parallel.
 */
export async function collectAllPages<T>(
  fetchPage: (page: number) => Promise<ApiEnvelope<T[]>>,
): Promise<ApiEnvelope<T[]>> {
  const first = await fetchPage(1);
  if (!first.success) return first;

  const totalPages = Math.min(first.meta?.totalPages ?? 1, MAX_PAGINATED_FETCH_PAGES);
  if (totalPages <= 1) return first;

  const rest = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, i) => fetchPage(i + 2)),
  );
  const combined = [...first.data];
  for (const res of rest) {
    if (res.success) {
      combined.push(...res.data);
    }
  }
  return {
    ...first,
    data: combined,
  };
}

