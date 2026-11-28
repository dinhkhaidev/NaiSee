"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  LoaderCircle,
  MapPin,
  Mic,
  RefreshCw,
  Search,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import portal from "@/app/home.module.css";
import styles from "../new/report.module.css";
import vStyles from "./voice.module.css";
import type { IncidentCategory } from "@/types/incident";
import { NEIGHBORHOOD_OPTIONS } from "@/lib/tran-bien-pois";
import type {
  VoiceAssistantResponse,
  VoiceLocationCandidate,
} from "@/app/api/reports/voice-assistant/route";

const MAX_RECORDING_SECONDS = 15;
const TARGET_SAMPLE_RATE = 16000;
const RECORDING_MIMES = [
  "audio/ogg;codecs=opus",
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
];

function pickRecordingMime(): string | undefined {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return undefined;
  }
  return RECORDING_MIMES.find((mime) => MediaRecorder.isTypeSupported(mime));
}

function writeAscii(view: DataView, offset: number, text: string) {
  for (let i = 0; i < text.length; i++) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}

function encodePcm16Wav(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, "data");
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

async function convertAudioToWav16k(blob: Blob): Promise<Blob> {
  if (typeof AudioContext === "undefined") return blob;
  const ctx = new AudioContext();
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuffer);
    const targetLength = Math.max(1, Math.ceil(decoded.duration * TARGET_SAMPLE_RATE));
    if (typeof OfflineAudioContext !== "undefined") {
      const offline = new OfflineAudioContext(1, targetLength, TARGET_SAMPLE_RATE);
      const source = offline.createBufferSource();
      source.buffer = decoded;
      source.connect(offline.destination);
      source.start(0);
      const rendered = await offline.startRendering();
      return encodePcm16Wav(rendered.getChannelData(0), TARGET_SAMPLE_RATE);
    }
    return encodePcm16Wav(decoded.getChannelData(0), decoded.sampleRate);
  } catch {
    return blob;
  } finally {
    await ctx.close().catch(() => {});
  }
}

function speakVietnamese(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text.trim()) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "vi-VN";
    utterance.rate = 0.96;
    const viVoice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("vi"));
    if (viVoice) utterance.voice = viVoice;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore browser speech synthesis failures silently.
  }
}

function stopSpeaking() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore cleanup errors.
  }
}

