export type BasemapKey = "normal" | "osm" | "satellite" | "administrative";

export const BASEMAP_CYCLE: BasemapKey[] = [
  "normal",
  "osm",
  "satellite",
  "administrative",
];

export const BASEMAPS: Record<
  BasemapKey,
  {
    label: string;
    url: string;
    subdomains?: string;
    maxNativeZoom?: number;
    attribution: string;
    overlayUrl?: string;
  }
> = {
  administrative: {
    label: "Bản đồ hành chính",
    url: "",
    attribution: "Ranh giới hành chính Tỉnh Đồng Nai",
  },
  normal: {
    label: "Bản đồ thường",
    url: "/api/map/tiles/positron/{z}/{x}/{y}{r}.png",
    maxNativeZoom: 20,
    attribution:
      '&copy; <a href="https://www.geoapify.com/">Geoapify</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
  osm: {
    label: "Bản đồ OSM",
    url: "/api/map/tiles/osm-bright/{z}/{x}/{y}{r}.png",
    maxNativeZoom: 20,
    attribution:
      '&copy; <a href="https://www.geoapify.com/">Geoapify</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
  satellite: {
    label: "Bản đồ vệ tinh",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    maxNativeZoom: 19,
    attribution: "&copy; Esri, Maxar, Earthstar Geographics",
  },
};
