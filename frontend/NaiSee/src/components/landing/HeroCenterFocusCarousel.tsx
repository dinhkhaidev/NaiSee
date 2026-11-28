"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { Camera, ChevronLeft, ChevronRight, Pause, Play, Search } from "lucide-react";
import styles from "./HeroCenterFocusCarousel.module.css";

export interface HeroSlide {
  id: string;
  image: string;
  title: string;
  subtitle: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: "slide-1",
    image: "/hero/dongnai-1.webp",
    title: "Chào mừng Thành phố Đồng Nai — Phường Trấn Biên",
    subtitle: "Không gian đô thị văn minh, kết nối phản ánh hiện trường trực tuyến.",
  },
  {
    id: "slide-2",
    image: "/hero/dongnai-2.webp",
    title: "Gửi phản ánh góp phần xây dựng đô thị Đồng Nai văn minh",
    subtitle: "Tiếp nhận nhanh sự cố chiếu sáng, rác thải và thoát nước đô thị.",
  },
  {
    id: "slide-3",
    image: "/hero/dongnai-3.webp",
    title: "Cảnh quan đô thị và không gian công cộng Đồng Nai",
    subtitle: "Chung tay giữ gìn mỹ quan công cộng và không gian sinh hoạt chung.",
  },
  {
    id: "slide-4",
    image: "/hero/dongnai-4.webp",
    title: "Kết nối cộng đồng và chính quyền Phường Trấn Biên",
    subtitle: "Minh bạch tiến độ xử lý từng giờ với sự đồng hành của Tình nguyện viên.",
  },
];

const TOTAL = HERO_SLIDES.length;

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

interface PixelSlideCanvasProps {
  src: string;
  alt: string;
  slot: -1 | 0 | 1; // -1 = left outer, 0 = center focus, 1 = right outer
  transitionSeed: number;
}

function PixelSlideCanvas({ src, alt, slot, transitionSeed }: PixelSlideCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  // Load image with crossOrigin="anonymous" for safe Canvas pixel/drawImage access
  useEffect(() => {
    let active = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!active) return;
      imgRef.current = img;
      setLoaded(true);
    };
    img.src = src;
    return () => {
      active = false;
    };
  }, [src]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !loaded) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let startTime: number | null = null;
    const DURATION = 520;

    const drawFrame = (progress: number) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;

      // Clear to transparent so pixel blocks dissolve directly into page background
      ctx.clearRect(0, 0, w, h);

      // Compute cover crop from source image
      const imgAspect = img.naturalWidth / (img.naturalHeight || 1);
      const boxAspect = w / h;
      let sx = 0;
      let sy = 0;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;
      if (imgAspect > boxAspect) {
        sw = img.naturalHeight * boxAspect;
        sx = (img.naturalWidth - sw) / 2;
      } else {
        sh = img.naturalWidth / boxAspect;
        sy = (img.naturalHeight - sh) / 2;
      }

      const ease = 1 - Math.pow(1 - progress, 3);

      // Center card: crisp intact image once settled, subtle pixel assembly during transition
      if (slot === 0 && progress >= 0.99) {
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
        ctx.restore();
        return;
      }

      const cell = 14;
      const cols = Math.ceil(w / cell);
      const rows = Math.ceil(h / cell);
      const scaleX = sw / w;
      const scaleY = sh / h;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const nx = (c + 0.5) / cols; // 0 (left) -> 1 (right)
          const rand1 = hash2d(c, r);
          const rand2 = hash2d(c + 19, r + 37);
          const rand3 = hash2d(c + 71, r + 13);

          let dissolve = 0;
          let dir = 0;

          if (slot === 0) {
            // Assembling into center focus
            const assembleThreshold = (1 - nx) * 0.45 + rand1 * 0.55;
            dissolve = Math.max(0, 1 - ease / Math.max(0.15, assembleThreshold));
            dir = 1;
          } else if (slot === -1) {
            // Left card: dissolves strongly toward outer left edge (nx -> 0)
            const edgeFactor = Math.pow(1 - nx, 1.35);
            dissolve = Math.min(1, edgeFactor * 1.15 * (0.4 + 0.6 * ease));
            dir = -1;
          } else {
            // Right card: dissolves strongly toward outer right edge (nx -> 1)
            const edgeFactor = Math.pow(nx, 1.35);
            dissolve = Math.min(1, edgeFactor * 1.15 * (0.4 + 0.6 * ease));
            dir = 1;
          }

          // Skip vanished outer blocks
          if (dissolve > 0.18 && rand1 < dissolve * 0.92) {
            continue;
          }

          const blockScale = Math.max(0.28, 1 - dissolve * (0.45 + rand2 * 0.45));
          const driftX = dir * dissolve * (10 + rand2 * 34);
          const driftY = (rand3 - 0.5) * dissolve * 26;

          const dx = c * cell + driftX + (cell * (1 - blockScale)) / 2;
          const dy = r * cell + driftY + (cell * (1 - blockScale)) / 2;
          const dw = cell * blockScale;
          const dh = cell * blockScale;

          ctx.globalAlpha = Math.max(0.12, 1 - dissolve * 0.82);
          ctx.drawImage(
            img,
            sx + c * cell * scaleX,
            sy + r * cell * scaleY,
            cell * scaleX,
            cell * scaleY,
            dx,
            dy,
            dw,
            dh
          );
        }
      }

      ctx.globalAlpha = 1;
      ctx.restore();
    };

    const step = (ts: number) => {
      if (startTime === null) startTime = ts;
      const elapsed = ts - startTime;
      const progress = Math.min(1, elapsed / DURATION);
      drawFrame(progress);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      drawFrame(1);
    } else {
      rafId = requestAnimationFrame(step);
    }

    const ro = new ResizeObserver(() => {
      drawFrame(1);
    });
    ro.observe(canvas);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [loaded, slot, transitionSeed]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={alt}
      role="img"
      className="w-full h-full block"
    />
  );
}

