"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Shield, ArrowRight } from "lucide-react";

export default function OfficerRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/admin");
  }, [router]);

  return (
    <div className="min-h-screen bg-[#F6FCFE] dark:bg-[#020824] text-[#03045E] dark:text-white flex flex-col items-center justify-center p-6 text-center font-sans">
      <div className="p-8 rounded-3xl bg-white dark:bg-[#041646] border border-[#0077B6]/20 shadow-xl max-w-md w-full space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#CAF0F8] dark:bg-[#023E8A] text-[#0077B6] dark:text-[#48CAE4] mx-auto flex items-center justify-center">
          <Shield className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold">Chuyển hướng vào Civic CRM...</h1>
        <p className="text-xs text-[#23537A] dark:text-[#90E0EF]">
          Khu vực cán bộ đã được nâng cấp toàn diện thành Hệ thống Quản trị & Điều phối Sự cố Đô thị (Civic CRM).
        </p>
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0077B6] hover:bg-[#023E8A] text-white text-xs font-bold shadow-md shadow-[#0077B6]/25 transition-all"
        >
          <span>Vào bảng điều phối CRM</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
