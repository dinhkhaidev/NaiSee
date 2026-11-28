import { DEMO_INCIDENTS } from "./incidents-data";

export interface TranBienPoi {
  id: string;
  label: string;
  address: string;
  neighborhood: string;
  hint: string;
  aliases?: string;
  lat: number;
  lng: number;
}

const CORE_INCIDENT_IDS = new Set([
  "cp-001",
  "cp-003",
  "cp-004",
  "cp-005",
  "cp-006",
  "cp-007",
  "cp-022",
  "cp-023",
  "cp-040",
  "cp-041",
  "cp-055",
  "cp-056",
]);

const VERIFIED_PUBLIC_POIS: TranBienPoi[] = [
  {
    id: "tb-van-mieu",
    label: "Văn miếu Trấn Biên, Bửu Long",
    address: "Văn miếu Trấn Biên, Bửu Long, Phường Trấn Biên",
    neighborhood: "Khu phố 3",
    hint: "Khu di tích Văn miếu Trấn Biên",
    lat: 10.96451,
    lng: 106.80159,
  },
  {
    id: "tb-kdl-buu-long",
    label: "Khu du lịch Bửu Long, Phường Trấn Biên",
    address: "Khu du lịch Bửu Long, Phường Trấn Biên",
    neighborhood: "Khu phố 3",
    hint: "Thắng cảnh Bửu Long, đường Huỳnh Văn Nghệ",
    lat: 10.96298,
    lng: 106.79369,
  },
  {
    id: "tb-cv-bien-hung",
    label: "Công viên Biên Hùng, Trung Dũng",
    address: "Công viên Biên Hùng, Trung Dũng, Phường Trấn Biên",
    neighborhood: "Khu phố 2",
    hint: "Khu vực Công viên Biên Hùng trung tâm",
    lat: 10.95138,
    lng: 106.82209,
  },
  {
    id: "tb-bv-dong-nai",
    label: "Bệnh viện Đa khoa Đồng Nai",
    address: "Bệnh viện Đa khoa Đồng Nai, Khu vực Trấn Biên",
    neighborhood: "Khu phố 1",
    hint: "Khu vực Bệnh viện Đa khoa Đồng Nai",
    lat: 10.94734,
    lng: 106.81904,
  },
  {
    id: "tb-dh-lac-hong",
    label: "Trường Đại học Lạc Hồng, Bửu Long",
    address: "Trường Đại học Lạc Hồng, Huỳnh Văn Nghệ, Bửu Long, Phường Trấn Biên",
    neighborhood: "Khu phố 3",
    hint: "Cổng trường Đại học Lạc Hồng",
    lat: 10.95365,
    lng: 106.80276,
  },
  {
    id: "tb-cau-hiep-hoa",
    label: "Cầu Hiệp Hòa (Cù lao Phố), Phường Trấn Biên",
    address: "Cầu Hiệp Hòa, Hiệp Hòa, Phường Trấn Biên",
    neighborhood: "Khu phố 4",
    hint: "Khu vực Cầu Hiệp Hòa bắc qua Cù lao Phố",
    lat: 10.9371,
    lng: 106.82771,
  },
  {
    id: "tb-cau-ghenh",
    label: "Cầu Ghềnh, Hiệp Hòa, Phường Trấn Biên",
    address: "Cầu Ghềnh, Hiệp Hòa, Phường Trấn Biên",
    neighborhood: "Khu phố 4",
    hint: "Khu vực Cầu Ghềnh",
    lat: 10.93057,
    lng: 106.82392,
  },
  {
    id: "tb-nguyen-ai-quoc",
    label: "Đường Nguyễn Ái Quốc, Phường Trấn Biên",
    address: "Đường Nguyễn Ái Quốc, Phường Trấn Biên",
    neighborhood: "Khu phố 1",
    hint: "Trục đường chính Nguyễn Ái Quốc",
    lat: 10.95209,
    lng: 106.80758,
  },
  {
    id: "tb-ha-huy-giap",
    label: "Đường Hà Huy Giáp, Trung tâm Trấn Biên",
    address: "Đường Hà Huy Giáp, Phường Trấn Biên",
    neighborhood: "Khu phố 2",
    hint: "Tuyến đường Hà Huy Giáp",
    lat: 10.93763,
    lng: 106.82564,
  },
  {
    id: "tb-vo-thi-sau",
    label: "Đường Võ Thị Sáu, Thống Nhất, Trấn Biên",
    address: "Đường Võ Thị Sáu, Thống Nhất, Phường Trấn Biên",
    neighborhood: "Khu phố 4",
    hint: "Tuyến đường Võ Thị Sáu",
    lat: 10.94848,
    lng: 106.83447,
  },
  {
    id: "tb-pham-van-thuan",
    label: "Đường Phạm Văn Thuận, Phường Trấn Biên",
    address: "Đường Phạm Văn Thuận, Phường Trấn Biên",
    neighborhood: "Khu phố 2",
    hint: "Trục đường Phạm Văn Thuận",
    lat: 10.95688,
    lng: 106.82882,
  },
  {
    id: "tb-30-thang-4",
    label: "Đường 30 Tháng 4, Trung Dũng, Trấn Biên",
    address: "Đường 30 Tháng 4, Trung Dũng, Phường Trấn Biên",
    neighborhood: "Khu phố 3",
    hint: "Tuyến đường 30 Tháng 4",
    lat: 10.95308,
    lng: 106.82401,
  },
  {
    id: "tb-huynh-van-nghe",
    label: "Đường Huỳnh Văn Nghệ, Bửu Long, Trấn Biên",
    address: "Đường Huỳnh Văn Nghệ, Bửu Long, Phường Trấn Biên",
    neighborhood: "Khu phố 3",
    hint: "Tuyến đường ven Bửu Long - Huỳnh Văn Nghệ",
    lat: 10.97268,
    lng: 106.80078,
  },
  {
    id: "tb-dang-van-tron",
    label: "Đường Đặng Văn Trơn, Hiệp Hòa, Trấn Biên",
    address: "Đường Đặng Văn Trơn, Hiệp Hòa, Phường Trấn Biên",
    neighborhood: "Khu phố 4",
    hint: "Trục chính Cù lao Phố - Đặng Văn Trơn",
    lat: 10.93482,
    lng: 106.82943,
  },
  {
    id: "tb-tran-quoc-toan",
    label: "Đường Trần Quốc Toản, An Bình, Trấn Biên",
    address: "Đường Trần Quốc Toản, An Bình, Phường Trấn Biên",
    neighborhood: "Khu phố 4",
    hint: "Khu vực An Bình - Trần Quốc Toản",
    lat: 10.93585,
    lng: 106.85121,
  },
  {
    id: "tb-nguyen-van-tri",
    label: "Đường Nguyễn Văn Trị, Quang Vinh, Trấn Biên",
    address: "Đường Nguyễn Văn Trị, Quang Vinh, Phường Trấn Biên",
    neighborhood: "Khu phố 1",
    hint: "Tuyến ven sông Nguyễn Văn Trị",
    lat: 10.94561,
    lng: 106.81505,
  },
  {
    id: "tb-hung-dao-vuong",
    label: "Đường Hưng Đạo Vương, Trung Dũng, Trấn Biên",
    address: "Đường Hưng Đạo Vương, Trung Dũng, Phường Trấn Biên",
    neighborhood: "Khu phố 2",
    hint: "Tuyến đường Hưng Đạo Vương",
    lat: 10.95081,
    lng: 106.82414,
  },
  {
    id: "tb-nguyen-thanh-phuong",
    label: "Đường Nguyễn Thành Phương, Thống Nhất, Trấn Biên",
    address: "Đường Nguyễn Thành Phương, Thống Nhất, Phường Trấn Biên",
    neighborhood: "Khu phố 4",
    hint: "Tuyến đường Nguyễn Thành Phương",
    lat: 10.93985,
    lng: 106.83025,
  },
  {
    id: "tb-phan-chu-trinh",
    label: "Đường Phan Chu Trinh, Quang Vinh, Trấn Biên",
    address: "Đường Phan Chu Trinh, Quang Vinh, Phường Trấn Biên",
    neighborhood: "Khu phố 1",
    hint: "Tuyến đường Phan Chu Trinh",
    aliases: "phường Quang Vinh cũ, gần chợ Biên Hòa",
    lat: 10.94978,
    lng: 106.81775,
  },
  {
    id: "tb-cho-bien-hoa",
    label: "Chợ Biên Hòa, Đường Nguyễn Trãi, Trấn Biên",
    address: "Chợ Biên Hòa, Đường Nguyễn Trãi, Phường Trấn Biên",
    neighborhood: "Khu phố 1",
    hint: "Khu vực Chợ Biên Hòa (gần bờ kè Thanh Bình - Quang Vinh cũ)",
    aliases: "chợ Biên Hòa, Thanh Bình cũ, đường Nguyễn Trãi, gần bờ kè sông Đồng Nai",
    lat: 10.94628,
    lng: 106.81546,
  },
  {
    id: "tb-quang-truong-song-pho",
    label: "Quảng trường Sông Phố (Bờ kè Nguyễn Văn Trị), Trấn Biên",
    address: "Quảng trường Sông Phố, Đường Nguyễn Văn Trị, Phường Trấn Biên",
    neighborhood: "Khu phố 1",
    hint: "Bờ kè công viên ven sông Đồng Nai (Thanh Bình - Hòa Bình cũ)",
    aliases: "bờ kè sông Đồng Nai, công viên Nguyễn Văn Trị, công viên bờ kè, Sông Phố",
    lat: 10.94639,
    lng: 106.81823,
  },
  {
    id: "tb-dinh-tan-lan",
    label: "Đình Tân Lân (Khu Hòa Bình cũ), Trấn Biên",
    address: "Đình Tân Lân, Đường Nguyễn Văn Trị, Phường Trấn Biên",
    neighborhood: "Khu phố 1",
    hint: "Khu vực Đình Tân Lân ven sông, phường Hòa Bình cũ",
    aliases: "đình Tân Lân, phường Hòa Bình cũ, ven sông Hòa Bình",
    lat: 10.94733,
    lng: 106.81174,
  },
  {
    id: "tb-khu-hoa-binh-cu",
    label: "Khu Hòa Bình cũ (Đường Cách Mạng Tháng Tám - Nguyễn Văn Trị), Trấn Biên",
    address: "Khu vực Phường Hòa Bình cũ, Phường Trấn Biên",
    neighborhood: "Khu phố 1",
    hint: "Trung tâm khu Hòa Bình cũ, gần bờ kè và cầu Hóa An",
    aliases: "phường Hòa Bình cũ, khu Hòa Bình, công an Hòa Bình cũ",
    lat: 10.94794,
    lng: 106.81488,
  },
  {
    id: "tb-nga-tu-cau-hoa-an",
    label: "Ngã tư Cầu Hóa An (Cầu Mới), Trấn Biên",
    address: "Ngã tư Cầu Hóa An, Phường Trấn Biên",
    neighborhood: "Khu phố 1",
    hint: "Đầu Cầu Mới (Cầu Hóa An) nối Nguyễn Ái Quốc - Bửu Long",
    aliases: "cầu Mới, cầu Hóa An, ngã tư Cầu Hóa An, chân cầu Mới",
    lat: 10.95232,
    lng: 106.80927,
  },
  {
    id: "tb-bx-bien-hoa",
    label: "Bến xe Biên Hòa, Số 4 Nguyễn Ái Quốc, Trấn Biên",
    address: "Bến xe Biên Hòa, Số 4 Đường Nguyễn Ái Quốc, Phường Trấn Biên",
    neighborhood: "Khu phố 1",
    hint: "Khu vực Bến xe Biên Hòa, đầu đường Nguyễn Ái Quốc (Quang Vinh)",
    aliases: "bến xe Biên Hòa, bến xe cũ, bến xe Quang Vinh",
    lat: 10.95421,
    lng: 106.80911,
  },
  {
    id: "tb-vong-xoay-bien-hung",
    label: "Vòng xoay Biên Hùng (Khu Quyết Thắng - Trung Dũng cũ), Trấn Biên",
    address: "Vòng xoay Biên Hùng, Phường Trấn Biên",
    neighborhood: "Khu phố 2",
    hint: "Ngã tư / Vòng xoay trung tâm Biên Hùng",
    aliases: "vòng xoay Biên Hùng, bùng binh Biên Hùng, ngã tư Biên Hùng, phường Quyết Thắng cũ",
    lat: 10.95087,
    lng: 106.82198,
  },
  {
    id: "tb-khu-trung-dung-cu",
    label: "Khu Trung Dũng cũ (Đường 30 Tháng 4 - Hưng Đạo Vương), Trấn Biên",
    address: "Khu vực Trung Dũng cũ, Phường Trấn Biên",
    neighborhood: "Khu phố 2",
    hint: "Khu dân cư Trung Dũng cũ, giữa Hưng Đạo Vương và 30 Tháng 4",
    aliases: "phường Trung Dũng cũ, khu Trung Dũng, trung tâm văn hóa Trung Dũng, khu Quyết Thắng cũ",
    lat: 10.9553,
    lng: 106.82595,
  },
  {
    id: "tb-thpt-ngo-quyen",
    label: "Trường THPT Ngô Quyền, 328 Đường 30 Tháng 4, Trấn Biên",
    address: "Trường THPT Ngô Quyền, 328 Đường 30 Tháng 4, Phường Trấn Biên",
    neighborhood: "Khu phố 2",
    hint: "Cổng trường THPT Ngô Quyền, đường 30 Tháng 4",
    aliases: "trường Ngô Quyền, cấp 3 Ngô Quyền, 328 30 tháng 4",
    lat: 10.95413,
    lng: 106.82622,
  },
  {
    id: "tb-nha-tho-bien-hoa",
    label: "Nhà thờ Biên Hòa, Đường Phan Đình Phùng, Trấn Biên",
    address: "Nhà thờ Biên Hòa, Đường Phan Đình Phùng, Phường Trấn Biên",
    neighborhood: "Khu phố 1",
    hint: "Khu vực Nhà thờ trên đường Phan Đình Phùng (Thanh Bình - Quang Vinh cũ)",
    aliases: "nhà thờ Biên Hòa, đường Phan Đình Phùng, khu Thanh Bình cũ",
    lat: 10.95368,
    lng: 106.8183,
  },
  {
    id: "tb-coopmart-pvt",
    label: "Co.opmart Biên Hòa, Đường Phạm Văn Thuận, Trấn Biên",
    address: "Co.opmart Biên Hòa, Đường Phạm Văn Thuận, Phường Trấn Biên",
    neighborhood: "Khu phố 2",
    hint: "Siêu thị Co.opmart trên trục Phạm Văn Thuận",
    aliases: "siêu thị Co.opmart, Co.opmart Biên Hòa, ngã tư Vườn Mít đi vào Phạm Văn Thuận",
    lat: 10.95846,
    lng: 106.834,
  },
  {
    id: "tb-cho-buu-long",
    label: "Chợ Bửu Long, Đường N4, Trấn Biên",
    address: "Chợ Bửu Long, Đường N4, Phường Trấn Biên",
    neighborhood: "Khu phố 3",
    hint: "Khu vực Chợ Bửu Long (gần Bửu Long cũ)",
    aliases: "chợ Bửu Long, phường Bửu Long cũ",
    lat: 10.9557,
    lng: 106.80646,
  },
  {
    id: "tb-cho-hiep-hoa",
    label: "Chợ Đồn (Chợ Hiệp Hòa), Đường Đặng Văn Trơn, Cù lao Phố",
    address: "Chợ Hiệp Hòa, Đường Đặng Văn Trơn, Cù lao Phố, Phường Trấn Biên",
    neighborhood: "Khu phố 4",
    hint: "Chợ Hiệp Hòa (thường gọi là Chợ Đồn) bên Cù lao Phố",
    aliases: "chợ Đồn, chợ Hiệp Hòa, bên Cù lao Phố, xã Hiệp Hòa cũ",
    lat: 10.93082,
    lng: 106.83228,
  },
  {
    id: "tb-khu-thong-nhat-cu",
    label: "Khu Thống Nhất cũ (Đường Võ Thị Sáu - Nguyễn Thành Phương), Trấn Biên",
    address: "Khu vực Thống Nhất cũ, Phường Trấn Biên",
    neighborhood: "Khu phố 4",
    hint: "Khu dân cư Thống Nhất cũ gần trục Võ Thị Sáu",
    aliases: "phường Thống Nhất cũ, khu Thống Nhất, công an Thống Nhất cũ",
    lat: 10.95622,
    lng: 106.83623,
  },
];

