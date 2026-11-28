"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import styles from "./report.module.css";

interface Recognition {
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type Field = "title" | "description";
const fieldLabels: Record<Field, string> = { title: "Sự cố", description: "Mô tả" };

export function ReportDictation({ title, description, onFieldChange, onText, onInputStart }: {
  title: string;
  description: string;
  onFieldChange: (field: Field, value: string) => void;
  onText: (field: Field, value: string) => void;
  onInputStart: () => void;
}) {
  const active = useRef<Recognition | null>(null);
  const [target, setTarget] = useState<Field | null>(null);
  const [state, setState] = useState<"idle" | "starting" | "listening" | "finishing">("idle");
  const [message, setMessage] = useState("");

  useEffect(() => () => {
    const recognition = active.current;
    active.current = null;
    recognition?.abort();
  }, []);

  function toggle(field: Field) {
    if (active.current) {
      if (target !== field || state !== "listening") return;
      active.current.stop();
      setState("finishing");
      return;
    }
    onInputStart();
    setTarget(field);
    setMessage("");
    const browser = window as Window & {
      SpeechRecognition?: new () => Recognition;
      webkitSpeechRecognition?: new () => Recognition;
    };
    const Speech = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!Speech) {
      setMessage("Trình duyệt chưa hỗ trợ nhập bằng giọng nói. Bạn vẫn có thể gõ vào ô này.");
      return;
    }
    const recognition = new Speech();
    active.current = recognition;
    recognition.lang = "vi-VN";
    recognition.onstart = () => {
      if (active.current === recognition) setState("listening");
    };
    recognition.onresult = ({ results }) => {
      if (active.current !== recognition) return;
      const text = Array.from(results, (result) => result[0]?.transcript ?? "").join(" ").trim();
      if (text) {
        onText(field, text);
        setMessage(`Đã thêm lời nói vào ô ${fieldLabels[field]}. Bạn có thể đọc lại và sửa.`);
      }
    };
    recognition.onerror = ({ error }) => {
      if (active.current !== recognition) return;
      setMessage(error === "not-allowed" ? "Chưa có quyền dùng mic. Bạn có thể gõ vào ô này."
        : "Chưa nhận diện được lời nói. Bạn có thể nói lại hoặc gõ vào ô này.");
    };
    recognition.onend = () => {
      if (active.current !== recognition) return;
      active.current = null;
      setState("idle");
    };
    try {
      setState("starting");
      recognition.start();
    } catch {
      active.current = null;
      setState("idle");
      setMessage("Chưa mở được mic. Bạn có thể gõ vào ô này.");
    }
  }

  function micButton(field: Field) {
    const listening = target === field && state === "listening";
    const label = listening ? `Dừng nghe ô ${fieldLabels[field]}` : `Nói để điền ô ${fieldLabels[field]}`;
    return <button type="button" className={styles.micButton} onClick={() => toggle(field)}
      aria-label={label} title={label} aria-pressed={listening} disabled={state !== "idle" && !listening}>
      {listening ? <Square size={19} aria-hidden="true" /> : <Mic size={20} aria-hidden="true" />}
    </button>;
  }

  function fieldStatus(field: Field) {
    if (target !== field) return "";
    if (state === "starting") return "Đang mở mic…";
    if (state === "listening") return `Đang nghe để điền ô ${fieldLabels[field]}…`;
    if (state === "finishing") return "Đang nhận lời nói…";
    return message;
  }

  return <>
    <label htmlFor="report-title">Sự cố</label>
    <div className={styles.dictationRow}>
      <input id="report-title" value={title} onFocus={onInputStart}
        maxLength={150} onChange={(event) => onFieldChange("title", event.target.value)} />
      {micButton("title")}
    </div>
    <p className={styles.analysisHint} role="status">{fieldStatus("title")}</p>
    <label htmlFor="report-description">Mô tả <span className={styles.optionalLabel}>(không bắt buộc)</span></label>
    <div className={styles.dictationRow}>
      <textarea id="report-description" rows={3} value={description} onFocus={onInputStart}
        onChange={(event) => onFieldChange("description", event.target.value)} />
      {micButton("description")}
    </div>
    <p className={styles.analysisHint} role="status">{fieldStatus("description")}</p>
  </>;
}
