"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminAnalyticsRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/admin/management?tab=analytics");
  }, [router]);
  return null;
}
