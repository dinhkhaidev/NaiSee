import { redirect } from "next/navigation";
import { caseListReturn } from "../../case-workflow";

export default async function ResolutionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const [{ id }, { from }] = await Promise.all([params, searchParams]);
  const query = from ? "?" + new URLSearchParams({ from: caseListReturn(from) }) : "";
  redirect("/admin/reports/" + encodeURIComponent(id) + query + "#case-actions");
}
