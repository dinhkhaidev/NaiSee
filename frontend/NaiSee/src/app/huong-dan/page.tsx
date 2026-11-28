"use client";

import Link from "next/link";
import { ReportingGuide } from "@/components/ReportingGuide";
import { useAuth } from "@/lib/auth-context";
import styles from "../home.module.css";

export default function GuidePage() {
  const { isLargeTextMode } = useAuth();

  return (
    <div className={styles.home} data-large={isLargeTextMode}>
      <main className={`${styles.container} ${styles.explore}`}>
        <ReportingGuide />
        <section className={`${styles.localPanel} ${styles.guideAfter}`}>
          <h2>Sau khi gửi phản ánh</h2>
          <p>Mở Phản ánh của tôi để xem tiến độ, đơn vị phụ trách và kết quả khi hồ sơ hoàn thành.</p>
          <div className={styles.heroActions}>
            <Link className={styles.primary} href="/report/new">Gửi phản ánh mới</Link>
            <Link className={styles.secondary} href="/my-reports">Phản ánh của tôi</Link>
          </div>
        </section>
      </main>
    </div>
  );
}