const incidentPois: TranBienPoi[] = DEMO_INCIDENTS
  .filter((item) => CORE_INCIDENT_IDS.has(item.id))
  .map((item) => ({
    id: item.id,
    label: `${item.address} (${item.neighborhood})`,
    address: `${item.address}, Phường Trấn Biên`,
    neighborhood: item.neighborhood,
    hint: item.title,
    lat: item.lat,
    lng: item.lng,
  }));

export const TRAN_BIEN_POIS: TranBienPoi[] = [...incidentPois, ...VERIFIED_PUBLIC_POIS];

export const NEIGHBORHOOD_OPTIONS = [
  "Khu phố 1",
  "Khu phố 2",
  "Khu phố 3",
  "Khu phố 4",
] as const;

export function normalizeNeighborhood(value: unknown): string {
  if (typeof value !== "string") return "";
  const match = value.match(/khu\s*ph[ốo]\s*([1-4])/iu);
  if (match) return `Khu phố ${match[1]}`;
  return NEIGHBORHOOD_OPTIONS.includes(value as (typeof NEIGHBORHOOD_OPTIONS)[number]) ? value : "";
}

export function distanceMetersBetween(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const radius = 6371e3;
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const dPhi = ((lat2 - lat1) * Math.PI) / 180;
  const dLambda = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dPhi / 2) * Math.sin(dPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) * Math.sin(dLambda / 2);
  return radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
