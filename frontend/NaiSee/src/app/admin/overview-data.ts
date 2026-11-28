import type { Incident } from "@/types/incident";

const DAY = 86_400_000;
const RECENT = 7 * DAY;
const localDay = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

export const drawerSections = {
  intake: "action",
  evidence: "action",
  assignment: "assign",
  verification: "verify",
  progress: "timeline",
  resolution: "resolve",
  participation: "action",
  feedback: "action",
} as const;

export type DrawerSection = keyof typeof drawerSections;

const updatedTypes = {
  evidence: { label: "có ảnh bổ sung từ người dân", section: "evidence" },
  participation: { label: "vừa được người dân cùng ghi nhận", section: "participation" },
  verification: { label: "nhiệm vụ xác minh đã có kết quả", section: "verification" },
  overdueVerification: { label: "có nhiệm vụ xác minh quá hạn", section: "verification" },
  feedback: { label: "nhận đánh giá không hài lòng", section: "feedback" },
  dueToday: { label: "sắp đến hạn trong hôm nay", section: "progress" },
  overdue: { label: "đã quá hạn xử lý", section: "progress" },
} satisfies Record<string, { label: string; section: DrawerSection }>;

export type UpdateType = keyof typeof updatedTypes;

function latestDate(dates: (string | undefined)[]) {
  return dates.reduce((latest, date) => Math.max(latest, Date.parse(date ?? "") || 0), 0);
}

export function reportDrawerHref(id: string, section: DrawerSection) {
  return "/admin/reports?" + new URLSearchParams({ id, focus: section });
}

export function getOverviewWork(incidents: Incident[], now: number) {
  const recent = (time: number) => time > 0 && time <= now && now - time <= RECENT;
  const groups = new Map<UpdateType, { ids: string[]; time: number }>();
  const today = localDay.format(now);
  const queue = [];

  for (const incident of incidents) {
    const { id, stage, status } = incident;
    const active = status !== "resolved" && stage !== "not_accepted" && stage !== "completed";
    const evidenceAt = latestDate(incident.supportEvidence?.filter((evidence) => evidence.photo).map((evidence) => evidence.submittedAt) ?? []);
    const participationAt = latestDate(incident.supportParticipants?.map(({ joinedAt }) => joinedAt) ?? []);
    const verificationAt = Date.parse(incident.verification?.submittedAt ?? "");
    const feedbackAt = latestDate(incident.feedback?.filter(({ rating }) => rating === 1 || rating === 2).map(({ submittedAt }) => submittedAt) ?? []);
    const assignment = incident.assignments.filter(({ assigneeType }) => assigneeType === "volunteer")
      .reduce<(typeof incident.assignments)[number] | undefined>((latest, item) =>
        !latest || Date.parse(item.assignedAt) > Date.parse(latest.assignedAt) ? item : latest, undefined);
    const taskIsPending = stage === "verification_requested" || stage === "volunteer_assigned";
    const verificationDue = taskIsPending && assignment?.status !== "completed" ? Date.parse(assignment?.deadlineAt ?? "") : NaN;
    const taskOverdue = verificationDue < now;

    const updates: [UpdateType, number][] = [
      ["evidence", evidenceAt],
      ["participation", participationAt],
      ["verification", verificationAt],
      ["overdueVerification", taskOverdue ? verificationDue : 0],
      ["feedback", feedbackAt],
    ];
    for (const [type, time] of updates) {
      if (!recent(time)) continue;
      const group = groups.get(type) ?? { ids: [], time };
      group.ids.push(id);
      group.time = Math.max(group.time, time);
      groups.set(type, group);
    }
    if (!active) continue;

    const lastProgress = latestDate([
      incident.createdAt,
      ...incident.auditLogs.filter((event) => event.newStage || event.newStatus).map(({ timestamp }) => timestamp),
    ]);
    const idleDays = lastProgress > 0 ? Math.floor((now - lastProgress) / DAY) : 0;
    let action: { label: string; reason: string; section: DrawerSection } = {
      label: "Kiểm tra tiến độ",
      reason: taskOverdue ? "Nhiệm vụ xác minh đã quá hạn"
        : taskIsPending ? "Đang chờ kết quả xác minh"
        : stage === "needs_information" ? "Đang chờ người dân bổ sung"
        : stage === "department_assigned" ? "Đang chờ đơn vị bắt đầu xử lý"
        : "Hồ sơ đang được xử lý",
      section: taskOverdue ? "verification" : "progress",
    };
    if (stage === "unassigned") {
      action = { label: "Tiếp nhận", reason: "Hồ sơ đang chờ tiếp nhận", section: "intake" };
    } else if (stage === "verification_submitted") {
      action = { label: "Xem kết quả xác minh", reason: "Có kết quả xác minh chờ xem", section: "verification" };
    } else if (stage === "resolution_submitted" || stage === "resolution_review") {
      action = { label: "Cập nhật kết quả", reason: "Có kết quả chờ xác nhận", section: "resolution" };
    } else if (recent(evidenceAt)) {
      action = { label: "Xem bằng chứng mới", reason: "Có ảnh bổ sung từ người dân", section: "evidence" };
    } else if (!incident.assignedUnit && (stage === "received" || stage === "reopened")) {
      action = { label: "Phân công xử lý", reason: "Chưa phân công đơn vị", section: "assignment" };
    } else if (!taskOverdue && idleDays >= 2 && stage !== "needs_information") {
      action.reason = `Chưa cập nhật tiến độ ${idleDays} ngày`;
    } else if (stage === "work_accepted") {
      action = { label: "Cập nhật kết quả", reason: "Đơn vị đang xử lý", section: "resolution" };
    }

    const deadline = Date.parse(incident.deadlineAt);
    const deadlineType = deadline < now ? "overdue"
      : deadline > now && localDay.format(deadline) === today ? "dueToday" : null;
    if (deadlineType) {
      const group = groups.get(deadlineType) ?? { ids: [], time: deadline };
      group.ids.push(id);
      group.time = Math.min(group.time, deadline);
      groups.set(deadlineType, group);
    }
    const urgency = deadline < now ? 0 : deadline - now <= 6 * 3_600_000 ? 1 : 2;
    queue.push({ incident, action, deadline, urgency, lastProgress });
  }

  const updates = Array.from(groups, ([type, group]) => ({
    ...group,
    type,
    label: updatedTypes[type].label,
    href: group.ids.length === 1 ? reportDrawerHref(group.ids[0], updatedTypes[type].section)
      : "/admin/reports?" + new URLSearchParams({ ids: group.ids.join(","), focus: updatedTypes[type].section }),
  }));
  const overdue = updates.find(({ type }) => type === "overdue");
  const dueToday = updates.find(({ type }) => type === "dueToday");
  const recentUpdates = updates.filter(({ type }) => type !== "dueToday" && type !== "overdue")
    .sort((a, b) => b.time - a.time).slice(0, 4 - Number(Boolean(overdue)) - Number(Boolean(dueToday)));

  return {
    priority: queue.sort((a, b) => a.urgency - b.urgency
      || Number(b.action.section !== "progress") - Number(a.action.section !== "progress")
      || (a.deadline || Infinity) - (b.deadline || Infinity)
      || a.lastProgress - b.lastProgress).slice(0, 6),
    updates: [...(overdue ? [overdue] : []), ...recentUpdates, ...(dueToday ? [dueToday] : [])],
  };
}
