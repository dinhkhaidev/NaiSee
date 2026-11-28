"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminSlaRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/admin/reports?queue=sla_overdue");
  }, [router]);
  return null;
}
