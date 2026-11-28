"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Upload } from "lucide-react";
import portal from "@/app/home.module.css";
import styles from "./report.module.css";

function cameraErrorMessage(error: unknown) {
  const name = error instanceof Error ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Chưa được phép dùng camera. Hãy cho phép NaiSee dùng camera trong cài đặt trang web rồi thử lại.";
  }
  if (name === "NotFoundError") return "Không tìm thấy camera trên thiết bị này.";
  if (name === "NotReadableError") return "Camera có thể đang được ứng dụng khác sử dụng. Hãy đóng ứng dụng đó rồi thử lại.";
  return "Chưa mở được camera. Bạn có thể thử lại.";
}

export function ReportCamera({ onCapture, onChooseFile, onClose }: {
  onCapture: (photo: File) => void;
  onChooseFile: () => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let stream: MediaStream | undefined;
    const video = videoRef.current;

    async function openCamera() {
      try {
        if (!window.isSecureContext) {
          if (active) setError("Cần mở NaiSee bằng đường dẫn HTTPS để dùng camera.");
          return;
        }
        if (!navigator.mediaDevices?.getUserMedia || !video) {
          if (active) setError("Trình duyệt này chưa hỗ trợ mở camera.");
          return;
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        video.srcObject = stream;
        await video.play();
        if (active) setReady(true);
      } catch (error) {
        stream?.getTracks().forEach((track) => track.stop());
        if (active) setError(cameraErrorMessage(error));
      }
    }

    void openCamera();
    return () => {
      active = false;
      stream?.getTracks().forEach((track) => track.stop());
      if (video) video.srcObject = null;
    };
  }, [attempt]);

  function capture() {
    const video = videoRef.current;
    if (!video?.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) {
      setError("Chưa lưu được ảnh chụp. Bạn có thể chọn ảnh có sẵn.");
      return;
    }
    setCapturing(true);
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (videoRef.current !== video) return;
      setCapturing(false);
      if (blob) onCapture(new File([blob], "anh-hien-truong.jpg", { type: "image/jpeg" }));
      else setError("Chưa lưu được ảnh chụp. Bạn có thể thử lại.");
    }, "image/jpeg", 0.9);
  }

  return (
    <div className={styles.camera}>
      <video ref={videoRef} autoPlay muted playsInline hidden={!ready} aria-label="Hình ảnh trực tiếp từ camera" />
      {error ? <p className={styles.gpsError} role="alert">{error}</p> : !ready && (
        <p role="status">Đang mở camera. Nếu trình duyệt hỏi, hãy chọn Cho phép.</p>
      )}
      <div className={styles.photoActions}>
        {ready ? (
          <button type="button" className={portal.primary} onClick={capture} disabled={capturing}>
            <Camera size={19} aria-hidden="true" /> {capturing ? "Đang lưu ảnh…" : "Chụp ảnh"}
          </button>
        ) : error && (
          <button type="button" className={portal.secondary} onClick={() => {
            setError("");
            setAttempt((previous) => previous + 1);
          }}>Thử mở lại camera</button>
        )}
        <button type="button" className={portal.secondary} onClick={onChooseFile}>
          <Upload size={18} aria-hidden="true" /> Chọn ảnh có sẵn
        </button>
        <button type="button" className={styles.draftLink} onClick={onClose}>Đóng camera</button>
      </div>
    </div>
  );
}
