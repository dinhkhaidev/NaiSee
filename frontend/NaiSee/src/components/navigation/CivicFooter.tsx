"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { hasCivicHeader } from "./CivicHeader";
import styles from "@/app/home.module.css";

export function CivicFooter() {
  const pathname = usePathname();
  if (!hasCivicHeader(pathname)) return null;

  return (
    <footer className={`${styles.theme} ${styles.footer}`}>
      <div className={`${styles.container} ${styles.footerGrid}`}>
        <div className={styles.footerBrandCol}>
          <Link className={styles.brand} href="/">
            <Image src="/dong-nai-mark.webp" alt="Biểu trưng NaiSee" width={40} height={40} unoptimized />
            <span>
              <strong>NaiSee</strong>
              <small>Phản ánh hiện trường tại Đồng Nai</small>
            </span>
          </Link>
          <p className="mt-2.5 text-sm font-semibold text-[var(--blue)]">
            Một chạm lên tiếng, ngàn điều chuyển biến.
          </p>
          <p className={styles.footerTagline}>
            Nền tảng kết nối người dân, tình nguyện viên và chính quyền Phường Trấn Biên, TP. Biên Hòa trong xử lý sự cố đô thị.
          </p>
        </div>

        <nav aria-label="Khám phá NaiSee">
          <strong>Khám phá</strong>
          <Link href="/reports">Phản ánh hiện trường</Link>
          <Link href="/nearby-reports">Bản đồ quanh tôi</Link>
          <Link href="/transparency">Công khai tiến độ xử lý</Link>
        </nav>

        <nav aria-label="Hỗ trợ người dân">
          <strong>Hỗ trợ người dân</strong>
          <Link href="/report/new">Gửi phản ánh mới</Link>
          <Link href="/tra-cuu">Tra cứu bằng mã</Link>
          <Link href="/huong-dan">Hướng dẫn sử dụng</Link>
        </nav>
      </div>

      <div className={`${styles.container} ${styles.footerBottom}`}>
        <p>© 2026 <strong>NaiSee</strong> — Phường Trấn Biên, TP. Biên Hòa, Tỉnh Đồng Nai</p>
      </div>
    </footer>
  );
}
