"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import Supercluster from "supercluster";
import {
  DONG_NAI_CENTER,
  type Incident as DemoIncident,
  IncidentCategory,
  CATEGORY_LABELS,
} from "@/lib/incidents-data";
import { masterDataService, type WardDto } from "@/services/master-data.service";
import { IncidentDetailPanel } from "./IncidentDetailPanel";
import { getAdditionalSupportCount, getPublicReportStatus } from "@/lib/report-progress";
import {
  Search,
  Crosshair,
  Maximize2,
  Minimize2,
  RotateCcw,
  ListFilter,
  AlertCircle,
  Layers,
} from "lucide-react";

import { BASEMAPS, BASEMAP_CYCLE, type BasemapKey } from "./basemaps";
import {
  assignAdministrativeColors,
  computeProvinceOutlineFromWards,
  computeWardLabelAnchor,
  createDongNaiFocusMaskLayer,
  DONG_NAI_BOUNDS,
  DONG_NAI_MAX_BOUNDS,
  formatWardMapLabel,
  installSafeLeafletCanvasPatch,
} from "./dong-nai-focus";
import {
  mapMapPointToIncident,
  mapPublicIssueToIncident,
} from "@/lib/api/issue.adapter";
import { calculateDistanceMeters } from "@/lib/incident-store";
import { issuesService } from "@/services/issues.service";
import type { Incident as StoredIncident } from "@/types/incident";

type Incident = DemoIncident | StoredIncident;

interface IncidentPointProps {
  id: string;
}

const mapKilometers = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 1,
});
const pointCountFormat = new Intl.NumberFormat("vi-VN");

function formatClusterCount(count: number): string {
  if (count >= 1000) {
    return `${(Math.round(count / 100) / 10).toString()}k`;
  }
  return String(count);
}

function getClusterStyle(count: number): { bg: string; size: number } {
  if (count >= 1000) return { bg: "#D0021B", size: 62 };
  if (count >= 200) return { bg: "#D0021B", size: 54 };
  if (count >= 50) return { bg: "#D0021B", size: 46 };
  if (count >= 20) return { bg: "#1565C0", size: 40 };
  return { bg: "#1565C0", size: 34 };
}

function getStatusPointColor(status: Incident["status"]): string {
  switch (status) {
    case "resolved":
      return "#1B9E5A";
    case "in_progress":
      return "#D49B1A";
    case "new":
    case "reopened":
      return "#D0021B";
    default:
      return "#64748B";
  }
}

