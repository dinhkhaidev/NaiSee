"use client";

import React, { useCallback, useMemo, useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Send,
  WifiOff,
  ChevronRight,
  Info,
  Upload,
  Compass,
  Flame,
  Pencil,
  Sparkles,
  LoaderCircle,
  Trash2,
  Route,
  Waves,
  Lightbulb,
  Ellipsis,
  Check,
} from "lucide-react";
import { useSimulatedOtp } from "@/hooks/use-simulated-otp";
import { toBackendCategory } from "@/lib/api/domain.adapter";
import { mapPublicIssueToIncident } from "@/lib/api/issue.adapter";
import { incidentStore, CATEGORY_LABELS, isOpenForEvidence } from "@/lib/incident-store";
import { isPublicIncident } from "@/lib/public-incidents";
import {
  INCIDENT_CATEGORIES,
  type IncidentCategory,
  type Incident,
  type IncidentImageSuggestion,
} from "@/types/incident";
import { useAuth } from "@/lib/auth-context";
import { MAX_REPORT_PHOTO_BYTES, prepareReportPhoto } from "@/lib/report-photo";
import { getAdditionalSupportCount } from "@/lib/report-progress";
import { issuesService } from "@/services/issues.service";
import { masterDataService, type WardDto } from "@/services/master-data.service";
import { mediaService } from "@/services/media.service";
import portal from "@/app/home.module.css";
import styles from "../new/report.module.css";
import vStyles from "./voice.module.css";
import { ReportCamera } from "../new/ReportCamera";
import { ReportDictation } from "../new/ReportDictation";
import { ReportLocationVoiceBox } from "./ReportLocationVoiceBox";

const ReportLocationMap = dynamic(
  () => import("@/components/map/ReportLocationMap").then(({ ReportLocationMap }) => ReportLocationMap),
  { ssr: false, loading: () => <p className="py-4" role="status">Đang tải bản đồ…</p> },
);

const sampleAddress = "Số 14 Cách Mạng Tháng Tám, KP2, Phường Trấn Biên";
type ReportIntent = { kind: "report" } | { kind: "support" | "supplement"; incident: Incident };
type Address = { address: string; lat: number; lng: number; neighborhood?: string };
type Match = { incident: Incident; distanceMeters: number };
type MatchDecision = { key: string } & ({ incidentId: string } | { incidentId: null; reviewedIds: string[] });

const categoryOptions = [
  { value: "waste", label: "Rác thải", Icon: Trash2 },
  { value: "road", label: "Đường hư hỏng", Icon: Route },
  { value: "flooding", label: "Ngập nước", Icon: Waves },
  { value: "streetlight", label: "Đèn đường", Icon: Lightbulb },
  { value: "other", label: "Vấn đề khác", Icon: Ellipsis },
] as const;

const photoWarnings: Record<string, string> = {
  document: "Ảnh này có vẻ là tài liệu. Bạn có chọn nhầm ảnh không? Nếu đây là bằng chứng, bạn vẫn có thể tiếp tục.",
  blurry: "Bạn vẫn có thể dùng ảnh này. Nếu an toàn và thuận tiện, bạn có thể chọn ảnh rõ hơn.",
  unrelated: "NaiSee chưa gợi ý được loại sự cố từ ảnh này. Nếu đây là ảnh bằng chứng, bạn vẫn có thể dùng.",
  insufficient: "NaiSee chưa thấy đủ chi tiết để gợi ý loại sự cố. Bạn vẫn có thể dùng ảnh này và tự chọn loại.",
};
const sampleDocument = "/report-previews/demo-document.jpg";

async function reverseGeocodePoint(lat: number, lng: number, signal: AbortSignal): Promise<Address[]> {
  const response = await fetch("/api/reports/geocode", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lat, lng }),
    signal,
  });
  if (!response.ok) throw new Error("Geocoder unavailable");
  return response.json();
}

const SAMPLE_PHOTOS = [
  { url: "/report-previews/waste-roadside.jpg", name: "Rác ven đường" },
  { url: "/report-previews/waste-bin.jpg", name: "Thùng rác" },
  { url: "/report-previews/flooding.jpg", name: "Đường ngập" },
  { url: "/report-previews/pothole.jpg", name: "Ổ gà" },
];

type ImageAnalysis =
  | { status: "idle" }
  | { status: "scanning"; slow?: boolean }
  | { status: "unavailable"; reason?: "offline" | "timeout" | "busy" }
  | { status: "unclear"; reason: string }
  | { status: "suggested"; suggestion: IncidentImageSuggestion; content: ReportContent; reason?: "blurry" };
type ReportContent = { title: string; description: string };
const emptyContent: ReportContent = { title: "", description: "" };

function normalizeVietnamPhone(phone: string): string {
  const cleaned = phone.replace(/\s+/g, "").replace(/-/g, "");
  return cleaned.startsWith("+84") ? "0" + cleaned.slice(3) : cleaned;
}

function isValidVietnamPhone(phone: string): boolean {
  return /^(03|05|07|08|09)\d{8}$/.test(normalizeVietnamPhone(phone));
}

