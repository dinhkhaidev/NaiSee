import type { Incident } from "@/types/incident";

export function isPublicIncident(item: Incident) {
  const published = Boolean(item.publicReview?.verified && item.publicReview.approvedAt);
  return published && !item.isDuplicate && (item.status === "in_progress" || item.status === "resolved");
}