export function IncidentMap({
  compact = false,
  onLocationFound,
  items,
  viewport,
  previewLimit,
  distanceOrigin,
  wards: wardsProp,
  selectedWardId: selectedWardIdProp,
  onSelectedWardChange,
  wardFocusNonce = 0,
}: {
  compact?: boolean;
  onLocationFound?: (location: { lat: number; lng: number }) => void;
  items?: Incident[];
  viewport?: { lat: number; lng: number; zoom: number };
  previewLimit?: number;
  distanceOrigin?: { lat: number; lng: number };
  wards?: WardDto[];
  selectedWardId?: string;
  onSelectedWardChange?: (wardPublicId: string) => void;
  wardFocusNonce?: number;
}) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const canvasRendererRef = useRef<L.Canvas | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const overlayLayerRef = useRef<L.TileLayer | null>(null);
  const focusMaskLayerRef = useRef<L.LayerGroup | null>(null);
  const wardBoundaryLayerRef = useRef<L.LayerGroup | null>(null);
  const wardLabelsLayerRef = useRef<L.LayerGroup | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const hadSelectedWardRef = useRef(false);

  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [detailCache, setDetailCache] = useState<Record<string, Incident>>({});
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [internalSelectedWardId, setInternalSelectedWardId] = useState<string>("all");
  const [internalWards, setInternalWards] = useState<WardDto[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewMode, setViewMode] = useState<"map" | "list">("map");
  const [basemapStyle, setBasemapStyle] = useState<BasemapKey>("normal");
  const [zoomLevel, setZoomLevel] = useState<number>(DONG_NAI_CENTER.zoom);
  const [mapViewportTick, setMapViewportTick] = useState(0);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);

  const wards = wardsProp ?? internalWards;
  const selectedWardId = selectedWardIdProp ?? internalSelectedWardId;
  const updateSelectedWard = useCallback(
    (nextWardId: string) => {
      if (selectedWardIdProp === undefined) {
        setInternalSelectedWardId(nextWardId);
      }
      onSelectedWardChange?.(nextWardId);
    },
    [onSelectedWardChange, selectedWardIdProp],
  );

  // Load Dong Nai wards (with GeoJSON boundaries) unless supplied by parent
  useEffect(() => {
    if (wardsProp !== undefined) return;
    let active = true;
    async function loadWards() {
      const res = await masterDataService.getWards({ includeBoundary: true });
      if (active && res.success) {
        setInternalWards(res.data);
      }
    }
    void loadWards();
    return () => {
      active = false;
    };
  }, [wardsProp]);

  // Load lightweight public map points (supports up to thousands of markers smoothly)
  useEffect(() => {
    if (items !== undefined) return;
    let active = true;
    async function loadPublicMap() {
      const res = await issuesService.getMapPoints({ limit: 5000 });
      if (active && res.success) {
        setIncidents(res.data.points.map(mapMapPointToIncident));
      }
    }
    void loadPublicMap();
    return () => {
      active = false;
    };
  }, [items]);

  const selectedWardObj = useMemo(
    () => wards.find((w) => w.publicId === selectedWardId) ?? null,
    [wards, selectedWardId],
  );

  const displayedIncidents = items ?? incidents;
  const filteredIncidents = useMemo(() => {
    const matches = displayedIncidents.filter((item) => {
      if (selectedCategory !== "all" && item.category !== selectedCategory)
        return false;
      if (selectedStatus !== "all" && item.status !== selectedStatus)
        return false;
      if (selectedWardObj) {
        const matchById = item.wardPublicId === selectedWardObj.publicId;
        const matchByName =
          item.neighborhood.trim().toLowerCase() ===
          selectedWardObj.name.trim().toLowerCase();
        if (!matchById && !matchByName) return false;
      }
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchTitle = item.title.toLowerCase().includes(query);
        const matchAddress = item.address.toLowerCase().includes(query);
        const matchCode = item.code.toLowerCase().includes(query);
        const matchWard = item.neighborhood.toLowerCase().includes(query);
        if (!matchTitle && !matchAddress && !matchCode && !matchWard)
          return false;
      }
      return true;
    });
    return compact && !isFullscreen
      ? matches.slice(0, previewLimit ?? matches.length)
      : matches;
  }, [
    displayedIncidents,
    selectedCategory,
    selectedStatus,
    selectedWardObj,
    searchQuery,
    compact,
    isFullscreen,
    previewLimit,
  ]);

  const incidentById = useMemo(
    () => new Map(filteredIncidents.map((item) => [item.id, item])),
    [filteredIncidents],
  );

  // Build Supercluster spatial index (fast KDBush clustering up to 10k+ points)
  const clusterIndex = useMemo(() => {
    const index = new Supercluster<IncidentPointProps>({
      radius: 55,
      maxZoom: 15,
      minPoints: 2,
    });

    const features: Parameters<Supercluster<IncidentPointProps>["load"]>[0] =
      filteredIncidents
      .filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng))
      .map((item) => ({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [item.lng, item.lat],
        },
        properties: { id: item.id },
      }));

    index.load(features);
    return index;
  }, [filteredIncidents]);

  const handleSelectIncident = useCallback(async (item: Incident) => {
    setSelectedIncident(item);
    mapInstanceRef.current?.setView(
      [item.lat, item.lng],
      Math.max(mapInstanceRef.current.getZoom(), 16),
      { animate: true },
    );

    if (!item.description && !item.imageUrl) {
      const res = await issuesService.getDetail(item.code || item.id);
      if (res.success) {
        const enriched = mapPublicIssueToIncident(res.data);
        setDetailCache((prev) => ({ ...prev, [enriched.id]: enriched }));
        setSelectedIncident((curr) =>
          curr?.id === enriched.id ? enriched : curr,
        );
      }
    }
  }, []);

  const handleSelectRef = useRef(handleSelectIncident);
  handleSelectRef.current = handleSelectIncident;

  // Initialize Leaflet with Canvas renderer for thousands of smooth single points
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    installSafeLeafletCanvasPatch();
    const initialCenter = viewport ?? DONG_NAI_CENTER;
    const map = L.map(mapContainerRef.current, {
      center: [initialCenter.lat, initialCenter.lng],
      zoom: initialCenter.zoom,
      zoomControl: false,
      attributionControl: true,
      preferCanvas: true,
      dragging: true,
      touchZoom: true,
      scrollWheelZoom: true,
      maxZoom: 19,
      minZoom: 9,
      maxBounds: DONG_NAI_MAX_BOUNDS,
      maxBoundsViscosity: 0.9,
    });

    const canvasRenderer = L.canvas({ padding: 0.5 });
    canvasRendererRef.current = canvasRenderer;

    const cfg = BASEMAPS.normal;
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      ...(cfg.subdomains ? { subdomains: cfg.subdomains } : {}),
      maxNativeZoom: cfg.maxNativeZoom ?? 19,
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({ position: "bottomright" }).addTo(map);

    map.on("zoomend", () => {
      setZoomLevel(Math.round(map.getZoom()));
      setMapViewportTick((t) => t + 1);
    });
    map.on("moveend", () => {
      setMapViewportTick((t) => t + 1);
    });

    const labelPane = map.createPane("wardLabelsPane");
    labelPane.style.zIndex = "430";
    labelPane.style.pointerEvents = "none";

    focusMaskLayerRef.current = createDongNaiFocusMaskLayer().addTo(map);
    wardBoundaryLayerRef.current = L.layerGroup().addTo(map);
    wardLabelsLayerRef.current = L.layerGroup().addTo(map);
    const layerGroup = L.layerGroup().addTo(map);
    markersLayerRef.current = layerGroup;
    mapInstanceRef.current = map;

    if (!viewport) {
      map.fitBounds(DONG_NAI_BOUNDS, { padding: [20, 20], maxZoom: 11 });
    }

    return () => {
      map.stop();
      userMarkerRef.current = null;
      focusMaskLayerRef.current = null;
      wardBoundaryLayerRef.current = null;
      wardLabelsLayerRef.current = null;
      markersLayerRef.current = null;
      tileLayerRef.current = null;
      overlayLayerRef.current = null;
      mapInstanceRef.current = null;
      canvasRendererRef.current = null;
      map.remove();
    };
    // Initialized once; viewport & compact props are synchronized in effects below.
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !viewport) return;
    map.setView([viewport.lat, viewport.lng], viewport.zoom, { animate: true });
  }, [viewport]);

  const wardColorMap = useMemo(
    () => assignAdministrativeColors(wards),
    [wards],
  );

  const wardLabelMeta = useMemo(
    () =>
      wards.map((ward) => {
        const [minLng, minLat, maxLng, maxLat] = ward.bbox;
        const area =
          Math.max(0, maxLng - minLng) * Math.max(0, maxLat - minLat);
        return {
          ward,
          anchor: computeWardLabelAnchor(ward),
          area,
        };
      }),
    [wards],
  );

  // Keep province outline / dim mask synchronized with loaded wards and basemap mode
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    focusMaskLayerRef.current?.remove();
    const outline =
      wards.length > 0 ? computeProvinceOutlineFromWards(wards) : undefined;
    const showDimMask = basemapStyle !== "administrative";
    focusMaskLayerRef.current = createDongNaiFocusMaskLayer(
      outline,
      showDimMask,
    ).addTo(map);
  }, [wards, basemapStyle]);

  // Render colored Dong Nai ward & commune GeoJSON polygons
  useEffect(() => {
    const map = mapInstanceRef.current;
    const boundaryLayer = wardBoundaryLayerRef.current;
    if (!map || !boundaryLayer) return;

    const isAdminCanvas = basemapStyle === "administrative";
    const hasSelection = Boolean(selectedWardObj);

    boundaryLayer.clearLayers();
    for (const ward of wards) {
      if (!ward.boundaryGeoJson) continue;
      const isSelected = selectedWardObj?.publicId === ward.publicId;
      const isWardUnit = ward.unitType === "WARD";
      const fillColor = wardColorMap.get(ward.publicId) ?? "#B7E4F9";

      const baseStyle: L.PathOptions = isAdminCanvas
        ? {
            color: isSelected
              ? "#023E8A"
              : isWardUnit
                ? "#0369A1"
                : "#475569",
            weight: isSelected ? 2.8 : isWardUnit ? 1.25 : 0.95,
            opacity: isSelected ? 1 : 0.78,
            fillColor,
            fillOpacity: isSelected ? 1 : hasSelection ? 0.45 : 0.92,
          }
        : {
            color: isSelected
              ? "#023E8A"
              : isWardUnit
                ? "#0369A1"
                : "#334155",
            weight: isSelected ? 2.8 : isWardUnit ? 1.4 : 1.0,
            opacity: isSelected ? 0.98 : 0.72,
            fillColor,
            fillOpacity: isSelected ? 0.45 : hasSelection ? 0.16 : 0.36,
          };

      const geoLayer = L.geoJSON(
        {
          type: "Feature",
          properties: { name: ward.name },
          geometry: ward.boundaryGeoJson,
        } as GeoJSON.Feature,
        {
          style: baseStyle,
          interactive: !compact,
        },
      );
      if (!compact) {
        geoLayer.bindTooltip(ward.name, { sticky: true });
        geoLayer.on("mouseover", () => {
          if (!isSelected) {
            geoLayer.setStyle({
              weight: 2.2,
              opacity: 1,
              fillOpacity: isAdminCanvas ? 1 : 0.52,
            });
          }
        });
        geoLayer.on("mouseout", () => {
          geoLayer.setStyle(baseStyle);
        });
        geoLayer.on("click", () => {
          updateSelectedWard(ward.publicId);
        });
      }
      geoLayer.addTo(boundaryLayer);
      if (isSelected) {
        geoLayer.bringToFront();
      }
    }
  }, [wards, selectedWardObj, compact, updateSelectedWard, basemapStyle, wardColorMap]);

  // Render collision-free, prominent ward & commune labels inside polygons
  useEffect(() => {
    const map = mapInstanceRef.current;
    const labelsLayer = wardLabelsLayerRef.current;
    if (!map || !labelsLayer) return;

    labelsLayer.clearLayers();
    if (wardLabelMeta.length === 0) return;

    const fullNames = zoomLevel >= 12;
    const prioritized = [...wardLabelMeta].sort((a, b) => {
      const aSel = selectedWardObj?.publicId === a.ward.publicId ? 1 : 0;
      const bSel = selectedWardObj?.publicId === b.ward.publicId ? 1 : 0;
      if (aSel !== bSel) return bSel - aSel;
      if (b.area !== a.area) return b.area - a.area;
      return a.ward.name.localeCompare(b.ward.name, "vi");
    });

    const placedBoxes: Array<{ x1: number; y1: number; x2: number; y2: number }> =
      [];

    for (const { ward, anchor } of prioritized) {
      const isSelected = selectedWardObj?.publicId === ward.publicId;
      const isWardUnit = ward.unitType === "WARD";
      const labelText = formatWardMapLabel(ward, fullNames || isSelected);
      const pt = map.latLngToContainerPoint(anchor);

      const estW = Math.max(54, labelText.length * 6.5 + 14);
      const estH = isSelected ? 24 : 20;
      const box = {
        x1: pt.x - estW / 2 - 4,
        y1: pt.y - estH / 2 - 3,
        x2: pt.x + estW / 2 + 4,
        y2: pt.y + estH / 2 + 3,
      };

      const collides =
        !isSelected &&
        placedBoxes.some(
          (b) =>
            !(
              box.x2 < b.x1 ||
              box.x1 > b.x2 ||
              box.y2 < b.y1 ||
              box.y1 > b.y2
            ),
        );
      if (collides) continue;
      placedBoxes.push(box);

      const safeText = labelText
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");

      const pillStyle = isSelected
        ? "background:rgba(3,4,94,0.94);color:#ffffff;border:1.5px solid #48CAE4;box-shadow:0 3px 10px rgba(3,4,94,0.35);font-weight:800;font-size:11.5px;padding:2px 8px;"
        : isWardUnit
          ? "background:rgba(255,255,255,0.92);color:#B91C1C;border:1px solid rgba(185,28,28,0.28);box-shadow:0 1px 4px rgba(15,23,42,0.16);font-weight:800;font-size:10.5px;padding:1.5px 6px;"
          : "background:rgba(255,255,255,0.88);color:#0F172A;border:1px solid rgba(15,23,42,0.18);box-shadow:0 1px 4px rgba(15,23,42,0.14);font-weight:700;font-size:10.5px;padding:1.5px 6px;";

      const icon = L.divIcon({
        className: "cham-pho-ward-label-wrapper",
        html: `<div style="transform:translate(-50%,-50%);white-space:nowrap;border-radius:9999px;line-height:1.25;letter-spacing:0.01em;pointer-events:none;font-family:system-ui,-apple-system,sans-serif;${pillStyle}">${safeText}</div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      L.marker(anchor, {
        icon,
        pane: "wardLabelsPane",
        interactive: false,
        keyboard: false,
      }).addTo(labelsLayer);
    }
  }, [
    wardLabelMeta,
    selectedWardObj,
    zoomLevel,
    mapViewportTick,
    basemapStyle,
  ]);

  // Move map to the selected ward (or back to province view when cleared)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (selectedWardObj) {
      hadSelectedWardRef.current = true;
      const [minLng, minLat, maxLng, maxLat] = selectedWardObj.bbox;
      if (
        Number.isFinite(minLng) &&
        Number.isFinite(minLat) &&
        Number.isFinite(maxLng) &&
        Number.isFinite(maxLat)
      ) {
        map.fitBounds(
          [
            [minLat, minLng],
            [maxLat, maxLng],
          ],
          { padding: [28, 28], maxZoom: 15, animate: true },
        );
      } else {
        map.setView(
          [selectedWardObj.centerLat, selectedWardObj.centerLng],
          selectedWardObj.defaultZoom || 14,
          { animate: true },
        );
      }
      return;
    }

    if (hadSelectedWardRef.current) {
      hadSelectedWardRef.current = false;
      if (viewport) {
        map.setView([viewport.lat, viewport.lng], viewport.zoom, { animate: true });
      } else {
        map.fitBounds(DONG_NAI_BOUNDS, {
          padding: [20, 20],
          maxZoom: 11,
          animate: true,
        });
      }
    }
  }, [selectedWardObj, wardFocusNonce, viewport]);

  useEffect(() => {
    if (!compact) return;
    const map = mapInstanceRef.current;
    if (!map) return;
    map.scrollWheelZoom.enable();
    map.dragging.enable();
    map.touchZoom.enable();
  }, [compact, isFullscreen]);

  // Switch basemap tiles cleanly ("Bản đồ hành chính" -> "Bản đồ thường" -> "Bản đồ vệ tinh")
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    tileLayerRef.current?.remove();
    tileLayerRef.current = null;
    overlayLayerRef.current?.remove();
    overlayLayerRef.current = null;

    const cfg = BASEMAPS[basemapStyle];
    if (!cfg.url) return;

    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      ...(cfg.subdomains ? { subdomains: cfg.subdomains } : {}),
      maxNativeZoom: cfg.maxNativeZoom ?? 19,
      maxZoom: 19,
    }).addTo(map);

    if (cfg.overlayUrl) {
      overlayLayerRef.current = L.tileLayer(cfg.overlayUrl, {
        maxNativeZoom: 19,
        maxZoom: 19,
      }).addTo(map);
    }
  }, [basemapStyle]);

  // Render Supercluster buckets + Canvas circleMarkers for visible viewport
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    const renderer = canvasRendererRef.current;
    if (!map || !layer || !renderer) return;

    layer.clearLayers();

    const bounds = map.getBounds();
    const bbox: [number, number, number, number] = [
      bounds.getWest(),
      bounds.getSouth(),
      bounds.getEast(),
      bounds.getNorth(),
    ];
    const currentZoom = Math.round(map.getZoom());
    const clusters = clusterIndex.getClusters(bbox, currentZoom);

    for (const feature of clusters) {
      const [lng, lat] = feature.geometry.coordinates;
      const props = feature.properties;

      if ("cluster" in props && props.cluster) {
        const count = props.point_count;
        const clusterId = props.cluster_id;
        const { bg, size } = getClusterStyle(count);
        const label = formatClusterCount(count);

        const icon = L.divIcon({
          className: "cham-pho-cluster-icon",
          html: `
            <div
              style="width:${size}px;height:${size}px;background:${bg};border:2.5px solid #ffffff;"
              class="rounded-full flex items-center justify-center text-white font-sans font-bold text-xs shadow-lg cursor-pointer hover:scale-105 transition-transform"
            >
              ${label}
            </div>
          `,
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        });

        const clusterMarker = L.marker([lat, lng], { icon });
        clusterMarker.on("click", () => {
          const expansionZoom = Math.min(
            clusterIndex.getClusterExpansionZoom(clusterId),
            17,
          );
          map.setView([lat, lng], expansionZoom, { animate: true });
        });
        clusterMarker.addTo(layer);
        continue;
      }

      const item = incidentById.get(props.id);
      if (!item) continue;

      const isSelected = selectedIncident?.id === item.id;
      const fillColor = getStatusPointColor(item.status);

      if (isSelected) {
        L.circleMarker([lat, lng], {
          renderer,
          radius: 15,
          color: "#00B4D8",
          weight: 2,
          fillColor: "#00B4D8",
          fillOpacity: 0.25,
          interactive: false,
        }).addTo(layer);
      }

      const pointMarker = L.circleMarker([lat, lng], {
        renderer,
        radius: isSelected ? 9.5 : 6.5,
        color: isSelected ? "#03045E" : "#ffffff",
        weight: isSelected ? 3 : 2,
        fillColor,
        fillOpacity: 1,
      });

      const tooltip = L.DomUtil.create(
        "div",
        "p-0.5 font-sans text-xs max-w-[220px]",
      );
      L.DomUtil.create("strong", "block leading-snug", tooltip).textContent =
        item.title;
      L.DomUtil.create(
        "span",
        "block text-[11px] opacity-80 mt-0.5",
        tooltip,
      ).textContent = `${item.categoryLabel} · ${
        items ? getPublicReportStatus(item) : item.statusLabel
      }`;

      pointMarker.bindTooltip(tooltip, {
        direction: "top",
        offset: [0, -8],
        opacity: 0.96,
        className: "cham-pho-marker-tooltip",
      });

      pointMarker.on("click", () => {
        void handleSelectRef.current(item);
      });

      pointMarker.addTo(layer);
    }
  }, [
    clusterIndex,
    incidentById,
    items,
    mapViewportTick,
    selectedIncident?.id,
  ]);

  const handleLocateMe = () => {
    setIsLocating(true);
    setLocationError(null);

    if (!navigator.geolocation) {
      setLocationError("Trình duyệt không hỗ trợ định vị GPS");
      setIsLocating(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const { latitude, longitude } = pos.coords;
        const map = mapInstanceRef.current;
        if (!map) return;
        onLocationFound?.({ lat: latitude, lng: longitude });
        map.setView([latitude, longitude], 16, { animate: true });

        if (userMarkerRef.current) {
          userMarkerRef.current.setLatLng([latitude, longitude]);
        } else {
          const userIcon = L.divIcon({
            className: "user-loc-marker",
            html: `
              <div class="relative flex items-center justify-center w-6 h-6">
                <div class="absolute inset-0 rounded-full animate-ping bg-[#00B4D8] opacity-75"></div>
                <div class="relative z-10 w-4 h-4 rounded-full bg-[#1565C0] border-2 border-white shadow-md"></div>
              </div>
            `,
            iconSize: [24, 24],
            iconAnchor: [12, 12],
          });
          userMarkerRef.current = L.marker([latitude, longitude], {
            icon: userIcon,
          }).addTo(map);
        }
      },
      () => {
        setIsLocating(false);
        setLocationError("Không thể truy cập GPS thiết bị");
      },
      { timeout: 8000, enableHighAccuracy: true },
    );
  };

  const handleResetView = () => {
    updateSelectedWard("all");
    if (viewport) {
      mapInstanceRef.current?.setView(
        [viewport.lat, viewport.lng],
        viewport.zoom,
        { animate: true },
      );
    } else {
      mapInstanceRef.current?.fitBounds(DONG_NAI_BOUNDS, {
        padding: [20, 20],
        maxZoom: 11,
        animate: true,
      });
    }
  };

  const toggleFullscreen = () => {
    if (compact) {
      setIsFullscreen((open) => !open);
      return;
    }
    const el = mapContainerRef.current?.parentElement;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      mapInstanceRef.current?.invalidateSize();
    }, 80);
    if (!compact || !isFullscreen) return () => clearTimeout(timer);

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsFullscreen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [compact, isFullscreen]);

  useEffect(() => {
    if (viewMode !== "map") return;
    const rafId = requestAnimationFrame(() => mapInstanceRef.current?.invalidateSize());
    return () => cancelAnimationFrame(rafId);
  }, [viewMode]);

  const handleSupportSuccess = (id: string) => {
    setIncidents((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, confirmationsCount: item.confirmationsCount + 1 }
          : item,
      ),
    );
    setDetailCache((prev) =>
      prev[id]
        ? {
            ...prev,
            [id]: {
              ...prev[id],
              confirmationsCount: prev[id].confirmationsCount + 1,
            },
          }
        : prev,
    );
  };

  const activeIncident = useMemo(() => {
    if (!selectedIncident) return null;
    return (
      detailCache[selectedIncident.id] ??
      filteredIncidents.find(({ id }) => id === selectedIncident.id) ??
      selectedIncident
    );
  }, [detailCache, filteredIncidents, selectedIncident]);
  return (
    <div
      className={`relative w-full overflow-hidden bg-[#F6FCFE] dark:bg-[#041646] ${compact ? "" : "transition-all"} ${
        isFullscreen
          ? "h-screen fixed inset-0 z-[9999] rounded-none"
          : compact
            ? "h-[var(--map-height,420px)] rounded-md"
            : "h-[520px] sm:h-[640px] lg:h-[740px] 2xl:h-[800px] rounded-xl"
      }`}
    >
      {compact && !isFullscreen && (
        <div className="absolute top-2 left-2 right-2 z-[450] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto inline-flex min-h-10 items-center rounded-lg bg-white/95 px-3 text-xs sm:text-sm font-bold text-[#102f4e] shadow-md border border-slate-200/80 tabular-nums">
            {pointCountFormat.format(filteredIncidents.length)} điểm phản ánh
          </div>
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={handleLocateMe}
              disabled={isLocating}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white/95 px-2.5 text-xs sm:text-sm font-semibold text-[#102f4e] shadow-md cursor-pointer"
            >
              <Crosshair className="size-4" aria-hidden="true" />
              <span>{isLocating ? "Đang định vị…" : "Vị trí của tôi"}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setBasemapStyle(
                  (prev) =>
                    BASEMAP_CYCLE[
                      (BASEMAP_CYCLE.indexOf(prev) + 1) % BASEMAP_CYCLE.length
                    ],
                )
              }
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white/95 px-2.5 text-xs font-semibold text-[#102f4e] shadow-md cursor-pointer"
            >
              <Layers className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">
                {BASEMAPS[basemapStyle].label}
              </span>
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label="Mở bản đồ toàn màn hình"
              className="grid min-h-10 min-w-10 place-items-center rounded-lg border border-slate-200 bg-white/95 text-[#102f4e] shadow-md cursor-pointer"
            >
              <Maximize2 className="size-4" />
            </button>
          </div>
        </div>
      )}
      <div
        hidden={compact && !isFullscreen}
        className={
          compact && !isFullscreen
            ? "hidden"
            : "absolute top-2.5 sm:top-4 inset-x-2.5 sm:inset-x-4 z-[450] flex flex-col gap-1.5 sm:gap-2.5 pointer-events-none"
        }
      >
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-1.5 sm:gap-2.5 pointer-events-auto">
          {/* Row 1 on mobile / Left group on desktop: Point count + Search + Mobile List toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0 sm:min-w-[240px]">
            <div className="px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-lg sm:rounded-xl bg-white/95 dark:bg-[#03045E]/92 backdrop-blur-md border border-slate-200/80 dark:border-[#48CAE4]/30 text-xs sm:text-sm font-bold text-[#03045E] dark:text-white shadow-md tabular-nums shrink-0 whitespace-nowrap">
              {pointCountFormat.format(filteredIncidents.length)}{" "}
              <span className="sm:hidden">điểm</span>
              <span className="hidden sm:inline">điểm phản ánh</span>
            </div>

            <div className="relative flex-1 min-w-0 sm:max-w-sm">
              <Search className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0077B6]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm đường, mã..."
                aria-label="Tìm tuyến đường, mã hồ sơ"
                className="w-full pl-8 sm:pl-9 pr-10 sm:pr-12 py-1.5 sm:py-2 rounded-lg sm:rounded-xl bg-white/95 dark:bg-[#03045E]/92 backdrop-blur-md border border-slate-200/80 dark:border-[#48CAE4]/30 text-xs sm:text-sm text-[#03045E] dark:text-white placeholder:text-[#23537A]/60 dark:placeholder:text-[#90E0EF]/60 shadow-md focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 text-[11px] sm:text-xs font-mono font-bold text-[#0077B6] dark:text-[#48CAE4] hover:underline cursor-pointer"
                >
                  Xóa
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setViewMode(viewMode === "map" ? "list" : "map")}
              className="sm:hidden h-8 px-2.5 rounded-lg text-xs font-bold bg-[#03045E] dark:bg-[#0077B6] text-white shadow-md inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ListFilter className="w-3.5 h-3.5" />
              <span>{viewMode === "map" ? "Danh sách" : "Bản đồ"}</span>
            </button>
          </div>

          {/* Row 2 on mobile (Ward dropdown + compact utility buttons on 1 line) / Right group on desktop */}
          <div className="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2 min-w-0">
            {wards.length > 0 && (
              <select
                aria-label="Lọc theo phường/xã tỉnh Đồng Nai"
                value={selectedWardId}
                onChange={(e) => updateSelectedWard(e.target.value)}
                className="flex-1 min-w-0 sm:flex-none sm:max-w-[220px] truncate px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg sm:rounded-xl bg-white/95 dark:bg-[#03045E]/92 backdrop-blur-md border border-slate-200/80 dark:border-[#48CAE4]/30 text-xs sm:text-sm font-semibold text-[#03045E] dark:text-white shadow-md focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
              >
                <option value="all">Tất cả phường/xã ({wards.length})</option>
                {wards.map((ward) => (
                  <option key={ward.publicId} value={ward.publicId}>
                    {ward.name}
                  </option>
                ))}
              </select>
            )}

            {/* Map Utility Controls (GPS + Basemap + Reset + Fullscreen + Desktop List) */}
            <div className="flex items-center gap-0.5 sm:gap-1 p-1 sm:p-1.5 rounded-lg sm:rounded-xl bg-white/95 dark:bg-[#03045E]/92 backdrop-blur-md border border-slate-200/80 dark:border-[#48CAE4]/30 shadow-md shrink-0">
              <button
                type="button"
                onClick={handleLocateMe}
                disabled={isLocating}
                title="Định vị vị trí hiện tại"
                aria-label="Định vị vị trí hiện tại"
                className="h-7 w-7 sm:h-9 sm:w-9 rounded-md sm:rounded-lg text-[#023E8A] dark:text-[#CAF0F8] hover:text-[#0077B6] hover:bg-[#EAF8FD] dark:hover:bg-white/10 transition-colors inline-flex items-center justify-center cursor-pointer"
              >
                <Crosshair
                  className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isLocating ? "animate-spin text-[#00B4D8]" : ""}`}
                />
              </button>

              <button
                type="button"
                onClick={() =>
                  setBasemapStyle(
                    (prev) =>
                      BASEMAP_CYCLE[
                        (BASEMAP_CYCLE.indexOf(prev) + 1) % BASEMAP_CYCLE.length
                      ],
                  )
                }
                title={`Đổi lớp nền (${BASEMAPS[basemapStyle].label})`}
                aria-label={`Đổi lớp nền (${BASEMAPS[basemapStyle].label})`}
                className="h-7 px-2 sm:h-9 sm:px-2.5 rounded-md sm:rounded-lg text-xs font-semibold text-[#023E8A] dark:text-[#CAF0F8] hover:bg-[#EAF8FD] dark:hover:bg-white/10 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-[#0077B6] dark:text-[#48CAE4]" />
                <span className="hidden sm:inline">{BASEMAPS[basemapStyle].label}</span>
              </button>

              <button
                type="button"
                onClick={handleResetView}
                title="Đưa về góc nhìn toàn tỉnh Đồng Nai"
                aria-label="Đưa về góc nhìn toàn tỉnh Đồng Nai"
                className="h-7 w-7 sm:h-9 sm:w-9 rounded-md sm:rounded-lg text-[#023E8A] dark:text-[#CAF0F8] hover:text-[#0077B6] hover:bg-[#EAF8FD] dark:hover:bg-white/10 transition-colors inline-flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                title={isFullscreen ? "Thu nhỏ" : "Toàn màn hình"}
                aria-label={isFullscreen ? "Thu nhỏ bản đồ" : "Mở bản đồ toàn màn hình"}
                className="h-7 w-7 sm:h-9 sm:w-9 rounded-md sm:rounded-lg text-[#023E8A] dark:text-[#CAF0F8] hover:text-[#0077B6] hover:bg-[#EAF8FD] dark:hover:bg-white/10 transition-colors inline-flex items-center justify-center cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                )}
              </button>

              <span className="hidden sm:block h-5 w-px bg-[#0096C7]/20 mx-0.5" aria-hidden="true" />

              <button
                type="button"
                onClick={() => setViewMode(viewMode === "map" ? "list" : "map")}
                className="hidden sm:inline-flex h-9 px-3 rounded-lg text-xs font-bold bg-[#03045E] dark:bg-[#0077B6] text-white hover:bg-[#023E8A] dark:hover:bg-[#0096C7] shadow-sm transition-colors items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ListFilter className="w-4 h-4" />
                <span>{viewMode === "map" ? "Danh sách" : "Bản đồ"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Category & Status Filter Pills (scrollbar hidden cleanly on mobile) */}
        <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pointer-events-auto">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all shadow-sm cursor-pointer ${
              selectedCategory === "all"
                ? "bg-[#03045E] dark:bg-[#48CAE4] text-white dark:text-[#03045E]"
                : "bg-white/95 dark:bg-[#03045E]/88 text-[#023E8A] dark:text-[#CAF0F8] hover:bg-[#EAF8FD] border border-slate-200/80"
            }`}
          >
            Tất cả ({displayedIncidents.length})
          </button>

          {(Object.keys(CATEGORY_LABELS) as IncidentCategory[]).map((cat) => {
            const count = displayedIncidents.filter(
              (i) => i.category === cat,
            ).length;
            const isSelected = selectedCategory === cat;
            return (
              <button
                type="button"
                key={cat}
                onClick={() => setSelectedCategory(isSelected ? "all" : cat)}
                className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all shadow-sm flex items-center gap-1 sm:gap-1.5 cursor-pointer ${
                  isSelected
                    ? "bg-[#0077B6] text-white font-bold shadow-md"
                    : "bg-white/95 dark:bg-[#03045E]/88 text-[#03045E] dark:text-[#CAF0F8] hover:bg-[#EAF8FD] border border-slate-200/80"
                }`}
              >
                <span>{CATEGORY_LABELS[cat]}</span>
                <span className="opacity-75 text-[11px] font-mono tabular-nums">
                  ({count})
                </span>
              </button>
            );
          })}

          {!items && (
            <>
              <div className="h-4 w-px bg-[#0077B6]/25 mx-1 shrink-0" />

              <button
                type="button"
                onClick={() =>
                  setSelectedStatus(
                    selectedStatus === "resolved" ? "all" : "resolved",
                  )
                }
                className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all shadow-sm flex items-center gap-1 sm:gap-1.5 cursor-pointer ${
                  selectedStatus === "resolved"
                    ? "bg-[#1B9E5A] text-white font-bold"
                    : "bg-white/95 dark:bg-[#03045E]/88 text-[#1B9E5A] dark:text-emerald-300 border border-[#1B9E5A]/30"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-[#1B9E5A]" />
                <span>Đã xử lý</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setSelectedStatus(
                    selectedStatus === "in_progress" ? "all" : "in_progress",
                  )
                }
                className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all shadow-sm flex items-center gap-1 sm:gap-1.5 cursor-pointer ${
                  selectedStatus === "in_progress"
                    ? "bg-[#D49B1A] text-white font-bold"
                    : "bg-white/95 dark:bg-[#03045E]/88 text-[#B45309] dark:text-amber-300 border border-[#D49B1A]/35"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-[#D49B1A]" />
                <span>Đang xử lý</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setSelectedStatus(selectedStatus === "new" ? "all" : "new")
                }
                className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all shadow-sm flex items-center gap-1 sm:gap-1.5 cursor-pointer ${
                  selectedStatus === "new"
                    ? "bg-[#D0021B] text-white font-bold"
                    : "bg-white/95 dark:bg-[#03045E]/88 text-[#D0021B] dark:text-rose-300 border border-[#D0021B]/30"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-[#D0021B]" />
                <span>Mới tiếp nhận</span>
              </button>
            </>
          )}
        </div>
      </div>

      {locationError && (
        <div className="absolute top-28 left-5 z-[460] px-4 py-2.5 rounded-xl bg-white dark:bg-[#041646] border border-rose-300 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2 shadow-xl">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{locationError}</span>
          <button
            type="button"
            onClick={() => setLocationError(null)}
            className="ml-2 font-bold hover:underline cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Leaflet Canvas + Supercluster Map */}
      <div
        ref={mapContainerRef}
        style={
          basemapStyle === "administrative"
            ? { background: "#F1F6FA" }
            : undefined
        }
        className={`w-full h-full ${viewMode === "list" ? "hidden" : "block"}`}
      />

      {/* Accessible List View Mode */}
      {viewMode === "list" && (
        <div className="w-full h-full pt-[124px] sm:pt-32 pb-8 px-3 sm:px-8 overflow-y-auto bg-[#F6FCFE] dark:bg-[#020824]">
          <div className="max-w-5xl mx-auto space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-[#0077B6]/15">
              <p className="text-sm font-bold text-[#03045E] dark:text-white">
                Hiển thị {filteredIncidents.length} phản ánh hiện trường
              </p>
              <button
                type="button"
                onClick={() => setViewMode("map")}
                className="text-xs font-bold text-[#0077B6] dark:text-[#48CAE4] hover:underline cursor-pointer"
              >
                Quay lại bản đồ tương tác
              </button>
            </div>

            {filteredIncidents.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  void handleSelectIncident(item);
                  setViewMode("map");
                }}
                className="p-4 rounded-2xl bg-white dark:bg-[#041646] border border-[#0077B6]/15 hover:border-[#00B4D8] hover:shadow-md transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-[#0077B6] dark:text-[#48CAE4]">
                      {item.code}
                    </span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#EAF8FD] dark:bg-[#023E8A] text-[#023E8A] dark:text-[#CAF0F8] font-medium">
                      {item.categoryLabel}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-[#03045E] dark:text-white">
                    {item.title}
                  </h4>
                  <p className="text-xs text-[#23537A] dark:text-[#90E0EF] mt-0.5">
                    {item.address} ({item.neighborhood})
                  </p>
                  {distanceOrigin &&
                    Number.isFinite(item.lat) &&
                    Number.isFinite(item.lng) && (
                      <p className="mt-0.5 text-xs text-[#23537A] dark:text-[#90E0EF]">
                        {formatMapDistance(distanceOrigin, item)}
                      </p>
                    )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {getAdditionalSupportCount(item.confirmationsCount) > 0 && (
                    <span className="text-xs font-mono text-[#0077B6] dark:text-[#90E0EF] font-semibold">
                      {getAdditionalSupportCount(item.confirmationsCount)} người cũng gặp
                    </span>
                  )}
                  <span className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#CAF0F8] dark:bg-[#0077B6] text-[#03045E] dark:text-white">
                    Định vị
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Legend matching Canvas Circle Colors */}
      {!compact && !items && (
        <div className="absolute bottom-4 left-4 z-[400] hidden md:flex items-center gap-4 px-4 py-2 rounded-xl bg-white/95 dark:bg-[#03045E]/92 backdrop-blur-md border border-slate-200/80 dark:border-[#48CAE4]/30 text-xs text-[#03045E] dark:text-[#CAF0F8] shadow-md pointer-events-auto tabular-nums">
          <span className="font-mono font-bold text-[#0077B6] dark:text-[#48CAE4]">
            {selectedWardObj ? selectedWardObj.name.toUpperCase() : "ĐỒNG NAI"} · ZOOM {zoomLevel}x
          </span>
          <span className="w-px h-3.5 bg-[#0077B6]/20" />
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D0021B] ring-1 ring-white" />
            <span>Mới ({incidents.filter((i) => i.status === "new").length})</span>
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D49B1A] ring-1 ring-white" />
            <span>
              Đang xử lý (
              {incidents.filter((i) => i.status === "in_progress").length})
            </span>
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1B9E5A] ring-1 ring-white" />
            <span>
              Đã xử lý ({incidents.filter((i) => i.status === "resolved").length})
            </span>
          </span>
        </div>
      )}

      {!compact && items && (
        <p className="px-3 py-2 text-sm" role="status">
          Đang giải quyết (
          {
            filteredIncidents.filter((item) => item.status === "in_progress")
              .length
          }
          ){" · "}Đã xử lý (
          {filteredIncidents.filter((item) => item.status === "resolved").length}
          )
        </p>
      )}

      <IncidentDetailPanel
        incident={activeIncident}
        publicView={Boolean(items)}
        compact={compact && !isFullscreen}
        onClose={() => setSelectedIncident(null)}
        onSupportSuccess={handleSupportSuccess}
      />
    </div>
  );
}

function formatMapDistance(
  origin: { lat: number; lng: number },
  point: { lat: number; lng: number },
) {
  const meters = calculateDistanceMeters(
    origin.lat,
    origin.lng,
    point.lat,
    point.lng,
  );
  return meters < 100
    ? "Cách dưới 0,1 km"
    : `Cách ${mapKilometers.format(meters / 1000)} km`;
}
