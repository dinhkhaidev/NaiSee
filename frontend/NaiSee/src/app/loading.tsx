import styles from "./home.module.css";

export default function Loading() {
  return (
    <div className={styles.home}>
      <main
        className={`${styles.container} py-5 sm:py-7 space-y-5`}
        aria-busy="true"
        aria-live="polite"
        aria-label="Đang tải trang"
      >
        {/* Top Civic Loading Bar */}
        <div className={`${styles.bulletin} !mt-0 justify-between`}>
          <div className="flex items-center gap-3">
            <span
              className="inline-block w-5 h-5 rounded-full border-2 border-[var(--line)] border-t-[var(--blue)] animate-spin shrink-0"
              aria-hidden="true"
            />
            <span
              className="font-semibold text-[var(--text)]"
              style={{
                fontFamily:
                  "var(--font-civic-heading), var(--font-civic-nav), system-ui, sans-serif",
              }}
            >
              Đang tải dữ liệu NaiSee · Phường Trấn Biên…
            </span>
          </div>
          <span className="text-xs font-medium text-[var(--muted)]">
            Vui lòng chờ trong giây lát
          </span>
        </div>

        {/* Hero / Primary Content Skeleton */}
        <section className={styles.localPanel} aria-hidden="true">
          <div className="rounded-xl bg-[var(--tint)] h-[220px] sm:h-[300px] w-full animate-pulse" />
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-2 flex-1">
              <div className="h-6 w-64 max-w-full rounded-md bg-[var(--tint)] animate-pulse" />
              <div className="h-4 w-96 max-w-full rounded-md bg-[var(--tint)] animate-pulse" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-10 w-36 rounded-lg bg-[var(--tint)] animate-pulse" />
              <div className="h-10 w-32 rounded-lg bg-[var(--tint)] animate-pulse" />
            </div>
          </div>
        </section>

        {/* KPI Row Skeleton */}
        <section className={styles.localPanel} aria-hidden="true">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="h-6 w-52 rounded-md bg-[var(--tint)] animate-pulse" />
            <div className="h-4 w-28 rounded-md bg-[var(--tint)] animate-pulse" />
          </div>
          <div className={styles.summaryKpiRow}>
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className={styles.kpiTile}>
                <span className={`${styles.kpiIcon} animate-pulse`} />
                <div className="flex-1 space-y-1.5">
                  <div className="h-5 w-16 rounded bg-[var(--surface)] animate-pulse" />
                  <div className="h-3.5 w-24 rounded bg-[var(--surface)] animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Cards Grid Skeleton */}
        <section className={styles.localPanel} aria-hidden="true">
          <div className="h-6 w-44 rounded-md bg-[var(--tint)] animate-pulse mb-4" />
          <div className={styles.summaryGrid} style={{ marginTop: 0 }}>
            {[0, 1].map((idx) => (
              <div key={idx} className={styles.summaryCard}>
                <div className="h-36 w-full rounded-md bg-[var(--tint)] animate-pulse mb-3" />
                <div className="h-4 w-3/4 rounded bg-[var(--tint)] animate-pulse mb-2" />
                <div className="h-3.5 w-1/2 rounded bg-[var(--tint)] animate-pulse" />
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
