const normalize = (value: string) => value.toLowerCase().normalize("NFD")
  .replace(/\p{Diacritic}/gu, "").replace(/đ/g, "d");

// Danh mục trong phụ lục quy định hạn mức giao đất của UBND thành phố, tháng 10/2026.
const wards = "Biên Hòa|Trấn Biên|Tam Hiệp|Long Bình|Trảng Dài|Hố Nai|Long Hưng|Bình Lộc|Bảo Vinh|Xuân Lập|Long Khánh|Hàng Gòn|Tân Triều|Phước Tân|Tam Phước|Nhơn Trạch|Long Thành|Trảng Bom|Trị An|Xuân Lộc|Dầu Giây|Tân Phú|Minh Hưng|Chơn Thành|Bình Long|An Lộc|Phước Bình|Phước Long|Đồng Xoài|Bình Phước|Đồng Phú|Tân Khai|Lộc Ninh";
const communes = "Đại Phước|Phước An|Phước Thái|Long Phước|Bình An|An Phước|An Viễn|Bình Minh|Bàu Hàm|Hưng Thịnh|Gia Kiệm|Thống Nhất|Xuân Quế|Xuân Đường|Cẩm Mỹ|Sông Ray|Xuân Đông|Xuân Định|Xuân Phú|Xuân Hòa|Xuân Thành|Xuân Bắc|La Ngà|Định Quán|Phú Vinh|Phú Hòa|Tà Lài|Nam Cát Tiên|Phú Lâm|Tân An|Thanh Sơn|Đak Lua|Phú Lý|Nha Bích|Tân Quan|Tân Hưng|Minh Đức|Lộc Thành|Lộc Hưng|Lộc Tấn|Lộc Thạnh|Lộc Quang|Tân Tiến|Thiện Hưng|Hưng Phước|Phú Nghĩa|Đa Kia|Bình Tân|Long Hà|Phú Riềng|Phú Trung|Thuận Lợi|Đồng Tâm|Tân Lợi|Phước Sơn|Nghĩa Trung|Bù Đăng|Thọ Sơn|Đak Nhau|Bom Bo|Bù Gia Mập|Đắk Ơ";

// Quyết định 19/2025/QĐ-TTg phân biệt hai xã có cùng tên sau khi bỏ dấu.
const localityCodes: Record<string, string> = { "Xã Lộc Thành": "25294", "Xã Lộc Thạnh": "25280" };

export const dongNaiLocalities = ([["Phường", wards], ["Xã", communes]] as const).flatMap(([kind, names]) =>
  names.split("|").sort((a, b) => a.localeCompare(b, "vi")).map((name) => {
    const label = `${kind} ${name}`;
    const slug = normalize(label).replace(/ /g, "-");
    const code = localityCodes[label];
    return { kind, label, id: code ? `${slug}-${code}` : slug };
  }));

const localityById = new Map(dongNaiLocalities.map((locality) => [locality.id, locality]));
const localitiesByAddress = new Map<string, typeof dongNaiLocalities>();
for (const locality of dongNaiLocalities) {
  const key = normalize(locality.label);
  const candidates = localitiesByAddress.get(key);
  if (candidates) candidates.push(locality);
  else localitiesByAddress.set(key, [locality]);
}
const addressPattern = new RegExp(
  `\\b(${[...localitiesByAddress.keys()].sort((a, b) => b.length - a.length).join("|")})(?=$|[\\s,.;])(?!\\s+\\d)`, "g",
);

export const TRAN_BIEN_ID = "phuong-tran-bien";
export const ALL_DONG_NAI = "all";
export const DONG_NAI_VIEW = { lat: 11.42, lng: 107.03, zoom: 8 };

export function getDongNaiLocality(id?: string) {
  return id ? localityById.get(id) : undefined;
}

export function localityFromAddress(address: string) {
  const original = address.toLowerCase().normalize("NFC");
  const matches = [...normalize(original).matchAll(addressPattern)];
  const match = matches[matches.length - 1];
  if (!match) return undefined;
  const candidates = localitiesByAddress.get(match[1]);
  if (candidates?.length === 1) return candidates[0].id;

  const originalLabel = original.slice(match.index, match.index + match[1].length);
  return candidates?.find(({ label }) => label.toLowerCase() === originalLabel)?.id;
}

export function incidentLocalityId(incident: { localityId?: string; address: string }) {
  return getDongNaiLocality(incident.localityId)?.id ?? localityFromAddress(incident.address);
}