export default function VoiceLocationReportPage() {
  const router = useRouter();
  const {
    role,
    user,
    isAuthenticated,
    guestSessionId,
    isLargeTextMode,
    toggleLargeTextMode,
    isAuthReady,
    verifiedCitizenPhone,
    loginWithPhone,
    authError,
  } = useAuth();
  const otpFlow = useSimulatedOtp();
  const [isDemo, setIsDemo] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const matchHeading = useRef<HTMLHeadingElement>(null);
  const lastStep = useRef<1 | 2 | 3>(1);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [chosenCategory, setChosenCategory] = useState<IncidentCategory | "">("");
  const [manualContent, setManualContent] = useState<ReportContent>(emptyContent);
  const [editedSuggestion, setEditedSuggestion] = useState<ReportContent | null>(null);
  const [contentMode, setContentMode] = useState<"preview" | "edit-suggestion" | "manual">("preview");
  const [selectedPhotoUrl, setSelectedPhotoUrl] = useState<string>("");
  const [selectedSample, setSelectedSample] = useState<string>("");
  const [pendingPhotoFile, setPendingPhotoFile] = useState<File | null>(null);
  const [uploadedCloudinaryUrl, setUploadedCloudinaryUrl] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [showSamplePhotos, setShowSamplePhotos] = useState(false);
  const [contactPhone, setContactPhone] = useState(() => verifiedCitizenPhone ?? "");

  const [wards, setWards] = useState<WardDto[]>([]);
  const [selectedWardPublicId, setSelectedWardPublicId] = useState<string>("");
  const [wardDetectStatus, setWardDetectStatus] = useState<"idle" | "resolved" | "outside">("idle");
  const [nearbyCandidates, setNearbyCandidates] = useState<{ incident: Incident; distanceMeters: number }[]>([]);
  const [isCheckingDuplicates, setIsCheckingDuplicates] = useState(false);
  const [myIssueCodes, setMyIssueCodes] = useState<string[]>([]);

  const [landmark, setLandmark] = useState("");
  const [chosenAddress, setChosenAddress] = useState<{ address: string; neighborhood: string } | null>(null);
  const [reverseLoading, setReverseLoading] = useState(false);
  const reverseRequest = useRef<AbortController | null>(null);

  const [locationConfirmed, setLocationConfirmed] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [lat, setLat] = useState(10.9578);
  const [lng, setLng] = useState(106.8431);
  const [locationSource, setLocationSource] = useState<"unset" | "sample" | "map" | "gps">("unset");
  const [locationError, setLocationError] = useState("");
  const [gpsError, setGpsError] = useState("");
  const gpsRequest = useRef(0);
  const gpsTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const [imageAnalysis, setImageAnalysis] = useState<ImageAnalysis>({ status: "idle" });
  const [isPreparingPhoto, setIsPreparingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const photoRequest = useRef<AbortController | null>(null);
  const photoJpeg = useRef<Blob | null>(null);

  const selectedWardObj = useMemo(
    () => wards.find((w) => w.publicId === selectedWardPublicId) ?? null,
    [wards, selectedWardPublicId],
  );

  const imageSuggestion = imageAnalysis.status === "suggested" ? imageAnalysis.suggestion : undefined;
  const category = chosenCategory || imageSuggestion?.category || "";
  const suggestedContent =
    imageAnalysis.status === "suggested" &&
    imageAnalysis.suggestion.category === category &&
    imageAnalysis.content.title
      ? editedSuggestion ?? imageAnalysis.content
      : null;
  const { title, description } = contentMode === "manual" ? manualContent : suggestedContent ?? manualContent;
  const analysisHeadline = imageSuggestion
    ? "Đã có gợi ý từ ảnh"
    : {
        idle: "",
        scanning: "Đang nhận diện sự cố…",
        unclear: "Ảnh chưa thể hiện rõ sự cố",
        unavailable: "Chưa thể phân tích ảnh lúc này",
        suggested: "",
      }[imageAnalysis.status];
  const reviewAddress = chosenAddress?.address.replace(/(?:\s+\d{5,6})?,\s*(?:Việt Nam|Vietnam)$/iu, "");

  const myReportCodes = useMemo(() => {
    return new Set([...incidentStore.getMyReportCodes(), ...myIssueCodes]);
  }, [myIssueCodes]);

  const [matchDecision, setMatchDecision] = useState<MatchDecision | null>(null);
  const nearbyDuplicates = useMemo(() => {
    if (step === 1 || !selectedPhotoUrl || !category || locationSource === "unset") return [];
    const sameCategory = nearbyCandidates.filter(({ incident }) => incident.category === category);
    if (sameCategory.length > 0) return sameCategory;
    try {
      return incidentStore
        .findNearbyDuplicates(lat, lng, 50, guestSessionId)
        .filter(({ incident }) => incident.category === category);
    } catch {
      return [];
    }
  }, [nearbyCandidates, step, selectedPhotoUrl, category, locationSource, lat, lng, guestSessionId]);

  const matchKey = `${lat}:${lng}:${category}`;
  const currentDecision = matchDecision?.key === matchKey ? matchDecision : null;
  const selectedMatch = nearbyDuplicates.find(({ incident }) => incident.id === currentDecision?.incidentId);
  const selectedSupportCount = getAdditionalSupportCount(selectedMatch?.incident.confirmationsCount ?? 0);
  const selectedIsSupplement = Boolean(selectedMatch && myReportCodes.has(selectedMatch.incident.code));
  const lostMatch = Boolean(currentDecision?.incidentId && !selectedMatch);
  const reviewedIds = currentDecision?.incidentId === null ? currentDecision.reviewedIds : [];
  const choseDifferent =
    currentDecision?.incidentId === null && nearbyDuplicates.every(({ incident }) => reviewedIds.includes(incident.id));
  const showMatches = nearbyDuplicates.length > 0 && !selectedMatch && !choseDifferent;

  const [isOffline, setIsOffline] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [phoneDeliveryError, setPhoneDeliveryError] = useState("");
  const [verification, setVerification] = useState<ReportIntent | null>(null);
  const [showOtp, setShowOtp] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [supportNote, setSupportNote] = useState("");
  const actionInProgress = useRef(false);
  const otpInput = useRef<HTMLInputElement>(null);
  const phoneInput = useRef<HTMLInputElement>(null);
  const editedPhone = useRef(false);

  const canCitizenSubmit = isAuthenticated && (role === "citizen" || role === "volunteer");
  const effectivePhone = editedPhone.current
    ? contactPhone
    : verifiedCitizenPhone || (canCitizenSubmit ? user.phone : "") || contactPhone;
  const phoneIsVerified = Boolean(
    (canCitizenSubmit && user.phone) ||
      (verifiedCitizenPhone && normalizeVietnamPhone(verifiedCitizenPhone) === normalizeVietnamPhone(effectivePhone)),
  );

  useEffect(
    () => () => {
      photoRequest.current?.abort();
      reverseRequest.current?.abort();
    },
    [],
  );

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setIsDemo(new URLSearchParams(window.location.search).get("demo") === "1");
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!isAuthReady || !isAuthenticated) return;
    let active = true;
    void issuesService.getMine({ page: 1, limit: 50 }).then((res) => {
      if (active && res.success) {
        setMyIssueCodes(res.data.map((item) => item.code));
      }
    });
    return () => {
      active = false;
    };
  }, [isAuthReady, isAuthenticated]);

  useEffect(() => {
    let active = true;
    void masterDataService.getWards({ includeBoundary: true }).then((res) => {
      if (active && res.success) {
        setWards(res.data);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (lastStep.current === step) return;
    lastStep.current = step;
    const heading = stepHeading.current;
    if (!heading) return;
    heading.focus({ preventScroll: true });
    const { top, bottom } = heading.getBoundingClientRect();
    if (top < 16 || top > window.innerHeight * 0.38 || bottom > window.innerHeight - 32) {
      heading.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, [step]);

  const stopGps = useCallback(() => {
    clearTimeout(gpsTimer.current);
    gpsRequest.current += 1;
    setIsLocating(false);
  }, []);

  const fetchNearbyDuplicates = useCallback(async (nextLat: number, nextLng: number) => {
    setIsCheckingDuplicates(true);
    try {
      const res = await issuesService.getNearby({
        lat: nextLat,
        lng: nextLng,
        radiusMeters: 150,
        forDuplicateCheck: true,
        limit: 10,
      });
      if (res.success) {
        setNearbyCandidates(
          res.data
            .filter((item) => item.status !== "RESOLVED" && item.status !== "REJECTED")
            .map((item) => ({
              incident: mapPublicIssueToIncident(item),
              distanceMeters: item.distanceMeters,
            })),
        );
      }
    } finally {
      setIsCheckingDuplicates(false);
    }
  }, []);

  const resolveWardFromCoords = useCallback(async (nextLat: number, nextLng: number) => {
    const res = await masterDataService.resolveWard(nextLat, nextLng);
    if (!res.success) return;
    if (res.data.inServiceArea && res.data.ward) {
      setSelectedWardPublicId(res.data.ward.publicId);
      setWardDetectStatus("resolved");
    } else {
      setWardDetectStatus("outside");
    }
  }, []);

  const selectLocation = useCallback(
    (
      nextLat: number,
      nextLng: number,
      source: "map" | "gps" | "sample" = "map",
      result?: Address,
    ) => {
      reverseRequest.current?.abort();
      stopGps();
      setLat(nextLat);
      setLng(nextLng);
      setLocationSource(source);
      setGpsError("");
      setLocationConfirmed(false);
      setLocationError("");
      setMatchDecision(null);
      setVerification(null);
      setSubmitError("");
      setChosenAddress(result ? { address: result.address, neighborhood: result.neighborhood ?? "" } : null);
      setReverseLoading(false);
      if (!isOffline && navigator.onLine) {
        void fetchNearbyDuplicates(nextLat, nextLng);
        void resolveWardFromCoords(nextLat, nextLng);
      }
      if (result) return;

      const request = new AbortController();
      reverseRequest.current = request;
      setReverseLoading(true);
      void reverseGeocodePoint(nextLat, nextLng, request.signal)
        .then(([address]) => {
          if (!request.signal.aborted && address) {
            setChosenAddress({ address: address.address, neighborhood: address.neighborhood ?? "" });
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!request.signal.aborted) setReverseLoading(false);
        });
    },
    [fetchNearbyDuplicates, isOffline, resolveWardFromCoords, stopGps],
  );

  function resetPhotoDraft() {
    const selectedIssue =
      matchDecision?.incidentId
        ? nearbyCandidates.find((m) => m.incident.id === matchDecision.incidentId)?.incident
        : undefined;
    const keepSupplement = selectedIssue && isOpenForEvidence(selectedIssue) && myReportCodes.has(selectedIssue.code);
    photoJpeg.current = null;
    setUploadedCloudinaryUrl(null);
    setPendingPhotoFile(null);
    setSelectedPhotoUrl("");
    setSelectedSample("");
    setPhotoError("");
    setSubmitError("");
    setVerification(null);
    if (!keepSupplement) {
      setMatchDecision(null);
      setSupportNote("");
    }
    setEditedSuggestion(null);
    if (contentMode !== "manual") setContentMode("preview");
    setImageAnalysis({ status: "idle" });
  }

  async function analyzePhoto(jpeg: Blob, signal: AbortSignal) {
    if (isOffline || !navigator.onLine) {
      setImageAnalysis({ status: "unavailable", reason: "offline" });
      return;
    }
    setImageAnalysis({ status: "scanning" });
    const feedbackTimer = setTimeout(() => {
      if (!signal.aborted) {
        setImageAnalysis((analysis) => (analysis.status === "scanning" ? { status: "scanning", slow: true } : analysis));
      }
    }, 2_000);
    const timeout = AbortSignal.timeout(10_000);
    try {
      const response = await fetch("/api/reports/classify-image", {
        method: "POST",
        headers: { "Content-Type": "image/jpeg" },
        body: jpeg,
        signal: AbortSignal.any([signal, timeout]),
      });
      if (signal.aborted) return;
      if (response.status === 504) {
        setImageAnalysis({ status: "unavailable", reason: "timeout" });
        return;
      }
      if (response.status === 429) {
        setImageAnalysis({ status: "unavailable", reason: "busy" });
        return;
      }
      if (response.status === 503) {
        const { error } = await response.json();
        if (!signal.aborted) {
          setImageAnalysis({ status: "unavailable", reason: error === "provider_busy" ? "busy" : undefined });
        }
        return;
      }
      if (!response.ok) throw new Error("Classification unavailable");
      const { category: suggestedCategory, model, title: suggestedTitle, description: suggestedDescription, reason } =
        await response.json();
      if (signal.aborted) return;
      if (suggestedCategory === null) {
        setImageAnalysis({ status: "unclear", reason: typeof reason === "string" ? reason : "insufficient" });
      } else if (INCIDENT_CATEGORIES.includes(suggestedCategory) && typeof model === "string") {
        setImageAnalysis({
          status: "suggested",
          suggestion: { category: suggestedCategory, model },
          reason: reason === "blurry" ? reason : undefined,
          content: {
            title: typeof suggestedTitle === "string" ? suggestedTitle : "",
            description: typeof suggestedDescription === "string" ? suggestedDescription : "",
          },
        });
      } else {
        setImageAnalysis({ status: "unavailable" });
      }
    } catch {
      if (!signal.aborted) setImageAnalysis({ status: "unavailable", reason: timeout.aborted ? "timeout" : undefined });
    } finally {
      clearTimeout(feedbackTimer);
    }
  }

  async function selectPhoto(source: File | string) {
    setCameraOpen(false);
    photoRequest.current?.abort();
    const request = new AbortController();
    photoRequest.current = request;
    const { signal } = request;
    setPhotoError("");
    setIsPreparingPhoto(true);

    let jpeg: Blob;
    try {
      let file: Blob;
      if (typeof source === "string") {
        const response = await fetch(source, { signal });
        if (!response.ok) throw new Error("Sample unavailable");
        file = await response.blob();
      } else {
        file = source;
      }
      if (!file.type.startsWith("image/")) throw new Error("Unsupported file type");
      if (file.size > MAX_REPORT_PHOTO_BYTES) {
        if (!signal.aborted) {
          setPhotoError("Ảnh vượt quá 10 MB. Hãy chọn ảnh nhỏ hơn.");
          setImageAnalysis((previous) => (previous.status === "scanning" ? { status: "unavailable" } : previous));
        }
        return;
      }
      const photo = await prepareReportPhoto(file);
      jpeg =
        typeof source === "string" && file.type === "image/jpeg" && file.size <= 2 * 1024 * 1024 ? file : photo.jpeg;
      if (signal.aborted) return;
      const fileName =
        typeof source === "string" ? source.split("/").pop() || "voice-sample.jpg" : source.name || "voice-report.jpg";
      resetPhotoDraft();
      photoJpeg.current = jpeg;
      setPendingPhotoFile(new File([jpeg], fileName, { type: "image/jpeg" }));
      setSelectedSample(typeof source === "string" ? source : "");
      setSelectedPhotoUrl(photo.dataUrl);
    } catch {
      if (!signal.aborted) {
        setPhotoError("Không đọc được ảnh. Hãy chọn một ảnh khác.");
        setImageAnalysis((previous) => (previous.status === "scanning" ? { status: "unavailable" } : previous));
      }
      return;
    } finally {
      if (!signal.aborted) setIsPreparingPhoto(false);
    }

    await analyzePhoto(jpeg, signal);
  }

  function retryPhotoAnalysis() {
    if (!photoJpeg.current || isPreparingPhoto || imageAnalysis.status === "scanning") return;
    photoRequest.current?.abort();
    const request = new AbortController();
    photoRequest.current = request;
    void analyzePhoto(photoJpeg.current, request.signal);
  }

  function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void selectPhoto(file);
  }

  function continueToLocation() {
    if (locationSource === "unset") {
      const code = new URLSearchParams(window.location.search).get("issue");
      const issue = code ? incidentStore.getIncidentById(code) : undefined;
      if (issue && isPublicIncident(issue) && isOpenForEvidence(issue)) {
        selectLocation(issue.lat, issue.lng, "map", issue);
        setChosenCategory(issue.category);
      }
    }
    setStep(2);
  }

  const handleGetGps = useCallback(() => {
    clearTimeout(gpsTimer.current);
    const request = ++gpsRequest.current;
    const fallback = "Bạn vẫn có thể kể vị trí hoặc chạm trực tiếp lên bản đồ.";
    const fail = (message: string) => {
      if (request !== gpsRequest.current) return;
      stopGps();
      setGpsError(`${message} ${fallback}`);
    };

    if (!window.isSecureContext) {
      fail("Trình duyệt cần kết nối HTTPS để lấy vị trí.");
      return;
    }
    if (!navigator.geolocation) {
      fail("Trình duyệt này chưa hỗ trợ lấy vị trí.");
      return;
    }

    const timeoutMessage = "Chờ vị trí quá lâu. Nếu trình duyệt đang hỏi quyền truy cập vị trí, hãy chọn Cho phép rồi thử lại.";
    setGpsError("");
    setLocationError("");
    setIsLocating(true);
    gpsTimer.current = setTimeout(() => fail(timeoutMessage), 15000);
    try {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (request === gpsRequest.current) selectLocation(coords.latitude, coords.longitude, "gps");
        },
        (error) => {
          switch (error.code) {
            case error.PERMISSION_DENIED:
              fail("Chưa được phép lấy vị trí. Hãy cho phép NaiSee truy cập Vị trí trong cài đặt trang web.");
              break;
            case error.POSITION_UNAVAILABLE:
              fail("Thiết bị chưa xác định được vị trí.");
              break;
            case error.TIMEOUT:
              fail(timeoutMessage);
              break;
            default:
              fail("Chưa lấy được vị trí.");
          }
        },
        { timeout: 10000 },
      );
    } catch {
      fail("Trình duyệt chưa thể lấy vị trí.");
    }
  }, [selectLocation, stopGps]);

  useEffect(() => {
    if (step === 2) return stopGps;
  }, [step, stopGps]);

  const updateContent = (field: keyof ReportContent, value: string, append = false) => {
    const apply = (previous: ReportContent) => {
      const next = append ? [previous[field], value].filter(Boolean).join(" ") : value;
      return { ...previous, [field]: field === "title" ? next.slice(0, 150) : next };
    };
    if (contentMode === "edit-suggestion" && suggestedContent) {
      setEditedSuggestion((previous) => apply(previous ?? suggestedContent));
    } else {
      setContentMode("manual");
      setManualContent(apply);
    }
  };

  const commit = async (intent: ReportIntent) => {
    const reportAddress = [chosenAddress?.address, landmark.trim()].filter(Boolean).join(" · ");
    setIsSubmitting(true);

    const ensureUploadedUrl = async (): Promise<string | null> => {
      if (uploadedCloudinaryUrl) return uploadedCloudinaryUrl;
      if (!pendingPhotoFile) return null;
      const uploadRes = await mediaService.upload(pendingPhotoFile, "BEFORE");
      if (!uploadRes.success) {
        setSubmitError(`Chưa tải được ảnh lên máy chủ: ${uploadRes.error.message}`);
        return null;
      }
      setUploadedCloudinaryUrl(uploadRes.data.url);
      return uploadRes.data.url;
    };

    if (intent.kind === "support") {
      try {
        const imageUrl = !isOffline && navigator.onLine ? await ensureUploadedUrl() : null;
        if (!isOffline && navigator.onLine && pendingPhotoFile && !imageUrl) {
          actionInProgress.current = false;
          setIsSubmitting(false);
          return;
        }
        const res = await issuesService.meToo(intent.incident.code || intent.incident.id, {
          description: description.trim() || "Tôi cũng gặp sự cố này tại cùng khu vực.",
          latitude: lat,
          longitude: lng,
          addressText: reportAddress || intent.incident.address,
          ...(imageUrl ? { imageUrls: [imageUrl] } : {}),
        });
        if (!res.success) {
          actionInProgress.current = false;
          setIsSubmitting(false);
          setSubmitError(
            res.error.code === "CONFLICT"
              ? `${res.error.message} Bạn có thể mở mục 'Phản ánh của tôi' để theo dõi.`
              : res.error.message,
          );
          return;
        }
        router.replace(`/report/success/${res.data.code}?kind=support`);
      } catch {
        actionInProgress.current = false;
        setIsSubmitting(false);
        setSubmitError("Không thể ghi nhận 'Tôi cũng gặp'. Hãy thử lại.");
      }
      return;
    }

    if (intent.kind === "supplement") {
      try {
        const imageUrl = !isOffline && navigator.onLine ? await ensureUploadedUrl() : null;
        if (!isOffline && navigator.onLine && pendingPhotoFile && !imageUrl) {
          actionInProgress.current = false;
          setIsSubmitting(false);
          return;
        }
        const noteText = supportNote.trim() || "Bổ sung ảnh hiện trường";
        const res =
          intent.incident.stage === "needs_information"
            ? await issuesService.supplement(
                intent.incident.code || intent.incident.id,
                noteText,
                imageUrl ? [imageUrl] : undefined,
              )
            : await issuesService.addEvidence(intent.incident.code || intent.incident.id, {
                imageUrls: imageUrl ? [imageUrl] : [],
                note: supportNote.trim() || undefined,
                latitude: lat,
                longitude: lng,
                addressText: reportAddress || undefined,
              });
        if (!res.success) {
          actionInProgress.current = false;
          setIsSubmitting(false);
          setSubmitError(res.error.message);
          return;
        }
        router.replace(`/report/success/${res.data.code}?kind=supplement`);
      } catch {
        actionInProgress.current = false;
        setIsSubmitting(false);
        setSubmitError("Không thể gửi ảnh bổ sung. Hãy thử lại.");
      }
      return;
    }

    if (!category || !selectedPhotoUrl || locationSource === "unset") {
      actionInProgress.current = false;
      setIsSubmitting(false);
      setSubmitError("Hãy chọn ảnh, xác nhận vị trí và chọn loại sự cố trước khi gửi.");
      return;
    }
    const hasNewMatch = nearbyDuplicates.some(
      ({ incident }) => incident.category === category && !reviewedIds.includes(incident.id),
    );
    if (hasNewMatch) {
      actionInProgress.current = false;
      setIsSubmitting(false);
      setMatchDecision(null);
      setSubmitError("Có phản ánh tương tự gần đây. Hãy kiểm tra trước khi gửi mới.");
      return;
    }

    const address = reportAddress || "Vị trí đã chọn trên bản đồ";
    const neighborhood = selectedWardObj?.name || chosenAddress?.neighborhood || "";
    const reportTitle = title.trim() || CATEGORY_LABELS[category];

    if (isOffline) {
      incidentStore.addToOfflineQueue({
        title: reportTitle,
        description,
        category,
        severity: "medium",
        lat,
        lng,
        address,
        neighborhood,
        imageDataUri: selectedPhotoUrl,
        imageSuggestion,
      });
      setIsSubmitting(false);
      router.push("/my-reports?offline=true");
      return;
    }

    try {
      const imageUrl = await ensureUploadedUrl();
      if (!imageUrl) {
        actionInProgress.current = false;
        setIsSubmitting(false);
        if (!pendingPhotoFile) {
          setSubmitError("Thiếu tệp ảnh hiện trường. Vui lòng chọn lại ảnh ở bước 1.");
        }
        return;
      }

      const createRes = await issuesService.create({
        categoryCode: toBackendCategory(category),
        title: reportTitle,
        description: description.trim() || undefined,
        latitude: lat,
        longitude: lng,
        addressText: address,
        ...(selectedWardObj
          ? { wardPublicId: selectedWardObj.publicId, ward: selectedWardObj.name }
          : neighborhood
            ? { ward: neighborhood }
            : {}),
        imageUrls: [imageUrl],
        ...(imageSuggestion ? { aiSuggestedCategoryCode: toBackendCategory(imageSuggestion.category) } : {}),
      });

      if (!createRes.success) {
        actionInProgress.current = false;
        setIsSubmitting(false);
        setSubmitError(createRes.error.message);
        return;
      }

      incidentStore.addCodeToMyReports(createRes.data.code);
      router.push(`/report/success/${createRes.data.code}`);
    } catch {
      actionInProgress.current = false;
      setIsSubmitting(false);
      setSubmitError("Chưa gửi được phản ánh lên máy chủ. Hãy thử lại.");
    }
  };

  const beginAction = (intent: ReportIntent, options?: { skipLocationCheck?: boolean }) => {
    if (!isAuthReady || actionInProgress.current || verification) return;
    setSubmitError("");
    if (!locationConfirmed && !options?.skipLocationCheck) {
      setLocationError("Hãy đặt ghim ở nơi xảy ra sự cố.");
      setStep(2);
      return;
    }
    setStep(3);
    if (intent.kind !== "report") setMatchDecision({ key: matchKey, incidentId: intent.incident.id });
    if (intent.kind === "report" && showMatches) {
      setSubmitError("Hãy kiểm tra phản ánh tương tự trước khi gửi mới.");
      return;
    }
    if (intent.kind === "report" && (!selectedPhotoUrl || !category)) {
      setSubmitError(!selectedPhotoUrl ? "Hãy chọn ảnh hiện trường ở bước 1." : "Hãy chọn loại sự cố.");
      if (selectedPhotoUrl) requestAnimationFrame(() => document.getElementById("report-category")?.focus());
      return;
    }
    setPhoneError(null);
    setPhoneDeliveryError("");
    if (phoneIsVerified) {
      actionInProgress.current = true;
      void commit(intent);
    } else {
      otpFlow.resetOtp();
      setShowOtp(false);
      setVerification(intent);
      requestAnimationFrame(() => phoneInput.current?.focus());
    }
  };

  async function confirmVerification(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!verification || actionInProgress.current) return;
    if (!showOtp) {
      if (!isValidVietnamPhone(effectivePhone)) {
        setPhoneError("Nhập số điện thoại Việt Nam hợp lệ để tiếp tục.");
        phoneInput.current?.focus();
        return;
      }
      setPhoneError(null);
      setPhoneDeliveryError("");
      otpFlow.requestOtp(normalizeVietnamPhone(effectivePhone));
      setShowOtp(true);
      requestAnimationFrame(() => otpInput.current?.focus());
      return;
    }
    if (!otpFlow.validateEnteredOtp()) {
      return;
    }
    actionInProgress.current = true;
    setIsVerifying(true);
    try {
      const profile = await loginWithPhone(normalizeVietnamPhone(effectivePhone));
      if (!profile) {
        otpFlow.setOtpError(authError || "Chưa xác thực được số điện thoại.");
        actionInProgress.current = false;
        return;
      }
      await commit(verification);
      otpFlow.resetOtp();
      setShowOtp(false);
      setVerification(null);
    } catch {
      actionInProgress.current = false;
      setIsSubmitting(false);
      otpFlow.setOtpError("Chưa hoàn tất thao tác. Hãy thử lại.");
    } finally {
      setIsVerifying(false);
    }
  }

  const candidateOnMap = selectedMatch ?? (showMatches ? nearbyDuplicates[0] : undefined);
  const photoWarningReason =
    imageAnalysis.status === "unclear" || imageAnalysis.status === "suggested" ? imageAnalysis.reason : undefined;
  const photoShowsFire = photoWarningReason === "fire";
  const shouldSuggestChangingPhoto = photoWarningReason === "document" || photoWarningReason === "unrelated";
  const photoWarning = photoShowsFire ? (
    <aside className={styles.photoWarning} data-compact={step !== 1} role="alert">
      <Flame size={21} aria-hidden="true" />
      <div>
        <strong>Ảnh có dấu hiệu cháy</strong>
        <p>Nếu đám cháy đang xảy ra, hãy gọi 114 ngay từ nơi an toàn.</p>
        <a className={portal.primary} href="tel:114">
          Gọi 114
        </a>
      </div>
    </aside>
  ) : (
    photoWarningReason && (
      <aside className={styles.photoWarning} data-compact={step !== 1} role="status">
        <AlertCircle size={21} aria-hidden="true" />
        <div>
          <strong>{photoWarningReason === "blurry" ? "Ảnh hơi mờ" : "Ảnh chưa thể hiện rõ sự cố"}</strong>
          <p>
            {step === 3 && photoWarningReason === "document"
              ? "Ảnh có vẻ là tài liệu nên chưa có gợi ý nội dung. Bạn vẫn có thể dùng ảnh này làm bằng chứng, chọn loại sự cố và tự viết phản ánh."
              : photoWarnings[photoWarningReason] ?? photoWarnings.insufficient}
          </p>
          {step !== 3 && (
            <button
              type="button"
              className={step === 1 && shouldSuggestChangingPhoto ? portal.primary : styles.draftLink}
              onClick={() => {
                if (step === 1) fileInputRef.current?.click();
                else setStep(1);
              }}
            >
              {step === 1 ? "Chọn ảnh khác" : "Xem lại ảnh"}
            </button>
          )}
        </div>
      </aside>
    )
  );

  const clearMatchChoice = () => {
    setMatchDecision(null);
    setSubmitError("");
  };

  function chooseCategory(value: IncidentCategory) {
    setChosenCategory(value);
    if (value !== category) {
      clearMatchChoice();
      if (contentMode === "edit-suggestion") setContentMode("preview");
    } else {
      setSubmitError("");
    }
  }

  const sameIssueSummary = selectedMatch && (
    <section className={styles.issueSummary} aria-label="Phản ánh bạn chọn ghi nhận chung">
      <div>
        <CheckCircle2 size={20} aria-hidden="true" />
        <strong>
          {selectedIsSupplement ? "Bổ sung ảnh cho hồ sơ" : "Cùng ghi nhận phản ánh"} {selectedMatch.incident.code}
        </strong>
      </div>
      <p>{selectedMatch.incident.title}</p>
      <p>
        {selectedMatch.incident.statusLabel}
        {selectedSupportCount > 0 && ` · ${selectedSupportCount} người cũng gặp sự cố này`}
      </p>
      <button
        type="button"
        className={styles.draftLink}
        onClick={() => {
          clearMatchChoice();
          requestAnimationFrame(() => stepHeading.current?.focus());
        }}
      >
        Đổi lựa chọn
      </button>
    </section>
  );

  function continueWithNewReport() {
    setMatchDecision({ key: matchKey, incidentId: null, reviewedIds: nearbyDuplicates.map(({ incident }) => incident.id) });
    setLocationConfirmed(true);
    setLocationError("");
    setSubmitError("");
    if (step === 2) {
      setStep(3);
    } else {
      requestAnimationFrame(() => stepHeading.current?.focus());
    }
  }

  function renderMatch({ incident, distanceMeters }: Match, isFirst = false) {
    const supportCount = getAdditionalSupportCount(incident.confirmationsCount);
    const ownReport = incident.reporterSession === guestSessionId;
    const participated = ownReport || myReportCodes.has(incident.code);
    const address = incident.address.replace(/(?:\s+\d{5,6})?,\s*(?:Việt Nam|Vietnam)$/iu, "");
    const distance = Math.round(distanceMeters);
    return (
      <article key={incident.id} className={styles.matchItem}>
        <div className={styles.matchPhotos}>
          <div>
            <p>Ảnh bạn vừa chọn</p>
            <img src={selectedPhotoUrl} alt="Ảnh hiện trường bạn vừa chọn" />
          </div>
          <div>
            <p>Ảnh trong hồ sơ</p>
            {incident.imageUrl ? (
              <img src={incident.imageUrl} alt="Ảnh hiện trường trong hồ sơ phản ánh" />
            ) : (
              <p className={styles.missingPhoto}>Chưa có ảnh</p>
            )}
          </div>
        </div>
        <div className={styles.matchDetails}>
          <div className={styles.matchMeta}>
            <span>
              {ownReport ? "Bạn đã gửi" : "Phản ánh đã có"} · {incident.code}
            </span>
            <span className={styles.matchStatus}>{incident.statusLabel}</span>
          </div>
          <h3>{incident.title}</h3>
          <p className={styles.matchLocation}>
            <MapPin size={18} aria-hidden="true" />
            <span>
              <strong>{distance === 0 ? "Ngay tại điểm bạn chọn" : `Cách điểm bạn chọn ${distance} m`}</strong>
              {address}
            </span>
          </p>
          {supportCount > 0 && <p>{supportCount} người cũng gặp sự cố này</p>}
        </div>
        <p className={styles.matchHelp}>
          Nếu cùng sự cố, ảnh của bạn sẽ được thêm vào hồ sơ trên để cán bộ xem xét.
        </p>
        <div className={styles.matchActions}>
          <button
            type="button"
            className={portal.primary}
            disabled={!isAuthReady || isSubmitting}
            onClick={() => {
              setLocationConfirmed(true);
              if (!participated) {
                beginAction({ kind: "support", incident }, { skipLocationCheck: true });
                return;
              }
              setMatchDecision({ key: matchKey, incidentId: incident.id });
              setChosenCategory(incident.category);
              setSubmitError("");
              setStep(3);
              requestAnimationFrame(() => document.getElementById("support-photo-note")?.focus());
            }}
          >
            {participated ? "Bổ sung ảnh vào hồ sơ này" : "Tôi cũng gặp sự cố này"}
          </button>
          {isFirst && (
            <button type="button" className={portal.secondary} onClick={continueWithNewReport}>
              Tiếp tục gửi sự cố khác
            </button>
          )}
        </div>
      </article>
    );
  }

  const matchPanel = showMatches && (
    <section className={styles.matchPanel} aria-labelledby="report-match-title">
      <div className={styles.matchHeading}>
        <h2 id="report-match-title" ref={matchHeading} tabIndex={-1} className={styles.heading}>
          Đây có phải cùng một sự cố?
        </h2>
        <p>NaiSee tìm thấy phản ánh gần vị trí bạn chọn. Hãy so sánh hai ảnh và địa điểm bên dưới.</p>
      </div>
      {photoWarning}
      {renderMatch(nearbyDuplicates[0], true)}
      {nearbyDuplicates.length > 1 && (
        <details className={styles.disclosure}>
          <summary>Xem thêm {nearbyDuplicates.length - 1} phản ánh tương tự</summary>
          {nearbyDuplicates.slice(1).map((match) => renderMatch(match))}
        </details>
      )}
    </section>
  );

  return (
    <div className={`${portal.home} ${styles.screen}`} data-large={isLargeTextMode}>
      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />

      {/* Top Header */}
      <header className={styles.wizardHeader}>
        <div className={styles.headerInner}>
          <div className={vStyles.previewBar}>
            {!verification && (
              <button
                type="button"
                onClick={() => {
                  if (step > 1) setStep((s) => (s - 1) as 1 | 2);
                  else router.push("/");
                }}
                className={styles.backLink}
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{step > 1 ? "Quay lại bước trước" : "Về trang chủ"}</span>
              </button>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                className={portal.secondary}
                aria-pressed={isLargeTextMode}
                onClick={toggleLargeTextMode}
              >
                {isLargeTextMode ? "Chữ lớn: Bật" : "Chữ lớn"}
              </button>
              <Link href="/report/new" className={styles.draftLink}>
                Mở bản thường (/report/new)
              </Link>
            </div>
          </div>

          <h1>Gửi phản ánh bằng giọng nói</h1>
          {/* Stepper Progress */}
          {!verification && (
            <nav className={styles.steps} aria-label="Các bước gửi phản ánh">
              {[
                { num: 1, label: "Ảnh hiện trường" },
                { num: 2, label: "Vị trí" },
                { num: 3, label: "Kiểm tra và gửi" },
              ].map((s) => (
                <button
                  key={s.num}
                  type="button"
                  aria-current={step === s.num ? "step" : undefined}
                  disabled={
                    s.num > step && (!selectedPhotoUrl || isPreparingPhoto || (s.num === 3 && !locationConfirmed))
                  }
                  onClick={() => setStep(s.num as 1 | 2 | 3)}
                  className={styles.stepButton}
                  data-complete={step > s.num}
                >
                  <span className={styles.stepNumber} aria-hidden="true">
                    {step > s.num ? "✓" : s.num}
                  </span>
                  <span className={styles.stepLabel}>{s.label}</span>
                </button>
              ))}
            </nav>
          )}
        </div>
      </header>

      <main className={styles.container}>
        {isOffline && (
          <div className="mb-5 p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs font-bold flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Đang ở chế độ ngoại tuyến. Phản ánh sẽ được lưu an toàn trong hàng đợi máy và tự động đồng bộ khi có kết nối lại.
            </span>
          </div>
        )}

        <div className={styles.content}>
          <div>
            {/* STEP 1: PHOTO & AI VISION */}
            {step === 1 && (
              <div className={`${styles.panel} ${styles.stepEnter}`}>
                <div>
                  <h2 ref={stepHeading} tabIndex={-1} className={styles.heading}>
                    {selectedPhotoUrl ? "Ảnh hiện trường" : "Chụp ảnh sự cố"}
                  </h2>
                  <p className={styles.intro}>
                    {selectedPhotoUrl
                      ? "Kiểm tra ảnh rồi chọn nơi xảy ra sự cố."
                      : "Một bức ảnh rõ giúp cán bộ nhận biết sự cố nhanh hơn."}
                  </p>
                </div>

                {cameraOpen ? (
                  <ReportCamera
                    onCapture={(photo) => void selectPhoto(photo)}
                    onChooseFile={() => {
                      setCameraOpen(false);
                      fileInputRef.current?.click();
                    }}
                    onClose={() => setCameraOpen(false)}
                  />
                ) : (
                  <div className={styles.photoIntake} data-has-photo={Boolean(selectedPhotoUrl)}>
                    {selectedPhotoUrl ? (
                      <div className={styles.photo}>
                        <img src={selectedPhotoUrl} alt="Hiện trường phản ánh" />
                      </div>
                    ) : (
                      <div className={styles.photoPrompt}>
                        <div className={styles.photoEmpty} aria-hidden="true">
                          <Camera size={28} />
                        </div>
                        <strong>Thêm ảnh sự cố</strong>
                      </div>
                    )}
                    {selectedPhotoUrl ? (
                      <div className={styles.photoTools}>
                        <strong role="status">
                          <CheckCircle2 size={18} aria-hidden="true" /> Đã thêm ảnh
                        </strong>
                        <button type="button" className={styles.draftLink} onClick={() => setCameraOpen(true)}>
                          Chụp lại
                        </button>
                        <button type="button" className={styles.draftLink} onClick={() => fileInputRef.current?.click()}>
                          Đổi ảnh
                        </button>
                        <button
                          type="button"
                          className={styles.draftLink}
                          onClick={() => {
                            photoRequest.current?.abort();
                            resetPhotoDraft();
                            setIsPreparingPhoto(false);
                          }}
                        >
                          Xóa ảnh
                        </button>
                      </div>
                    ) : (
                      <div className={styles.photoActions}>
                        <button type="button" className={portal.primary} onClick={() => setCameraOpen(true)}>
                          <Camera size={19} aria-hidden="true" /> Chụp ảnh
                        </button>
                        <button type="button" className={portal.secondary} onClick={() => fileInputRef.current?.click()}>
                          <Upload size={18} aria-hidden="true" /> Chọn ảnh có sẵn
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {photoWarning}
                {(isPreparingPhoto || (selectedPhotoUrl && imageAnalysis.status !== "unclear")) && (
                  <div role="status" className={styles.analysisStatus}>
                    <span className={styles.analysisIcon}>
                      {imageAnalysis.status === "scanning" ? (
                        <LoaderCircle className={styles.spinner} size={19} aria-hidden="true" />
                      ) : (
                        <Sparkles size={18} aria-hidden="true" />
                      )}
                    </span>
                    <div>
                      <strong>
                        {isPreparingPhoto ? "Đang chuẩn bị ảnh" : analysisHeadline || "NaiSee hỗ trợ bạn viết phản ánh"}
                      </strong>
                      {!isPreparingPhoto && (
                        <p>
                          {imageSuggestion
                            ? `Loại sự cố gợi ý là ${CATEGORY_LABELS[imageSuggestion.category]}. Bạn có thể xem lại ở bước cuối.`
                            : imageAnalysis.status === "scanning"
                              ? imageAnalysis.slow
                                ? "AI đang phản hồi chậm. Chọn vị trí ngay, ảnh đã được giữ."
                                : "Bạn có thể chọn vị trí ngay trong lúc chờ."
                              : imageAnalysis.status === "unavailable" && imageAnalysis.reason === "timeout"
                                ? "AI phản hồi chậm. Bạn có thể thử lại với ảnh này hoặc tiếp tục chọn vị trí."
                                : imageAnalysis.status === "unavailable" && imageAnalysis.reason === "offline"
                                  ? "Bạn đang mất kết nối mạng. Hãy kết nối lại để thử phân tích ảnh."
                                  : imageAnalysis.status === "unavailable" && imageAnalysis.reason === "busy"
                                    ? "AI đang bận. Bạn có thể chọn vị trí ngay và thử phân tích lại sau."
                                    : "Bạn có thể tiếp tục chọn vị trí rồi tự viết phản ánh."}
                        </p>
                      )}
                      {!isPreparingPhoto && imageAnalysis.status === "unavailable" && (
                        <button type="button" className={styles.draftLink} onClick={retryPhotoAnalysis}>
                          Thử phân tích lại
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {!selectedPhotoUrl && !isPreparingPhoto && (
                  <p className={styles.safetyNote}>
                    <Info size={18} aria-hidden="true" /> Chỉ chụp ảnh khi an toàn. Hạn chế chụp thông tin cá nhân không liên quan.
                  </p>
                )}
                {photoError && (
                  <p role="alert" className="text-sm text-rose-600">
                    {photoError}
                  </p>
                )}

                <div className={styles.stepActions}>
                  <button
                    type="button"
                    onClick={continueToLocation}
                    className={shouldSuggestChangingPhoto || photoShowsFire ? portal.secondary : portal.primary}
                    disabled={!selectedPhotoUrl || isPreparingPhoto}
                  >
                    {photoWarning ? "Tiếp tục với ảnh này" : "Tiếp tục · Chọn vị trí"}{" "}
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </div>

                <div>
                  <button
                    type="button"
                    className="flex min-h-11 items-center gap-1.5 text-left font-semibold text-[var(--blue)] cursor-pointer"
                    aria-expanded={showSamplePhotos}
                    aria-controls="voice-sample-photos"
                    onClick={() => setShowSamplePhotos((open) => !open)}
                  >
                    <ChevronRight size={16} aria-hidden="true" className={showSamplePhotos ? "rotate-90" : undefined} />
                    Chế độ trình diễn (Ảnh mẫu test nhanh)
                  </button>
                  <div id="voice-sample-photos" hidden={!showSamplePhotos}>
                    <p className={styles.intro}>Chọn ảnh mẫu để thử qua Bước 2 (Bản đồ + Voice) nhanh hơn.</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {SAMPLE_PHOTOS.map((p) => (
                        <button
                          key={p.url}
                          type="button"
                          onClick={() => void selectPhoto(p.url)}
                          aria-pressed={selectedSample === p.url}
                          className={`p-2 rounded-2xl border text-left space-y-1 transition-all cursor-pointer ${
                            selectedSample === p.url
                              ? "bg-[#CAF0F8]/50 dark:bg-[#023E8A]/50 border-[#0077B6] shadow-sm"
                              : "bg-[#F6FCFE] dark:bg-white/5 border-[#0077B6]/15 hover:border-[#0077B6]/30"
                          }`}
                        >
                          <img src={p.url} alt="" className="w-full h-14 object-cover rounded-xl" />
                          <span className="text-xs font-semibold block text-[#03045E] dark:text-white">{p.name}</span>
                        </button>
                      ))}
                    </div>
                    <button type="button" className={styles.draftLink} onClick={() => void selectPhoto(sampleDocument)}>
                      Thử ảnh tài liệu
                    </button>
                    <button
                      type="button"
                      className={portal.more}
                      aria-pressed={isOffline}
                      onClick={() => setIsOffline(!isOffline)}
                    >
                      <WifiOff size={16} aria-hidden="true" />{" "}
                      {isOffline ? "Tắt mô phỏng mất mạng" : "Thử chế độ mất mạng"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: LOCATION & VOICE + MAP */}
            {step === 2 && (
              <div className={`${styles.panel} ${styles.stepEnter}`}>
                <div>
                  <h2 ref={stepHeading} tabIndex={-1} className={styles.heading}>
                    Sự cố xảy ra ở đâu?
                  </h2>
                  <p className={styles.intro}>
                    Bạn có thể bấm <strong>Nói</strong> để mô tả vị trí, dùng GPS, chọn phường/xã hoặc chạm trực tiếp lên bản đồ.
                  </p>
                </div>

                {photoWarning}
                <div className={styles.locationControls}>
                  <button type="button" className={portal.secondary} onClick={handleGetGps} disabled={isLocating}>
                    <Compass size={19} aria-hidden="true" />{" "}
                    {isLocating ? "Đang lấy vị trí…" : "Sử dụng vị trí của tôi"}
                  </button>
                  {isLocating && (
                    <p className={styles.gpsHint} role="status">
                      Nếu trình duyệt hỏi quyền truy cập vị trí, hãy chọn Cho phép.
                    </p>
                  )}
                  {gpsError && (
                    <p className={styles.gpsError} role="alert">
                      {gpsError}
                    </p>
                  )}
                  {!isLocating && !gpsError && locationSource === "gps" && (
                    <p className={styles.gpsHint} role="status">
                      Đã đặt ghim tại vị trí của bạn. Hãy kiểm tra ghim có đúng nơi xảy ra sự cố.
                    </p>
                  )}

                  <ReportLocationVoiceBox
                    currentCategory={category}
                    currentTitle={title}
                    currentNeighborhood={selectedWardObj?.name || chosenAddress?.neighborhood}
                    onClearExternalError={() => setLocationError("")}
                    onSuggestCategory={(suggestedCat) => {
                      if (!category && suggestedCat) {
                        setChosenCategory(suggestedCat);
                      }
                    }}
                    onSelectLocation={(candidate) => {
                      selectLocation(candidate.lat, candidate.lng, "map", {
                        lat: candidate.lat,
                        lng: candidate.lng,
                        address: candidate.address,
                        neighborhood: candidate.neighborhood,
                      });
                    }}
                  />

                  {wards.length > 0 && (
                    <div className={styles.field}>
                      <label htmlFor="voice-ward-select">Phường thuộc tỉnh Đồng Nai</label>
                      <select
                        id="voice-ward-select"
                        value={selectedWardPublicId}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          setSelectedWardPublicId(nextId);
                          const chosen = wards.find((w) => w.publicId === nextId);
                          if (chosen) {
                            setLat(chosen.centerLat);
                            setLng(chosen.centerLng);
                            setLocationSource("map");
                            setLocationConfirmed(false);
                            setWardDetectStatus("resolved");
                            setLocationError("");
                            setChosenAddress({ address: chosen.name, neighborhood: chosen.name });
                            if (!isOffline && navigator.onLine) {
                              void fetchNearbyDuplicates(chosen.centerLat, chosen.centerLng);
                            }
                          }
                        }}
                      >
                        <option value="">Tự động nhận diện theo ghim bản đồ</option>
                        {wards.map((ward) => (
                          <option key={ward.publicId} value={ward.publicId}>
                            {ward.name}
                          </option>
                        ))}
                      </select>
                      {wardDetectStatus === "resolved" && selectedWardObj && (
                        <p className={styles.intro} role="status">
                          Địa bàn: {selectedWardObj.name}, {selectedWardObj.provinceName}
                        </p>
                      )}
                      {wardDetectStatus === "outside" && (
                        <p className={styles.gpsError} role="status">
                          Vị trí ngoài ranh giới phường Đồng Nai, hãy ghim lại hoặc chọn phường bên trên.
                        </p>
                      )}
                    </div>
                  )}
                  {isCheckingDuplicates && (
                    <p className={styles.intro} role="status">
                      Đang kiểm tra phản ánh tương tự trong bán kính 150m...
                    </p>
                  )}
                </div>

                <ReportLocationMap
                  lat={lat}
                  lng={lng}
                  hasLocation={locationSource !== "unset"}
                  selectedWard={selectedWardObj}
                  onPick={selectLocation}
                  candidateLocation={candidateOnMap?.incident}
                />

                {locationSource !== "unset" && (
                  <div className={styles.reportContext} role="status">
                    <MapPin size={20} aria-hidden="true" />
                    <div>
                      <strong>{chosenAddress ? "Địa chỉ gần vị trí đã chọn" : "Vị trí đã chọn"}</strong>
                      <p>
                        {chosenAddress?.address ||
                          (reverseLoading
                            ? "Đang tìm địa chỉ gần ghim…"
                            : "Chưa tìm được địa chỉ. Bạn vẫn có thể xác nhận vị trí hoặc nhập địa chỉ cụ thể nếu biết.")}
                      </p>
                      {locationSource === "gps" && (
                        <p>Vị trí của bạn có thể khác nơi xảy ra sự cố. Hãy kiểm tra ghim.</p>
                      )}
                      {locationSource === "sample" && <small>Địa chỉ mẫu</small>}
                    </div>
                  </div>
                )}

                {locationError && <p role="alert">{locationError}</p>}

                {isDemo && (
                  <div className={styles.demoLocations}>
                    <button
                      type="button"
                      className={styles.draftLink}
                      onClick={() => {
                        selectLocation(10.9578, 106.8431, "sample", {
                          lat: 10.9578,
                          lng: 106.8431,
                          address: sampleAddress,
                          neighborhood: "Khu phố 2",
                        });
                      }}
                    >
                      Dùng vị trí mẫu Trấn Biên
                    </button>
                  </div>
                )}

                <div className={styles.field}>
                  <label htmlFor="report-landmark">
                    Địa chỉ cụ thể <span>(nếu biết)</span>
                  </label>
                  <input
                    id="report-landmark"
                    type="text"
                    value={landmark}
                    onChange={(event) => setLandmark(event.target.value)}
                    placeholder="Ví dụ: Số 14, ngõ 3 hoặc trước cổng trường"
                  />
                </div>

                {lostMatch && (
                  <p role="alert" className={styles.gpsError}>
                    Phản ánh đã chọn không còn nhận lượt ghi nhận.
                  </p>
                )}
                {matchPanel}

                <div className={styles.stepActions}>
                  <button type="button" className={styles.draftLink} onClick={() => setStep(1)}>
                    <ArrowLeft size={18} aria-hidden="true" /> Quay lại
                  </button>
                  <button
                    type="button"
                    className={portal.primary}
                    disabled={locationSource === "unset"}
                    onClick={() => {
                      if (locationSource === "unset") {
                        setLocationError("Hãy đặt ghim ở nơi xảy ra sự cố.");
                      } else if (showMatches) {
                        setLocationError("Hãy kiểm tra phản ánh tương tự bên trên (chọn cùng sự cố hoặc tiếp tục gửi sự cố khác) trước khi sang Bước 3.");
                        matchHeading.current?.focus();
                      } else {
                        setLocationConfirmed(true);
                        setStep(3);
                      }
                    }}
                  >
                    Tiếp tục
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: MATCHES & REVIEW */}
            {step === 3 && !verification && showMatches && (
              <div className={styles.panel}>
                {lostMatch && <p role="alert">Phản ánh đã chọn không còn nhận lượt ghi nhận.</p>}
                {matchPanel}
                {submitError && (
                  <p role="alert" className={styles.submitError}>
                    {submitError}
                  </p>
                )}
                <button type="button" className={styles.draftLink} onClick={() => setStep(2)}>
                  <ArrowLeft size={18} aria-hidden="true" /> Quay lại chọn vị trí
                </button>
              </div>
            )}

            {step === 3 && !verification && !showMatches && (
              <div className={styles.panel}>
                <div className={styles.reviewHeading}>
                  <h2 ref={stepHeading} tabIndex={-1} className={styles.heading}>
                    Kiểm tra trước khi gửi
                  </h2>
                  <p className={styles.intro}>
                    {selectedMatch
                      ? "Ảnh của bạn sẽ được bổ sung vào phản ánh đã chọn."
                      : "Xem ảnh, vị trí và nội dung bạn sắp gửi."}
                  </p>
                </div>

                <section className={styles.reviewContext} aria-label="Ảnh và vị trí sự cố">
                  <div className={styles.contextRow}>
                    {selectedPhotoUrl && <img className={styles.reviewPhoto} src={selectedPhotoUrl} alt="Ảnh đã chọn" />}
                    <div className={styles.contextText}>
                      <strong>Ảnh bạn đã chọn</strong>
                    </div>
                    <div className={styles.contextAction}>
                      <button type="button" className={styles.draftLink} onClick={() => setStep(1)}>
                        Đổi ảnh
                      </button>
                    </div>
                  </div>
                  {photoWarning}
                  <div className={styles.contextRow}>
                    <MapPin className={styles.contextPin} size={22} aria-hidden="true" />
                    <div className={styles.contextText}>
                      <strong>Vị trí sự cố</strong>
                      <p>{reviewAddress || "Đã đánh dấu trên bản đồ"}</p>
                      {landmark.trim() && <p>{landmark}</p>}
                    </div>
                    <div className={styles.contextAction}>
                      <button type="button" className={styles.draftLink} onClick={() => setStep(2)}>
                        Xem vị trí
                      </button>
                    </div>
                  </div>
                </section>

                <div className={styles.reviewBody}>
                  {lostMatch && (
                    <p role="alert">
                      Phản ánh đã chọn không còn nhận lượt ghi nhận. Bạn có thể xem phản ánh tương tự khác hoặc gửi phản ánh mới.
                    </p>
                  )}
                  {!selectedMatch ? (
                    <fieldset className={styles.categoryGroup} id="report-category" tabIndex={-1}>
                      <legend>Bạn gặp vấn đề gì?</legend>
                      {imageAnalysis.status === "scanning" && !category && (
                        <p className={styles.intro} role="status">
                          {imageAnalysis.slow
                            ? "AI đang phản hồi chậm. Bạn có thể chọn loại sự cố và viết ngay."
                            : "Bạn có thể tự chọn loại sự cố trong lúc AI xem ảnh."}
                        </p>
                      )}
                      {!chosenCategory && imageSuggestion && (
                        <p className={styles.categorySource} role="status">
                          <Sparkles size={16} aria-hidden="true" /> Loại sự cố đã chọn theo gợi ý từ ảnh
                        </p>
                      )}
                      <div className={styles.categoryChoices}>
                        {categoryOptions.map(({ value, label, Icon }) => (
                          <label className={styles.categoryOption} key={value}>
                            <input
                              type="radio"
                              name="incident-category"
                              value={value}
                              checked={category === value}
                              onChange={() => chooseCategory(value)}
                            />
                            <span>
                              <Icon size={20} aria-hidden="true" />
                              {label}
                            </span>
                            {category === value && <Check className={styles.categoryCheck} size={16} aria-hidden="true" />}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  ) : null}
                  {sameIssueSummary}
                  {choseDifferent && nearbyDuplicates.length > 0 && (
                    <button
                      type="button"
                      className={styles.draftLink}
                      onClick={() => {
                        clearMatchChoice();
                        requestAnimationFrame(() => stepHeading.current?.focus());
                      }}
                    >
                      Xem lại phản ánh tương tự
                    </button>
                  )}
                  {selectedIsSupplement && (
                    <div className={styles.field}>
                      <label htmlFor="support-photo-note">
                        Ghi chú <span>(nếu cần)</span>
                      </label>
                      <textarea
                        id="support-photo-note"
                        rows={3}
                        maxLength={500}
                        value={supportNote}
                        onChange={(event) => setSupportNote(event.target.value)}
                      />
                    </div>
                  )}

                  {!selectedMatch && category && (
                    <section id="report-content" tabIndex={-1} className={styles.reportDraft} aria-labelledby="report-content-title">
                      <h3 id="report-content-title">
                        {contentMode === "edit-suggestion" ? "Sửa nội dung gợi ý" : "Nội dung phản ánh"}
                      </h3>
                      {suggestedContent && (
                        <div className={styles.contentModes} role="group" aria-label="Cách viết phản ánh">
                          <button type="button" aria-pressed={contentMode !== "manual"} onClick={() => setContentMode("preview")}>
                            <Sparkles size={17} aria-hidden="true" /> Dùng gợi ý AI
                          </button>
                          <button type="button" aria-pressed={contentMode === "manual"} onClick={() => setContentMode("manual")}>
                            Tự viết nội dung
                          </button>
                        </div>
                      )}
                      {suggestedContent && contentMode === "preview" ? (
                        <div className={styles.suggestionBody}>
                          <div className={styles.aiSource}>
                            <Sparkles size={17} aria-hidden="true" /> Bản xem trước · Gợi ý từ ảnh
                          </div>
                          <dl className={styles.previewFields}>
                            <div>
                              <dt>Sự cố</dt>
                              <dd>{suggestedContent.title || CATEGORY_LABELS[category]}</dd>
                            </div>
                            <div>
                              <dt>Mô tả</dt>
                              <dd>{suggestedContent.description || "Chưa có mô tả"}</dd>
                            </div>
                          </dl>
                          <div className={styles.contentActions}>
                            <button type="button" className={styles.draftLink} onClick={() => setContentMode("edit-suggestion")}>
                              <Pencil size={16} aria-hidden="true" /> Sửa gợi ý
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className={styles.editFields}>
                          <ReportDictation
                            key={contentMode === "edit-suggestion" ? "suggestion" : "manual"}
                            title={title}
                            description={description}
                            onFieldChange={updateContent}
                            onInputStart={() => {
                              if (!suggestedContent) setContentMode("manual");
                            }}
                            onText={(field, text) => updateContent(field, text, true)}
                          />
                          {suggestedContent && contentMode === "edit-suggestion" && (
                            <div className={styles.contentActions}>
                              <button type="button" className={portal.secondary} onClick={() => setContentMode("preview")}>
                                Xong, xem lại gợi ý
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </section>
                  )}

                  {submitError && (
                    <p role="alert" className={styles.submitError}>
                      {submitError}
                    </p>
                  )}
                  {(selectedMatch || category) && (
                    <div className={styles.reviewActions}>
                      <button
                        type="button"
                        disabled={isSubmitting || !isAuthReady}
                        onClick={() =>
                          beginAction(
                            selectedMatch
                              ? { kind: selectedIsSupplement ? "supplement" : "support", incident: selectedMatch.incident }
                              : { kind: "report" },
                          )
                        }
                        className={`${portal.primary} ${styles.reviewSubmit}`}
                      >
                        <Send size={18} aria-hidden="true" />
                        {isSubmitting
                          ? "Đang gửi…"
                          : selectedIsSupplement
                            ? "Gửi ảnh bổ sung"
                            : selectedMatch
                              ? "Gửi lượt ghi nhận"
                              : "Gửi phản ánh"}
                      </button>
                      {!selectedMatch && <p>Bạn có thể theo dõi kết quả sau khi gửi.</p>}
                    </div>
                  )}
                </div>
              </div>
            )}

            {verification && (
              <form className={`${styles.panel} ${styles.verificationPanel} ${styles.stepEnter}`} onSubmit={confirmVerification}>
                <div>
                  <h2 className={styles.heading}>{showOtp ? "Nhập mã xác thực" : "Xác thực số điện thoại"}</h2>
                  <p className={styles.intro}>
                    {showOtp
                      ? `Số điện thoại cần xác thực: ${effectivePhone}`
                      : verification.kind === "report"
                        ? "Nhập số điện thoại để nhận mã xác thực trước khi gửi phản ánh."
                        : "Nhập số điện thoại để nhận mã xác thực trước khi gửi lượt ghi nhận."}
                  </p>
                </div>
                {showOtp ? (
                  <div className={styles.field}>
                    <div className={styles.analysisStatus} role="status">
                      <div>
                        <strong>SMS mô phỏng · {otpFlow.issuedOtp}</strong>
                        <p>
                          Nhập mã trên màn hình ({otpFlow.isExpired ? "đã hết hạn" : `còn ${otpFlow.countdown}s`}). Không có tin nhắn thật được gửi.
                        </p>
                      </div>
                    </div>
                    <label htmlFor="report-otp">Mã xác thực OTP (6 số)</label>
                    <input
                      id="report-otp"
                      ref={otpInput}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={otpFlow.otpInput}
                      aria-invalid={Boolean(otpFlow.otpError)}
                      aria-describedby={otpFlow.otpError ? "report-otp-error" : undefined}
                      onChange={(event) => {
                        otpFlow.setOtpInput(event.target.value.replace(/\D/g, ""));
                        otpFlow.setOtpError(null);
                      }}
                    />
                    {otpFlow.otpError && (
                      <p id="report-otp-error" role="alert">
                        {otpFlow.otpError}
                      </p>
                    )}
                    <button type="button" className={styles.draftLink} onClick={() => otpFlow.resendOtp()}>
                      Gửi lại mã OTP
                    </button>
                  </div>
                ) : (
                  <div className={styles.field}>
                    <label htmlFor="report-phone">Số điện thoại của bạn</label>
                    <input
                      id="report-phone"
                      ref={phoneInput}
                      type="tel"
                      autoComplete="tel"
                      value={effectivePhone}
                      aria-invalid={Boolean(phoneError)}
                      aria-describedby={phoneError ? "report-phone-error" : undefined}
                      onChange={(event) => {
                        editedPhone.current = true;
                        setContactPhone(event.target.value);
                        setPhoneError(null);
                        setPhoneDeliveryError("");
                      }}
                    />
                    {phoneError && (
                      <p id="report-phone-error" role="alert">
                        {phoneError}
                      </p>
                    )}
                  </div>
                )}
                {phoneDeliveryError && (
                  <p role="alert" className={styles.submitError}>
                    {phoneDeliveryError}
                  </p>
                )}
                <div className={styles.stepActions}>
                  <button
                    type="button"
                    className={styles.draftLink}
                    disabled={isVerifying}
                    onClick={() => {
                      if (showOtp) {
                        otpFlow.resetOtp();
                        setShowOtp(false);
                        requestAnimationFrame(() => phoneInput.current?.focus());
                      } else {
                        otpFlow.resetOtp();
                        setVerification(null);
                        requestAnimationFrame(() => stepHeading.current?.focus());
                      }
                    }}
                  >
                    {showOtp ? "Đổi số điện thoại" : "Quay lại phản ánh"}
                  </button>
                  <button className={portal.primary} type="submit" disabled={isVerifying || isSubmitting}>
                    {isVerifying || isSubmitting ? "Đang xác thực…" : showOtp ? "Xác thực" : "Nhận mã xác thực"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
