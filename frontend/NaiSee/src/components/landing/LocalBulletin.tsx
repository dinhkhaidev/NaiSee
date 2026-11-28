"use client";

import { Cloud, TriangleAlert } from "lucide-react";
import { TextAnimate } from "@/components/ui/text-animate";
import styles from "@/app/home.module.css";

export function LocalBulletin() {
  return (
    <aside className={styles.bulletin} aria-label="Bản tin địa bàn Đồng Nai">
      <div className={styles.weather}>
        <Cloud size={17} aria-hidden="true" />
        <strong>Đồng Nai</strong>
        <span className={styles.weatherTemp}>27°C</span>
        <span className={styles.weatherDesc}>Nhiều mây</span>
      </div>
      <span className={styles.bulletinDivider} aria-hidden="true" />
      <div
        className={styles.advisory}
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "6px 8px",
          minHeight: "32px",
          fontFamily: "var(--font-civic-nav), system-ui, sans-serif",
          fontSize: ".88em",
          fontWeight: 600,
        }}
      >
        <span className={styles.advisoryLabel}>
          <TriangleAlert size={14} aria-hidden="true" /> Lưu ý
        </span>
        <TextAnimate as="span" by="word" animation="blurInUp" once>
          Đi qua đường ngập sau mưa
        </TextAnimate>
      </div>
    </aside>
  );
}

