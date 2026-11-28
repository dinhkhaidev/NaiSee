import type { Incident, IncidentCategory } from "@/types/incident";

const DEFAULT_BODY_BY_CATEGORY: Record<IncidentCategory, string> = {
  road: "Đơn vị chuyên môn đã tổ chức kiểm tra hiện trường, tiến hành khắc phục hư hỏng mặt đường/vỉa hè và nghiệm thu bảo đảm an toàn giao thông.",
  waste: "Đơn vị môi trường đã phối hợp thu gom dứt điểm lượng rác thải tồn đọng, vệ sinh sạch sẽ khu vực và tăng cường nhắc nhở đổ rác đúng nơi quy định.",
  streetlight: "Đơn vị kỹ thuật đã kiểm tra hệ thống chiếu sáng, sửa chữa/thay thế thiết bị hư hỏng và vận hành kiểm tra ổn định vào ban đêm.",
  flooding: "Đội thoát nước đã tiến hành khơi thông dòng chảy, nạo vét bùn đất tại hố ga/rãnh thoát nước và xử lý điểm ngập úng.",
  other: "UBND địa phương đã giao bộ phận chuyên môn phối hợp kiểm tra thực tế và xử lý khắc phục kịp thời bảo đảm an toàn, mỹ quan đô thị.",
};

export function getDefaultResolutionBody(category: IncidentCategory): string {
  return DEFAULT_BODY_BY_CATEGORY[category] ?? DEFAULT_BODY_BY_CATEGORY.other;
}

export function buildOfficialResolutionTemplate({
  wardName,
  departmentName,
  issueCode,
  issueTitle,
  body,
}: {
  wardName?: string;
  departmentName?: string;
  issueCode?: string;
  issueTitle?: string;
  body: string;
}): string {
  const cleanedBody = body.trim();
  if (!cleanedBody) return "";
  if (/^kính gửi:/i.test(cleanedBody)) return cleanedBody;

  const ward = wardName?.trim() || "Phường Trấn Biên";
  const dept = departmentName?.trim();
  const unitIntro = dept ? `${dept} - UBND ${ward}` : `UBND ${ward}`;
  const refParts = [issueCode?.trim(), issueTitle?.trim()].filter(Boolean);
  const issueRef = refParts.length > 0 ? ` (${refParts.join(" - ")})` : "";

  return [
    "Kính gửi: Ông/Bà",
    "",
    `Vấn đề Ông/Bà phản ánh${issueRef}, ${unitIntro} xin thông báo kết quả như sau:`,
    "",
    cleanedBody,
    "",
    "Xin trân trọng cảm ơn Ông/Bà.",
    "",
    `UBND ${ward}`,
  ].join("\n");
}

export function formatOfficialResponseForDisplay(incident: Pick<Incident, "officialResponse" | "neighborhood" | "assignedUnit" | "code" | "title">): string {
  const raw = incident.officialResponse?.trim();
  if (!raw) {
    return "Chưa có nội dung trả lời từ đơn vị xử lý.";
  }
  return buildOfficialResolutionTemplate({
    wardName: incident.neighborhood,
    departmentName: incident.assignedUnit,
    issueCode: incident.code,
    issueTitle: incident.title,
    body: raw,
  });
}

