"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";

export interface LiquidBeforeAfterImageProps {
  beforeImage: string;
  afterImage: string;
  alt?: string;
  autoDelayMs?: number;
  transitionDurationMs?: number;
}

const VERTEX_SHADER_SRC = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    v_uv.y = 1.0 - v_uv.y;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER_SRC = `
  precision mediump float;
  uniform sampler2D u_before;
  uniform sampler2D u_after;
  uniform float u_progress;
  uniform float u_time;
  uniform vec2 u_resolution;
  uniform vec2 u_beforeSize;
  uniform vec2 u_afterSize;
  varying vec2 v_uv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.05;
      a *= 0.5;
    }
    return v;
  }

  vec2 coverUv(vec2 uv, vec2 boxSize, vec2 texSize) {
    float boxAspect = boxSize.x / max(boxSize.y, 1.0);
    float texAspect = texSize.x / max(texSize.y, 1.0);
    vec2 scale = vec2(1.0);
    if (texAspect > boxAspect) {
      scale.x = boxAspect / texAspect;
    } else {
      scale.y = texAspect / boxAspect;
    }
    return (uv - 0.5) * scale + 0.5;
  }

  void main() {
    float bell = sin(clamp(u_progress, 0.0, 1.0) * 3.14159265);
    float intensity = bell * 0.14;

    vec2 flow = v_uv * 4.2 + vec2(u_time * 0.45, -u_time * 0.32);
    float n1 = fbm(flow) - 0.5;
    float n2 = fbm(flow + vec2(5.2, 1.3)) - 0.5;

    // Swirl marble wave offset
    vec2 swirl = vec2(
      n1 + sin(v_uv.y * 8.0 + n2 * 6.0) * 0.25,
      n2 + cos(v_uv.x * 8.0 + n1 * 6.0) * 0.25
    ) * intensity;

    vec2 uvB = clamp(coverUv(v_uv, u_resolution, u_beforeSize) + swirl * (1.0 + u_progress * 0.4), 0.002, 0.998);
    vec2 uvA = clamp(coverUv(v_uv, u_resolution, u_afterSize) - swirl * (1.4 - u_progress * 0.4), 0.002, 0.998);

    vec4 colBefore = texture2D(u_before, uvB);
    vec4 colAfter = texture2D(u_after, uvA);

    float mixAmt = smoothstep(0.12, 0.88, u_progress);
    gl_FragColor = mix(colBefore, colAfter, mixAmt);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function loadImageCors(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export function LiquidBeforeAfterImage({
  beforeImage,
  afterImage,
  alt = "Đối chiếu hiện trường trước và sau xử lý",
  autoDelayMs = 3000,
  transitionDurationMs = 1200,
}: LiquidBeforeAfterImageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [imagesReady, setImagesReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [showingAfter, setShowingAfter] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [countdownPct, setCountdownPct] = useState(0);
  const [autoCancelled, setAutoCancelled] = useState(false);

  const progressRef = useRef(0);
  const targetRef = useRef(0);
  const animRafRef = useRef<number>(0);
  const autoTimerRef = useRef<number | null>(null);
  const countdownRafRef = useRef<number>(0);

  const glStateRef = useRef<{
    gl: WebGLRenderingContext;
    program: WebGLProgram;
    texBefore: WebGLTexture;
    texAfter: WebGLTexture;
    beforeImg: HTMLImageElement;
    afterImg: HTMLImageElement;
    uProgress: WebGLUniformLocation | null;
    uTime: WebGLUniformLocation | null;
    uResolution: WebGLUniformLocation | null;
    uBeforeSize: WebGLUniformLocation | null;
    uAfterSize: WebGLUniformLocation | null;
  } | null>(null);

  const renderWebGLFrame = useCallback((progress: number, timeSec: number) => {
    const state = glStateRef.current;
    const canvas = canvasRef.current;
    if (!state || !canvas) return;

    const { gl, program, beforeImg, afterImg, uProgress, uTime, uResolution, uBeforeSize, uAfterSize } = state;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    gl.viewport(0, 0, w, h);
    gl.useProgram(program);
    gl.uniform1f(uProgress, progress);
    gl.uniform1f(uTime, timeSec);
    gl.uniform2f(uResolution, w, h);
    gl.uniform2f(uBeforeSize, beforeImg.naturalWidth || 1, beforeImg.naturalHeight || 1);
    gl.uniform2f(uAfterSize, afterImg.naturalWidth || 1, afterImg.naturalHeight || 1);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }, []);

  const animateTo = useCallback(
    (nextTarget: 0 | 1) => {
      cancelAnimationFrame(animRafRef.current);
      targetRef.current = nextTarget;
      setShowingAfter(nextTarget === 1);
      setIsTransitioning(true);

      const startProgress = progressRef.current;
      const startTime = performance.now();

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReduced) {
        progressRef.current = nextTarget;
        renderWebGLFrame(nextTarget, startTime * 0.001);
        setIsTransitioning(false);
        return;
      }

      const tick = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / transitionDurationMs);
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const current = startProgress + (nextTarget - startProgress) * eased;
        progressRef.current = current;
        renderWebGLFrame(current, now * 0.001);

        if (t < 1) {
          animRafRef.current = requestAnimationFrame(tick);
        } else {
          progressRef.current = nextTarget;
          setIsTransitioning(false);
        }
      };

      animRafRef.current = requestAnimationFrame(tick);
    },
    [renderWebGLFrame, transitionDurationMs]
  );

  // Preload both images + initialize WebGL
  useEffect(() => {
    let cancelled = false;
    setImagesReady(false);
    setWebglFailed(false);
    progressRef.current = 0;
    targetRef.current = 0;
    setShowingAfter(false);

    Promise.all([loadImageCors(beforeImage), loadImageCors(afterImage)])
      .then(([bImg, aImg]) => {
        if (cancelled) return;
        const canvas = canvasRef.current;
        if (!canvas) {
          setWebglFailed(true);
          setImagesReady(true);
          return;
        }

        const gl = canvas.getContext("webgl", { antialias: true, alpha: false });
        if (!gl) {
          setWebglFailed(true);
          setImagesReady(true);
          return;
        }

        const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
        const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
        if (!vs || !fs) {
          setWebglFailed(true);
          setImagesReady(true);
          return;
        }

        const program = gl.createProgram();
        if (!program) {
          setWebglFailed(true);
          setImagesReady(true);
          return;
        }

        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          setWebglFailed(true);
          setImagesReady(true);
          return;
        }

        gl.useProgram(program);

        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
          gl.STATIC_DRAW
        );
        const aPos = gl.getAttribLocation(program, "a_position");
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

        const createTex = (img: HTMLImageElement, unit: number) => {
          const tex = gl.createTexture();
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          return tex!;
        };

        try {
          const texBefore = createTex(bImg, 0);
          const texAfter = createTex(aImg, 1);
          gl.uniform1i(gl.getUniformLocation(program, "u_before"), 0);
          gl.uniform1i(gl.getUniformLocation(program, "u_after"), 1);

          glStateRef.current = {
            gl,
            program,
            texBefore,
            texAfter,
            beforeImg: bImg,
            afterImg: aImg,
            uProgress: gl.getUniformLocation(program, "u_progress"),
            uTime: gl.getUniformLocation(program, "u_time"),
            uResolution: gl.getUniformLocation(program, "u_resolution"),
            uBeforeSize: gl.getUniformLocation(program, "u_beforeSize"),
            uAfterSize: gl.getUniformLocation(program, "u_afterSize"),
          };

          renderWebGLFrame(0, 0);
          setImagesReady(true);
        } catch {
          setWebglFailed(true);
          setImagesReady(true);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setWebglFailed(true);
        setImagesReady(true);
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(animRafRef.current);
      if (glStateRef.current) {
        const { gl, program, texBefore, texAfter } = glStateRef.current;
        gl.deleteTexture(texBefore);
        gl.deleteTexture(texAfter);
        gl.deleteProgram(program);
        glStateRef.current = null;
      }
    };
  }, [beforeImage, afterImage, renderWebGLFrame]);

  // Resize observer so WebGL canvas stays crisp
  useEffect(() => {
    const el = containerRef.current;
    if (!el || webglFailed) return;
    const ro = new ResizeObserver(() => {
      renderWebGLFrame(progressRef.current, performance.now() * 0.001);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [webglFailed, renderWebGLFrame]);

  // 3-second auto-trigger countdown after preload
  useEffect(() => {
    if (!imagesReady || autoCancelled) return;
    const start = performance.now();

    const tickCountdown = (now: number) => {
      const pct = Math.min(100, ((now - start) / autoDelayMs) * 100);
      setCountdownPct(pct);
      if (pct < 100) {
        countdownRafRef.current = requestAnimationFrame(tickCountdown);
      }
    };
    countdownRafRef.current = requestAnimationFrame(tickCountdown);

    autoTimerRef.current = window.setTimeout(() => {
      setCountdownPct(100);
      setAutoCancelled(true);
      animateTo(1);
    }, autoDelayMs);

    return () => {
      cancelAnimationFrame(countdownRafRef.current);
      if (autoTimerRef.current !== null) {
        clearTimeout(autoTimerRef.current);
      }
    };
  }, [imagesReady, autoCancelled, autoDelayMs, animateTo]);

  const handleToggle = () => {
    if (autoTimerRef.current !== null) {
      clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    cancelAnimationFrame(countdownRafRef.current);
    setAutoCancelled(true);
    setCountdownPct(100);

    const next: 0 | 1 = targetRef.current === 0 ? 1 : 0;
    animateTo(next);
  };

  return (
    <div
      ref={containerRef}
      onClick={handleToggle}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleToggle();
        }
      }}
      aria-label={`${alt}. Hiện tại: ${showingAfter ? "Sau khi xử lý" : "Trước khi xử lý"}. Nhấn để chuyển đổi.`}
      className="relative w-full aspect-video rounded-2xl overflow-hidden shadow-xl border border-[var(--line)] cursor-pointer select-none bg-[#101c2b] group"
    >
      {/* WebGL Canvas */}
      {!webglFailed && (
        <canvas ref={canvasRef} className="w-full h-full block" />
      )}

      {/* Graceful fallback if WebGL or CORS is unavailable */}
      {webglFailed && (
        <div className="relative w-full h-full overflow-hidden">
          <img
            src={beforeImage}
            alt="Ảnh trước khi xử lý"
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-in-out ${
              showingAfter ? "opacity-0 scale-105 blur-sm" : "opacity-100 scale-100 blur-0"
            }`}
          />
          <img
            src={afterImage}
            alt="Ảnh sau khi xử lý"
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-in-out ${
              showingAfter ? "opacity-100 scale-100 blur-0" : "opacity-0 scale-105 blur-sm"
            }`}
          />
        </div>
      )}

      {/* Top Status Pill Badge */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold backdrop-blur-md border shadow-sm transition-colors ${
            showingAfter
              ? "bg-[#0D9488]/90 text-white border-white/30"
              : "bg-rose-600/90 text-white border-white/30"
          }`}
        >
          <span>{showingAfter ? "Sau khi xử lý" : "Trước khi xử lý"}</span>
        </span>

        <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-black/55 text-white/90 backdrop-blur-md border border-white/15">
          {!autoCancelled && imagesReady
            ? "Tự động đối chiếu sau 3s · Nhấn ảnh để chuyển ngay"
            : isTransitioning
              ? "Đang chuyển đổi…"
              : "Nhấn vào ảnh để đối chiếu Trước / Sau"}
        </span>
      </div>

      {/* Bottom Right Toggle Pill */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleToggle();
        }}
        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/92 dark:bg-[#041646]/90 text-[#164f86] dark:text-[#90E0EF] border border-white/70 dark:border-[#90E0EF]/30 shadow-md backdrop-blur-md hover:scale-105 transition-transform cursor-pointer"
      >
        <span>{showingAfter ? "Xem ảnh Trước" : "Xem ảnh Sau"}</span>
      </button>

      {/* Thin 3s Auto-Trigger Progress Bar */}
      {!autoCancelled && imagesReady && (
        <div className="absolute inset-x-0 bottom-0 h-1 bg-black/25 pointer-events-none">
          <div
            className="h-full bg-[#48CAE4] transition-none"
            style={{ width: `${countdownPct}%` }}
          />
        </div>
      )}
    </div>
  );
}