export function HeroCenterFocusCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [transitionSeed, setTransitionSeed] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  const dragStartXRef = useRef<number | null>(null);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % TOTAL);
    setTransitionSeed((s) => s + 1);
  }, []);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + TOTAL) % TOTAL);
    setTransitionSeed((s) => s + 1);
  }, []);

  const goTo = useCallback((idx: number) => {
    setActiveIndex(((idx % TOTAL) + TOTAL) % TOTAL);
    setTransitionSeed((s) => s + 1);
  }, []);

  useEffect(() => {
    if (!isPlaying || isHovered) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = setInterval(goNext, 4500);
    return () => clearInterval(timer);
  }, [isPlaying, isHovered, goNext]);

  const handlePointerDown = (e: React.PointerEvent) => {
    dragStartXRef.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragStartXRef.current === null) return;
    const diff = dragStartXRef.current - e.clientX;
    if (Math.abs(diff) > 45) {
      if (diff > 0) goNext();
      else goPrev();
    }
    dragStartXRef.current = null;
  };

  const prevIndex = (activeIndex - 1 + TOTAL) % TOTAL;
  const nextIndex = (activeIndex + 1) % TOTAL;
  const centerSlide = HERO_SLIDES[activeIndex];
  const leftSlide = HERO_SLIDES[prevIndex];
  const rightSlide = HERO_SLIDES[nextIndex];

  return (
    <>
      <section
        className={styles.pixelStage}
        aria-label="Trình chiếu hình ảnh đô thị Phường Trấn Biên"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      >
        {/* 3-Card Center-Focus Stage */}
        <div className={styles.cardsRow}>
          {/* Left Outer Card (dissolves to left) */}
          <button
            type="button"
            onClick={goPrev}
            className={`${styles.cardSlot} ${styles.sideCard}`}
            aria-label={`Xem ảnh trước: ${leftSlide.title}`}
          >
            <PixelSlideCanvas
              src={leftSlide.image}
              alt={leftSlide.title}
              slot={-1}
              transitionSeed={transitionSeed}
            />
          </button>

          {/* Center Focus Card (100% crisp) */}
          <div className={`${styles.cardSlot} ${styles.centerCard}`}>
            <PixelSlideCanvas
              src={centerSlide.image}
              alt={centerSlide.title}
              slot={0}
              transitionSeed={transitionSeed}
            />
          </div>

          {/* Right Outer Card (dissolves to right) */}
          <button
            type="button"
            onClick={goNext}
            className={`${styles.cardSlot} ${styles.sideCard}`}
            aria-label={`Xem ảnh tiếp theo: ${rightSlide.title}`}
          >
            <PixelSlideCanvas
              src={rightSlide.image}
              alt={rightSlide.title}
              slot={1}
              transitionSeed={transitionSeed}
            />
          </button>
        </div>

        {/* Minimal Dark Controls Bar */}
        <div className={styles.darkControls} role="region" aria-label="Điều khiển trình chiếu">
          <button
            type="button"
            onClick={goPrev}
            className={styles.darkNavBtn}
            aria-label="Chuyển đến hình ảnh trước"
          >
            <ChevronLeft size={19} aria-hidden="true" />
          </button>

          <div className={styles.darkDots} role="tablist" aria-label="Danh sách slide">
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                aria-label={`Slide ${idx + 1}: ${slide.title}`}
                className={`${styles.darkDot} ${idx === activeIndex ? styles.darkDotActive : ""}`}
                onClick={() => goTo(idx)}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={goNext}
            className={styles.darkNavBtn}
            aria-label="Chuyển đến hình ảnh tiếp theo"
          >
            <ChevronRight size={17} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className={styles.darkNavBtn}
            aria-label={isPlaying ? "Tạm dừng tự động chuyển" : "Tiếp tục tự động chuyển"}
            aria-pressed={!isPlaying}
          >
            {isPlaying ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          </button>
        </div>
      </section>

      {/* Separate Hero Action Bar Below Slider */}
      <section className={styles.heroActionStrip} aria-labelledby="home-title">
        <div className={styles.heroActionCopy}>
          <h1 id="home-title">Phản ánh hiện trường tại Đồng Nai</h1>
          <p>Gửi phản ánh về ổ gà, đèn đường hỏng, ngập nước hoặc rác thải. Theo dõi tiến độ xử lý của phường.</p>
        </div>
        <div className={styles.heroActionButtons}>
          <Link className={styles.primaryCta} href="/report/new">
            <Camera size={18} aria-hidden="true" /> Gửi phản ánh mới
          </Link>
          <Link className={styles.secondaryCta} href="/my-reports">
            Theo dõi phản ánh
          </Link>
          <Link id="tra-cuu" className={styles.lookupCta} href="/tra-cuu">
            <Search size={16} aria-hidden="true" /> Tra cứu bằng mã
          </Link>
        </div>
      </section>
    </>
  );
}