export function ReportLocationVoiceBox({
  currentCategory,
  currentTitle,
  currentNeighborhood,
  onSelectLocation,
  onSuggestCategory,
  onClearExternalError,
}: {
  currentCategory?: string;
  currentTitle?: string;
  currentNeighborhood?: string;
  onSelectLocation: (candidate: VoiceLocationCandidate) => void;
  onSuggestCategory?: (category: IncidentCategory) => void;
  onClearExternalError?: () => void;
}) {
  const [typedQuery, setTypedQuery] = useState("");
  const [spokenStory, setSpokenStory] = useState("");
  const [lastQuery, setLastQuery] = useState("");
  const [phase, setPhase] = useState<"idle" | "recording" | "locating">("idle");
  const [secondsLeft, setSecondsLeft] = useState(MAX_RECORDING_SECONDS);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [candidates, setCandidates] = useState<VoiceLocationCandidate[]>([]);
  const [proposalIndex, setProposalIndex] = useState(0);
  const [confirmedCandidate, setConfirmedCandidate] = useState<VoiceLocationCandidate | null>(null);
  const [rejectedCandidates, setRejectedCandidates] = useState<VoiceLocationCandidate[]>([]);
  const [reasoning, setReasoning] = useState("");
  const [followUpChoices, setFollowUpChoices] = useState<string[]>([]);
  const [assistantMessage, setAssistantMessage] = useState("");
  const [needsClarification, setNeedsClarification] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const requestRef = useRef<AbortController | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const mountedRef = useRef(true);

  const stopTracks = () => {
    clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestRef.current?.abort();
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      stopTracks();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (!isDialogOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        stopSpeaking();
        setIsDialogOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDialogOpen]);

  const maybeSpeak = useCallback(
    (text: string, shouldSpeak: boolean) => {
      if (shouldSpeak && autoSpeak && text) {
        speakVietnamese(text);
      }
    },
    [autoSpeak],
  );

  async function runLocate(payload: {
    audio?: Blob;
    query?: string;
    neighborhood?: string;
    mode: "voice" | "story-chip" | "typed";
    isRetry?: boolean;
    excluded?: VoiceLocationCandidate[];
    preserveContext?: boolean;
  }) {
    requestRef.current?.abort();
    stopSpeaking();
    const controller = new AbortController();
    requestRef.current = controller;
    const timeout = AbortSignal.timeout(22000);

    const activeRejected = payload.excluded ?? (payload.isRetry || payload.preserveContext ? rejectedCandidates : []);
    if (!payload.isRetry && !payload.preserveContext) {
      setRejectedCandidates([]);
    }

    onClearExternalError?.();
    setPhase("locating");
    setErrorMessage("");
    setConfirmedCandidate(null);
    setNeedsClarification(false);
    setAssistantMessage("");
    setReasoning("");
    setFollowUpChoices([]);

    const excludedIds = activeRejected.map((c) => c.id);
    const excludedLabels = activeRejected.map((c) => c.label);
    const previousQuery = payload.isRetry || payload.preserveContext ? lastQuery : "";

    try {
      let response: Response;
      if (payload.audio) {
        const preparedAudio = await convertAudioToWav16k(payload.audio);
        if (controller.signal.aborted) return;
        const formData = new FormData();
        const ext = preparedAudio.type === "audio/wav" ? "wav" : "webm";
        formData.append("audio", preparedAudio, `voice-location.${ext}`);
        if (currentCategory) formData.append("currentCategory", currentCategory);
        if (currentTitle) formData.append("currentTitle", currentTitle);
        if (payload.neighborhood || currentNeighborhood) {
          formData.append("neighborhood", payload.neighborhood || currentNeighborhood || "");
        }
        if (previousQuery) formData.append("previousQuery", previousQuery);
        if (excludedIds.length > 0) formData.append("excludedIds", JSON.stringify(excludedIds));
        if (excludedLabels.length > 0) formData.append("excludedLabels", JSON.stringify(excludedLabels));
        response = await fetch("/api/reports/voice-assistant", {
          method: "POST",
          body: formData,
          signal: AbortSignal.any([controller.signal, timeout]),
        });
      } else {
        response = await fetch("/api/reports/voice-assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: payload.query,
            currentCategory,
            currentTitle,
            neighborhood: payload.neighborhood || currentNeighborhood || "",
            previousQuery,
            excludedIds,
            excludedLabels,
          }),
          signal: AbortSignal.any([controller.signal, timeout]),
        });
      }

      if (controller.signal.aborted || !mountedRef.current) return;

      if (response.status === 429) {
        setErrorMessage("Mạng đang bận. Bạn chạm thẳng lên bản đồ nhé.");
        return;
      }
      if (!response.ok) throw new Error("Locate unavailable");

      const data: VoiceAssistantResponse = await response.json();
      if (controller.signal.aborted || !mountedRef.current) return;

      if (data.category) {
        onSuggestCategory?.(data.category);
      }

      const resolvedText = (payload.audio ? data.transcript : payload.query || data.transcript || "").trim();
      if (resolvedText) {
        setLastQuery(resolvedText);
      }

      // Voice and example stories show as spoken narrative, NEVER dumped into the manual street input.
      if (payload.mode === "voice" || payload.mode === "story-chip") {
        if (resolvedText) setSpokenStory(resolvedText);
      } else if (!payload.isRetry) {
        setSpokenStory("");
      }

      const rejectedIdSet = new Set(excludedIds);
      const rejectedLabelSet = new Set(excludedLabels.map((l) => l.trim().toLowerCase()));
      const freshCandidates = (data.candidates || []).filter(
        (c) => !rejectedIdSet.has(c.id) && !rejectedLabelSet.has(c.label.trim().toLowerCase()),
      );

      setCandidates(freshCandidates);
      setProposalIndex(0);
      setReasoning(data.reasoning || "");
      setFollowUpChoices(data.followUpChoices || []);

      const speakNow = payload.mode === "voice" || payload.mode === "story-chip";

      if (freshCandidates.length > 0) {
        onSelectLocation(freshCandidates[0]);
        setNeedsClarification(data.needsClarification);
        const prompt = data.aiReply || `Có phải bạn muốn chọn "${freshCandidates[0].label}" không?`;
        setAssistantMessage(prompt);
        setIsDialogOpen(true);
        maybeSpeak(prompt, speakNow);
      } else {
        setNeedsClarification(true);
        const prompt =
          data.aiReply ||
          "AI chưa xác định rõ chỗ này. Bạn chọn một mốc gần đó bên dưới hoặc kể thêm tên chợ, cầu nhé.";
        setAssistantMessage(prompt);
        setIsDialogOpen(true);
        maybeSpeak(prompt, speakNow);
      }
    } catch {
      if (!controller.signal.aborted && mountedRef.current) {
        setIsDialogOpen(false);
        setErrorMessage(
          timeout.aborted
            ? "Tìm hơi lâu. Bạn bấm GPS hoặc chạm trực tiếp lên bản đồ nhé."
            : "Chưa tìm được. Bạn thử kể lại tên đường, mốc quen hoặc chạm bản đồ.",
        );
      }
    } finally {
      if (!controller.signal.aborted && mountedRef.current) {
        setPhase("idle");
      }
    }
  }

  function handleConfirmProposal() {
    const chosen = candidates[proposalIndex];
    if (!chosen) return;
    stopSpeaking();
    onSelectLocation(chosen);
    setConfirmedCandidate(chosen);
    setNeedsClarification(false);
    setFollowUpChoices([]);
    setIsDialogOpen(false);
  }

  function handleRejectProposal() {
    const current = candidates[proposalIndex];
    if (!current) return;
    stopSpeaking();
    const nextRejected = [...rejectedCandidates, current];
    setRejectedCandidates(nextRejected);
    setConfirmedCandidate(null);

    if (proposalIndex + 1 < candidates.length) {
      const nextIdx = proposalIndex + 1;
      const nextCandidate = candidates[nextIdx];
      setProposalIndex(nextIdx);
      onSelectLocation(nextCandidate);
      const msg = `Chưa đúng chỗ trước. Vậy có phải bạn muốn chọn "${nextCandidate.label}" không?`;
      setAssistantMessage(msg);
      maybeSpeak(msg, Boolean(spokenStory));
      return;
    }

    // Do NOT auto-call API on dismiss: stop here, ask a follow-up question, and wait for user's next tap or voice input.
    const currentLabelLower = current.label.trim().toLowerCase();
    setFollowUpChoices((prev) =>
      prev.filter((choice) => choice.trim().toLowerCase() !== currentLabelLower),
    );
    setCandidates([]);
    setNeedsClarification(true);
    const msg =
      "Chưa đúng chỗ vừa rồi. Bạn chạm một mốc gần đó bên dưới, hoặc bấm Nói tiếp để kể thêm tên chợ, cầu, ngã tư nhé.";
    setAssistantMessage(msg);
    maybeSpeak(msg, Boolean(spokenStory));
  }

  async function toggleRecording() {
    if (phase === "recording") {
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      return;
    }
    if (phase === "locating") return;

    stopSpeaking();
    setErrorMessage("");
    setConfirmedCandidate(null);
    setIsDialogOpen(false);

    if (!window.isSecureContext) {
      setErrorMessage("Cần HTTPS để dùng micro. Bạn gõ tên đường ở ô bên dưới nhé.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setErrorMessage("Trình duyệt chưa hỗ trợ mic. Bạn gõ tên đường ở ô bên dưới nhé.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const mimeType = pickRecordingMime();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        const recorded = chunksRef.current;
        const type = recorder.mimeType || mimeType || "audio/webm";
        stopTracks();
        if (!mountedRef.current) return;
        const blob = new Blob(recorded, { type });
        if (blob.size < 400) {
          setPhase("idle");
          setErrorMessage("Nghe chưa rõ. Bạn bấm nói lại và kể tên đường hoặc chỗ quen gần đó nhé.");
          return;
        }
        void runLocate({
          audio: blob,
          mode: "voice",
          preserveContext: rejectedCandidates.length > 0 || needsClarification,
        });
      };

      recorder.onerror = () => {
        stopTracks();
        if (mountedRef.current) {
          setPhase("idle");
          setErrorMessage("Chưa thu được tiếng. Bạn thử bấm nói lại hoặc gõ bên dưới nhé.");
        }
      };

      setSecondsLeft(MAX_RECORDING_SECONDS);
      setPhase("recording");
      recorder.start();

      timerRef.current = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            if (recorderRef.current && recorderRef.current.state !== "inactive") {
              recorderRef.current.stop();
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch {
      stopTracks();
      setPhase("idle");
      setErrorMessage("Chưa bật quyền micro. Bạn gõ tên đường hoặc chạm bản đồ nhé.");
    }
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = typedQuery.trim();
    if (cleaned.length < 2) {
      setErrorMessage("Hãy gõ tên đường hoặc bấm nút Nói chỗ bạn đang đứng.");
      return;
    }
    void runLocate({
      query: cleaned,
      mode: "typed",
      preserveContext: rejectedCandidates.length > 0 || needsClarification,
    });
  }

  function handleLandmarkNarrowing(choiceText: string, nhHint?: string) {
    const base = spokenStory.trim() || lastQuery.trim();
    const combined =
      nhHint && base && !base.toLowerCase().includes(nhHint.toLowerCase())
        ? `${base}, ${nhHint}`
        : choiceText;
    void runLocate({
      query: combined,
      neighborhood: nhHint,
      mode: spokenStory ? "story-chip" : "typed",
      preserveContext: true,
    });
  }

  const activeProposal = !confirmedCandidate ? candidates[proposalIndex] : undefined;
  const showDialog =
    isDialogOpen &&
    (phase === "locating" || Boolean(activeProposal) || (needsClarification && Boolean(assistantMessage)));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (showDialog) {
      if (!dialog.open) {
        try {
          dialog.showModal();
        } catch {
          // Ignore if already open or detached.
        }
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [showDialog]);

  return (
    <div className={vStyles.compactVoice}>
      <div className={vStyles.voiceStrip} data-recording={phase === "recording"}>
        <button
          type="button"
          className={vStyles.micBtn}
          aria-pressed={phase === "recording"}
          disabled={phase === "locating"}
          onClick={() => void toggleRecording()}
        >
          {phase === "recording" ? (
            <>
              <Square size={16} aria-hidden="true" />
              <span>Xong ({secondsLeft}s)</span>
            </>
          ) : phase === "locating" ? (
            <>
              <LoaderCircle className={styles.spinner} size={16} aria-hidden="true" />
              <span>Đang tìm…</span>
            </>
          ) : (
            <>
              <Mic size={17} aria-hidden="true" />
              <span>Nói vị trí</span>
            </>
          )}
        </button>

        <p className={vStyles.voiceDesc} role={phase !== "idle" ? "status" : undefined}>
          {phase === "recording"
            ? "Đang nghe… Kể chợ, cầu, ngã tư gần bạn rồi bấm Xong."
            : phase === "locating"
              ? "AI đang suy ra vị trí trên bản đồ…"
              : "Dùng mic miêu tả chợ, cầu, khu cũ — AI tự tìm hộ."}
        </p>

        <button
          type="button"
          className={vStyles.ttsToggle}
          aria-pressed={autoSpeak}
          onClick={() => {
            if (autoSpeak) stopSpeaking();
            setAutoSpeak((prev) => !prev);
          }}
          title={autoSpeak ? "Đang bật tự đọc câu hỏi" : "Đang tắt tự đọc câu hỏi"}
        >
          {autoSpeak ? <Volume2 size={15} aria-hidden="true" /> : <VolumeX size={15} aria-hidden="true" />}
          <span>{autoSpeak ? "Tự đọc" : "Tắt tiếng"}</span>
        </button>
      </div>

      <form className={vStyles.voiceForm} onSubmit={handleSearchSubmit}>
        <label htmlFor="report-address-search">Hoặc nhập tên đường / địa chỉ</label>
        <div className={vStyles.searchRow}>
          <input
            id="report-address-search"
            type="search"
            value={typedQuery}
            maxLength={240}
            disabled={phase === "recording" || phase === "locating"}
            onChange={(event) => {
              requestRef.current?.abort();
              setTypedQuery(event.target.value);
              setErrorMessage("");
            }}
            placeholder="Vd: 14 Cách Mạng Tháng Tám, Đặng Văn Trơn…"
          />
          <button
            className={portal.secondary}
            type="submit"
            disabled={phase === "recording" || phase === "locating"}
          >
            <Search size={17} aria-hidden="true" />
            <span>Tìm</span>
          </button>
        </div>
      </form>

      {errorMessage && (
        <p className={styles.gpsError} role="alert">
          {errorMessage}
        </p>
      )}

      {phase === "idle" && confirmedCandidate && (
        <div className={vStyles.confirmedBar} role="status">
          <div className={vStyles.confirmedText}>
            <CheckCircle2 size={20} aria-hidden="true" />
            <div>
              <strong>Đã chốt: {confirmedCandidate.label}</strong>
              <small>Ghim đã đặt trên bản đồ — bạn kéo nhẹ nếu cần chỉnh sát hơn.</small>
            </div>
          </div>
          <button
            type="button"
            className={vStyles.resetConfirmBtn}
              onClick={() => {
              stopSpeaking();
              setConfirmedCandidate(null);
              setCandidates([]);
              setRejectedCandidates([]);
              setFollowUpChoices([]);
              setReasoning("");
              setAssistantMessage("");
              setIsDialogOpen(false);
            }}
          >
            <RefreshCw size={15} aria-hidden="true" />
            <span>Đổi chỗ</span>
          </button>
        </div>
      )}

      {!isDialogOpen && !confirmedCandidate && (activeProposal || (needsClarification && assistantMessage)) && (
        <div className={vStyles.reopenBar} role="status">
          <span>
            {activeProposal
              ? `Đang có gợi ý: ${activeProposal.label}`
              : "AI đang chờ bạn chọn phương án hoặc nói thêm"}
          </span>
          <button type="button" className={vStyles.reopenBtn} onClick={() => setIsDialogOpen(true)}>
            Mở xác nhận
          </button>
        </div>
      )}

      <dialog
        ref={dialogRef}
        className={vStyles.nativeDialog}
        aria-labelledby="voice-ai-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          stopSpeaking();
          setIsDialogOpen(false);
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current && phase === "idle") {
            stopSpeaking();
            setIsDialogOpen(false);
          }
        }}
      >
        <div className={vStyles.modalCard}>
          <div className={vStyles.modalHeader}>
            <strong id="voice-ai-dialog-title">
              {phase === "locating"
                ? "AI đang tìm vị trí…"
                : activeProposal
                  ? "Có phải vị trí này không?"
                  : "Chọn phương án gần chỗ bạn"}
            </strong>
            <div className={vStyles.modalHeaderActions}>
              {phase === "idle" && assistantMessage && (
                <button
                  type="button"
                  className={vStyles.speakBtn}
                  onClick={() => speakVietnamese(assistantMessage)}
                  title="Đọc to câu hỏi"
                >
                  <Volume2 size={16} aria-hidden="true" />
                  <span>Nghe lại</span>
                </button>
              )}
              <button
                type="button"
                className={vStyles.closeModalBtn}
                aria-label="Đóng hộp thoại để xem bản đồ"
                onClick={() => {
                  stopSpeaking();
                  setIsDialogOpen(false);
                }}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          </div>

          {phase === "locating" ? (
            <div className={vStyles.modalLoading} role="status">
              <LoaderCircle className={styles.spinner} size={24} aria-hidden="true" />
              <span>Đang dò vị trí trên bản đồ Trấn Biên…</span>
            </div>
          ) : activeProposal ? (
            <div className={vStyles.modalBody}>
              {spokenStory && (
                <p className={vStyles.spokenQuote}>
                  Lời bạn: <span>“{spokenStory}”</span>
                </p>
              )}

              <div className={vStyles.proposedAddress}>
                <MapPin size={22} aria-hidden="true" />
                <div>
                  <strong>{activeProposal.label}</strong>
                  <small>{reasoning || activeProposal.hint}</small>
                </div>
              </div>

              <p className={vStyles.confirmQuestion}>
                {assistantMessage || "Có phải bạn muốn chọn vị trí này không?"}
              </p>

              <div className={vStyles.confirmActions}>
                <button type="button" className={vStyles.yesBtn} onClick={handleConfirmProposal}>
                  <Check size={18} aria-hidden="true" />
                  <span>Có, đúng chỗ này</span>
                </button>
                <button type="button" className={vStyles.noBtn} onClick={handleRejectProposal}>
                  <X size={18} aria-hidden="true" />
                  <span>Chưa đúng</span>
                </button>
              </div>
            </div>
          ) : (
            <div className={vStyles.modalBody}>
              {spokenStory && (
                <p className={vStyles.spokenQuote}>
                  Lời bạn: <span>“{spokenStory}”</span>
                </p>
              )}
              <p className={vStyles.clarifyQuestion}>{assistantMessage}</p>

              {followUpChoices.length > 0 && (
                <div className={vStyles.narrowingBlock}>
                  <small>Chọn một mốc quen gần chỗ bạn:</small>
                  <div className={vStyles.quickPills} role="group" aria-label="Mốc gợi ý gần đó">
                    {followUpChoices.map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        className={vStyles.quickPill}
                        onClick={() => handleLandmarkNarrowing(choice)}
                      >
                        {choice}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className={vStyles.narrowingBlock}>
                <small>Hoặc chọn khu phố:</small>
                <div className={vStyles.quickPills} role="group" aria-label="Hoặc chọn khu phố">
                  {NEIGHBORHOOD_OPTIONS.map((nh) => (
                    <button
                      key={nh}
                      type="button"
                      className={vStyles.quickPillSecondary}
                      onClick={() => handleLandmarkNarrowing(nh, nh)}
                    >
                      {nh}
                    </button>
                  ))}
                </div>
              </div>

              <div className={vStyles.confirmActions}>
                <button type="button" className={vStyles.noBtn} onClick={() => void toggleRecording()}>
                  <Mic size={17} aria-hidden="true" />
                  <span>Nói thêm chi tiết</span>
                </button>
                {lastQuery.trim().length >= 2 && (
                  <button
                    type="button"
                    className={vStyles.noBtn}
                    onClick={() =>
                      void runLocate({
                        query: lastQuery.trim(),
                        mode: spokenStory ? "story-chip" : "typed",
                        isRetry: true,
                        excluded: rejectedCandidates,
                      })
                    }
                  >
                    <RefreshCw size={16} aria-hidden="true" />
                    <span>Tìm điểm khác</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </dialog>
    </div>
  );
}
