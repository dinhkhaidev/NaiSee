"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { TRAN_BIEN_CENTER } from "@/lib/incidents-data";
import type { WardDto } from "@/services/master-data.service";
import { BASEMAPS } from "./basemaps";
import {
  createDongNaiFocusMaskLayer,
  DONG_NAI_MAX_BOUNDS,
  installSafeLeafletCanvasPatch,
} from "./dong-nai-focus";

const fallbackBasemap = {
  url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
  attribution:
    '&copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, OpenStreetMap',
};

export function ReportLocationMap({
  lat,
  lng,
  onPick,
  selectedWard,
  hasLocation = true,
  candidateLocation,
}: {
  lat: number;
  lng: number;
  onPick?: (lat: number, lng: number) => void;
  selectedWard?: WardDto | null;
  hasLocation?: boolean;
  candidateLocation?: { lat: number; lng: number };
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);
  const wardLayerRef = useRef<L.GeoJSON | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  const [basemapState, setBasemapState] = useState<
    "loading" | "ready" | "unavailable"
  >("loading");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!container.current) return;
    installSafeLeafletCanvasPatch();
    const hasInitialPin = hasLocation && Number.isFinite(lat) && Number.isFinite(lng);
    const map = L.map(container.current, {
      center: [
        hasInitialPin ? lat : TRAN_BIEN_CENTER.lat,
        hasInitialPin ? lng : TRAN_BIEN_CENTER.lng,
      ],
      zoom: hasInitialPin ? (onPick ? 17 : 15) : TRAN_BIEN_CENTER.zoom,
      minZoom: 9,
      maxZoom: 19,
      maxBounds: DONG_NAI_MAX_BOUNDS,
      maxBoundsViscosity: 0.9,
      zoomControl: !onPick,
      touchZoom: onPick ? true : L.Browser.touch,
      scrollWheelZoom: false,
      preferCanvas: false,
    });
    createDongNaiFocusMaskLayer().addTo(map);
    mapRef.current = map;
    map.on("click", ({ latlng }) => onPickRef.current?.(latlng.lat, latlng.lng));

    return () => {
      map.stop();
      wardLayerRef.current = null;
      markerRef.current = null;
      mapRef.current = null;
      map.remove();
    };
    // Initialize map once on mount.
  }, []);

  useEffect(() => {
    const activeMap = mapRef.current;
    if (!activeMap) return;
    const map = activeMap;
    let layer: L.TileLayer | undefined;
    let timeout: number | undefined;

    function loadBasemap(source: "primary" | "fallback") {
      window.clearTimeout(timeout);
      layer?.off().remove();
      const config = source === "primary" ? BASEMAPS.normal : fallbackBasemap;
      let receivedTile = false;
      const handleFailure = () => {
        window.clearTimeout(timeout);
        if (source === "primary") loadBasemap("fallback");
        else setBasemapState("unavailable");
      };
      layer = L.tileLayer(config.url, {
        attribution: config.attribution,
        ...(source === "primary" && BASEMAPS.normal.subdomains
          ? { subdomains: BASEMAPS.normal.subdomains }
          : {}),
        maxNativeZoom:
          source === "primary" ? (BASEMAPS.normal.maxNativeZoom ?? 19) : 19,
        maxZoom: 19,
      })
        .on("loading", () => {
          receivedTile = false;
          setBasemapState("loading");
          window.clearTimeout(timeout);
          timeout = window.setTimeout(handleFailure, 6000);
        })
        .on("tileload", () => {
          receivedTile = true;
          window.clearTimeout(timeout);
          setBasemapState("ready");
        })
        .on("load", () => {
          if (!receivedTile) handleFailure();
        })
        .addTo(map);
    }

    loadBasemap("primary");
    return () => {
      window.clearTimeout(timeout);
      layer?.off().remove();
    };
  }, [retry]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!hasLocation || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    const point: L.LatLngTuple = [lat, lng];
    if (markerRef.current) markerRef.current.setLatLng(point);
    else
      markerRef.current = L.circleMarker(point, {
        radius: 8,
        color: "#fff",
        weight: 2,
        fillColor: "#114e91",
        fillOpacity: 1,
      }).addTo(map);
    if (!map.getBounds().pad(onPick ? -0.2 : 0).contains(point)) {
      map.panTo(point, { animate: false });
    }
  }, [lat, lng, hasLocation, onPick]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    wardLayerRef.current?.remove();
    wardLayerRef.current = null;

    if (!selectedWard) return;
    if (selectedWard.boundaryGeoJson) {
      wardLayerRef.current = L.geoJSON(
        {
          type: "Feature",
          properties: { name: selectedWard.name },
          geometry: selectedWard.boundaryGeoJson,
        } as GeoJSON.Feature,
        {
          style: {
            color: "#114e91",
            weight: 2,
            dashArray: "4 4",
            fillColor: "#114e91",
            fillOpacity: 0.06,
          },
          interactive: false,
        },
      ).addTo(map);
    }
    const [minLng, minLat, maxLng, maxLat] = selectedWard.bbox;
    map.fitBounds(
      [
        [minLat, minLng],
        [maxLat, maxLng],
      ],
      { padding: [20, 20], maxZoom: 15, animate: true },
    );
  }, [selectedWard]);

  const candidateLat = candidateLocation?.lat;
  const candidateLng = candidateLocation?.lng;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || candidateLat === undefined || candidateLng === undefined) return;
    const marker = L.circleMarker([candidateLat, candidateLng], {
      radius: 13,
      color: "#89591a",
      weight: 3,
      fillColor: "#f0cd87",
      fillOpacity: 0.45,
      interactive: false,
    })
      .bindTooltip("Phản ánh tương tự", {
        permanent: true,
        direction: "top",
        offset: [0, -14],
      })
      .addTo(map);
    markerRef.current?.bringToFront();
    return () => {
      marker.remove();
    };
  }, [candidateLat, candidateLng]);

  return (
    <div className="relative z-0 overflow-hidden rounded-md border border-slate-300">
      {onPick && (
        <div className="flex flex-wrap gap-2 border-b border-slate-300 bg-white p-2" role="group" aria-label="Thu phóng bản đồ">
          <button type="button" className="min-h-12 rounded-md border border-slate-300 px-3 font-semibold text-[#114e91]"
            onClick={() => mapRef.current?.zoomIn()}><span aria-hidden="true">＋ </span>Phóng to</button>
          <button type="button" className="min-h-12 rounded-md border border-slate-300 px-3 font-semibold text-[#114e91]"
            onClick={() => mapRef.current?.zoomOut()}><span aria-hidden="true">− </span>Thu nhỏ</button>
        </div>
      )}
      <div className="relative">
        <div
          className={onPick ? "h-[360px] sm:h-[440px]" : "h-64 sm:h-80"}
          ref={container}
          role="region"
          aria-label={
            onPick
              ? "Bản đồ chọn vị trí hiện trường"
              : "Bản đồ vị trí phản ánh"
          }
        />
        {onPick && basemapState === "ready" && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 z-[450] h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-700 ring-2 ring-white"
          />
        )}
        {basemapState !== "ready" && (
          <div
            className="absolute inset-x-3 bottom-7 z-10 rounded-md border border-slate-300 bg-white p-3 text-sm text-slate-800 shadow-sm"
            role="status"
          >
            {basemapState === "loading" ? (
              "Đang tải nền bản đồ…"
            ) : (
              <>
                <p>
                  {onPick
                    ? "Chưa tải được nền bản đồ. Bạn có thể dùng vị trí của mình hoặc tìm địa chỉ đã có."
                    : "Chưa tải được nền bản đồ."}
                </p>
                <button
                  type="button"
                  className="mt-1 font-semibold text-[#114e91] underline"
                  onClick={() => setRetry((attempt) => attempt + 1)}
                >
                  Tải lại bản đồ
                </button>
              </>
            )}
          </div>
        )}
      </div>
      {onPick && (
        <button
          type="button"
          className="w-full bg-white px-3 py-2 font-semibold text-[#114e91] border-t border-slate-200 cursor-pointer"
          onClick={() => {
            const center = mapRef.current?.getCenter();
            if (center) onPick(center.lat, center.lng);
          }}
        >
          Chọn điểm trong vòng tròn
        </button>
      )}
    </div>
  );
}
