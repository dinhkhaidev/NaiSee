"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Clock, Search } from "lucide-react";
import { mapPublicIssueToIncident } from "@/lib/api/issue.adapter";
import { useAuth } from "@/lib/auth-context";
import { incidentStore } from "@/lib/incident-store";
import { isPublicIncident } from "@/lib/public-incidents";
import { issuesService } from "@/services/issues.service";
import type { Incident } from "@/types/incident";
import styles from "../home.module.css";

const LOOKUP_HISTORY_KEY = "naisee_recent_lookups";

function getSavedLookups(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOOKUP_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function saveLookupCode(code: string) {
  if (typeof window === "undefined") return;
  try {
    const prev = getSavedLookups().filter((c) => c !== code);
    window.localStorage.setItem(LOOKUP_HISTORY_KEY, JSON.stringify([code, ...prev].slice(0, 6)));
  } catch {}
}

export default function ReportLookupPage() {
  const { isAuthenticated, isLargeTextMode } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [privateMatch, setPrivateMatch] = useState<Incident | null>(null);
  const [recentSamples, setRecentSamples] = useState<Incident[]>([]);
  const [myCodes, setMyCodes] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    async function loadRecent() {
      const [res, mineRes] = await Promise.all([
        issuesService.list({ page: 1, limit: 20 }),
        isAuthenticated ? issuesService.getMine({ page: 1, limit: 50 }) : Promise.resolve(null),
      ]);
      if (!active) return;

      const ownedCodes =
        mineRes && mineRes.success
          ? mineRes.data.map((item) => item.code)
          : incidentStore.getMyReportCodes();
      setMyCodes(ownedCodes);

      if (!res.success) return;
      const list = res.data.map(mapPublicIssueToIncident);
      const savedCodes = getSavedLookups();
      const prioritized = [...new Set([...savedCodes, ...ownedCodes])];

      const matchedSaved = prioritized
        .map((code) => list.find((item) => item.code.toUpperCase() === code.toUpperCase()))
        .filter((item): item is Incident => Boolean(item));

      const publicFallback = list.filter(isPublicIncident).slice(0, 6);
      const combined = [...matchedSaved];
      for (const item of publicFallback) {
        if (!combined.some((c) => c.id === item.id)) combined.push(item);
        if (combined.length >= 6) break;
      }
      setRecentSamples(combined.slice(0, 6));
    }
    void loadRecent();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  async function openReportByCode(rawInput: string) {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      setError("Nhập mã phản ánh hoặc số điện thoại để tiếp tục.");
      return;
    }

    const digits = trimmed.replace(/\D/g, "");
    if (/^0\d{8,10}$/.test(digits)) {
      router.push(`/my-reports?phone=${encodeURIComponent(digits)}`);
      return;
    }

    const code = trimmed.toUpperCase();
    setError("");
    setPrivateMatch(null);
    setIsSearching(true);

    try {
      const res = await issuesService.getDetail(code);
      if (res.success) {
        const mapped = mapPublicIssueToIncident(res.data);
        saveLookupCode(mapped.code);
        if (myCodes.includes(mapped.code)) {
          router.push(`/my-reports/${mapped.code}`);
          return;
        }
        if (isPublicIncident(mapped)) {
          router.push(`/reports/${mapped.code}`);
          return;
        }
        setPrivateMatch(mapped);
        return;
      }

      setError(
        res.error.message || "Không tìm thấy phản ánh với mã này. Hãy kiểm tra lại mã hoặc nhập số điện thoại đã gửi.",
      );
    } finally {
      setIsSearching(false);
    }
  }

  function lookupReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code") ?? "");
    void openReportByCode(code);
  }

  return (
    <div className={styles.home} data-large={isLargeTextMode}>
      <main className={`${styles.container} ${styles.lookupPage}`}>
        <section className={`${styles.localPanel} ${styles.lookup}`} aria-labelledby="lookup-title">
          <div className={styles.sectionIntro}>
            <div>
              <h1 id="lookup-title">Tra cứu phản ánh</h1>
              <p>Nhập mã hồ sơ hoặc số điện thoại bạn đã dùng khi gửi phản ánh để xem tiến độ xử lý mới nhất.</p>
            </div>
            <Link className={styles.more} href="/my-reports">
              Mở Phản ánh của tôi <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>

          <form onSubmit={lookupReport} className={styles.lookupForm}>
            <label htmlFor="report-code">Mã phản ánh hoặc Số điện thoại</label>
            <div className={styles.lookupControls}>
              <input
                id="report-code"
                name="code"
                type="text"
                required
                maxLength={64}
                placeholder="Ví dụ: HT-2026-001 hoặc 0988 123 456"
                autoCapitalize="characters"
                spellCheck={false}
                aria-describedby={error ? "lookup-error" : undefined}
                aria-invalid={Boolean(error)}
                onChange={() => {
                  setError("");
                  setPrivateMatch(null);
                }}
              />
              <button className={styles.primary} type="submit" disabled={isSearching}>
                <Search size={17} aria-hidden="true" /> {isSearching ? "Đang tìm..." : "Tra cứu ngay"}
              </button>
            </div>
            {error && (
              <p id="lookup-error" role="alert">
                {error}
              </p>
            )}
          </form>

          {privateMatch && (
            <div className="mt-4 rounded-xl border border-[#0077B6]/20 bg-[#EAF8FD] p-3 text-sm" role="status">
              <p>
                Hồ sơ <strong>{privateMatch.code}</strong> ({privateMatch.title}) hiện ở bước{" "}
                <strong>{privateMatch.stageLabel}</strong> và chưa phát hành lên bản đồ công khai.
              </p>
              <Link className={styles.more} href="/my-reports">
                Đăng nhập để theo dõi trong Phản ánh của tôi
              </Link>
            </div>
          )}

          {recentSamples.length > 0 && (
            <div className={styles.recentLookups}>
              <div className={styles.recentLookupsHeader}>
                <Clock size={16} aria-hidden="true" />
                <h2>Một số tra cứu gần đây</h2>
              </div>
              <ul className={styles.recentLookupGrid}>
                {recentSamples.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={styles.recentLookupCard}
                      onClick={() => void openReportByCode(item.code)}
                    >
                      <span className={styles.lookupCodeBadge}>{item.code}</span>
                      <strong>{item.title}</strong>
                      <span className={styles.lookupMeta}>{item.neighborhood} · {item.address}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
