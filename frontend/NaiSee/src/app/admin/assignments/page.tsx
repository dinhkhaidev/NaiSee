"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminAssignmentsRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/admin/reports?queue=unassigned_dept");
  }, [router]);
  return null;
}
