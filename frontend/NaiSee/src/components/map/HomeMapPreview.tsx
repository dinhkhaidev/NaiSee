"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, MapPin, Navigation, Search, X } from "lucide-react";
import { calculateDistanceMeters } from "@/lib/incident-store";
import { DONG_NAI_CENTER, TRAN_BIEN_CENTER } from "@/lib/incidents-data";
import { masterDataService, type WardDto } from "@/services/master-data.service";
import type { Incident } from "@/types/incident";
import styles from "@/app/home.module.css";

const IncidentMap = dynamic(
  () => import("./IncidentMap").then((module) => module.IncidentMap),
  { ssr: false, loading: () => <p className={styles.mapLoading}>Đang tải bản đồ…</p> },
);

const NEARBY_RADIUS_METERS = 10000; // 10km

type Coordinates = { lat: number; lng: number };

function normalizeAddress(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function getPreviewItems(items: Incident[], focused?: Incident, isFiltered = false) {
  const unique = new Map<string, Incident>();
  if (focused) unique.set(focused.id, focused);

  if (!isFiltered) {
    // Pick 1 representative (highest confirmations) per neighborhood first so pins don't pile up
    const byWard = new Map<string, Incident>();
    for (const item of items) {
      const existing = byWard.get(item.neighborhood);
      if (!existing || item.confirmationsCount > existing.confirmationsCount) {
        byWard.set(item.neighborhood, item);
      }
    }
    for (const item of byWard.values()) {
      unique.set(item.id, item);
      if (unique.size >= 5) break;
    }
  }

  const limit = isFiltered ? 6 : 5;
  for (const item of items) {
    unique.set(item.id, item);
    if (unique.size >= limit) break;
  }
  return [...unique.values()];
}

export function HomeMapPreview({
  incidents,
  location,
  onLocationChange,
}: {
  incidents: Incident[];
  location: Coordinates | null;
  onLocationChange: (location: Coordinates | null) => void;
}) {
  const [area, setArea] = useState("Phường Trấn Biên");
  const [address, setAddress] = useState("");
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [wards, setWards] = useState<WardDto[]>([]);

  useEffect(() => {
    let active = true;
    async function loadWards() {
      const res = await masterDataService.getWards({ includeBoundary: true });
      if (active && res.success) {
        setWards(res.data);
      }
    }
    void loadWards();
    return () => {
      active = false;
    };
  }, []);

  const located = useMemo(
    () => incidents.filter(({ lat, lng }) => Number.isFinite(lat) && Number.isFinite(lng)),
    [incidents],
  );

  const areas = useMemo(() => {
    const names = new Set<string>([
      "Phường Trấn Biên",
      ...wards.map((w) => w.name),
      ...located.map(({ neighborhood }) => neighborhood).filter(Boolean),
    ]);
    return [...names].sort((first, second) => {
      if (first === "Phường Trấn Biên") return -1;
      if (second === "Phường Trấn Biên") return 1;
      return first.localeCompare(second, "vi", { numeric: true });
    });
  }, [located, wards]);

  const focused = located.find(({ id }) => id === focusedId);

  const scopeWithDistance = useMemo(() => {
    const base = area ? located.filter(({ neighborhood }) => neighborhood === area) : located;
    if (!location) {
      return base.map((item) => ({ item, distance: null as number | null }));
    }
    return base
      .map((item) => ({
        item,
        distance: calculateDistanceMeters(location.lat, location.lng, item.lat, item.lng),
      }))
      .filter(({ distance }) => distance <= NEARBY_RADIUS_METERS)
      .sort((first, second) => first.distance - second.distance);
  }, [area, located, location]);

  const scope = useMemo(() => scopeWithDistance.map(({ item }) => item), [scopeWithDistance]);
  const markers = useMemo(
    () => getPreviewItems(scope, focused, Boolean(area || location)),
    [scope, focused, area, location],
  );

  const selectedWard = useMemo(
    () => (area ? wards.find((w) => w.name === area) ?? null : null),
    [area, wards],
  );

  const viewport = useMemo(() => {
    if (focused) return { lat: focused.lat, lng: focused.lng, zoom: 16 };
    if (location) return { ...location, zoom: 14 };
    if (selectedWard) {
      return {
        lat: selectedWard.centerLat,
        lng: selectedWard.centerLng,
        zoom: selectedWard.defaultZoom || 14,
      };
    }
    if (area === "Phường Trấn Biên") {
      return TRAN_BIEN_CENTER;
    }
    if (!area) {
      return DONG_NAI_CENTER;
    }
    if (markers.length) {
      return {
        lat: markers.reduce((total, item) => total + item.lat, 0) / markers.length,
        lng: markers.reduce((total, item) => total + item.lng, 0) / markers.length,
        zoom: 14,
      };
    }
    return DONG_NAI_CENTER;
  }, [area, focused, location, markers, selectedWard]);

  const query = normalizeAddress(address);
  const suggestions =
    query.length >= 2
      ? located
          .filter(({ address: place, neighborhood, title, code }) => {
            const searchable = normalizeAddress(`${place} ${neighborhood} ${title} ${code}`);
            return query.split(" ").every((part) => searchable.includes(part));
          })
          .slice(0, 6)
      : [];

  function selectAddress(item: Incident) {
    setArea(item.neighborhood);
    setFocusedId(item.id);
    onLocationChange(null);
    setAddress("");
  }

  function handleLocateMe() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      onLocationChange(DONG_NAI_CENTER);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setFocusedId(null);
        setArea("");
        onLocationChange({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setLocating(false);
        setFocusedId(null);
        onLocationChange(DONG_NAI_CENTER);
      },
      { enableHighAccuracy: true, timeout: 6000 },
    );
  }

  return (
    <section id="map" className={styles.localPanel} aria-labelledby="map-title">
      <div className={styles.sectionIntro}>
        <div>
          <h2 id="map-title">Phản ánh quanh bạn (Bán kính 10 km)</h2>
          <p className={styles.distanceOrigin}>
            {location
              ? `Đang lọc ${scope.length} phản ánh trong bán kính 10 km từ vị trí của bạn.`
              : "Bật vị trí để xem các phản ánh gần bạn trong bán kính 10 km hoặc chọn nhanh phường/xã bên dưới."}
          </p>
        </div>
        <Link className={styles.more} href="/nearby-reports">
          Mở bản đồ đầy đủ <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>

      {/* Area quick filter pills */}
      <div className={styles.areaPills} role="group" aria-label="Lọc nhanh theo khu vực">
        <button
          type="button"
          className={`${styles.areaPill} ${!area && !location ? styles.areaPillActive : ""}`}
          onClick={() => {
            onLocationChange(null);
            setFocusedId(null);
            setArea("");
          }}
        >
          Toàn tỉnh ({located.length})
        </button>
        {areas.slice(0, 8).map((name) => {
          const count = located.filter((i) => i.neighborhood === name).length;
          const isActive = area === name;
          return (
            <button
              key={name}
              type="button"
              className={`${styles.areaPill} ${isActive ? styles.areaPillActive : ""}`}
              onClick={() => {
                onLocationChange(null);
                setFocusedId(null);
                setArea(isActive ? "" : name);
              }}
            >
              {name} ({count})
            </button>
          );
        })}
        <button
          type="button"
          className={`${styles.areaPill} ${styles.locatePill} ${location ? styles.areaPillActive : ""}`}
          onClick={location ? () => onLocationChange(null) : handleLocateMe}
          disabled={locating}
        >
          <Navigation size={14} aria-hidden="true" />
          {locating ? "Đang định vị…" : location ? "Đang bật 10km (Tắt)" : "Gần tôi (10km)"}
        </button>
      </div>

      <div className={styles.mapPreviewLayout}>
        <div className={styles.mapTools}>
          {areas.length > 8 && (
            <label className={styles.areaField}>
              <span>Chọn phường/xã tỉnh Đồng Nai</span>
              <select
                value={location ? "nearby" : area}
                onChange={(event) => {
                  onLocationChange(null);
                  setFocusedId(null);
                  setArea(event.target.value);
                }}
              >
                {location && <option value="nearby" disabled>Gần vị trí của tôi</option>}
                <option value="">Toàn tỉnh Đồng Nai</option>
                {areas.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </label>
          )}

          <div className={styles.mapSearchBox}>
            <label htmlFor="preview-address" className={styles.fieldLabel}>
              Tìm theo tên đường, sự cố hoặc mã hồ sơ
            </label>
            <div className={styles.searchInputWrap}>
              <Search size={16} aria-hidden="true" />
              <input
                id="preview-address"
                type="search"
                placeholder="Ví dụ: Đồng Khởi, ổ gà, HT-..."
                value={address}
                onChange={(event) => setAddress(event.target.value)}
              />
              {address && (
                <button
                  type="button"
                  aria-label="Xóa từ khóa tìm kiếm"
                  className={styles.clearSearchBtn}
                  onClick={() => setAddress("")}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>
            {query.length >= 2 &&
              (suggestions.length ? (
                <ul className={styles.addressResults} aria-label="Địa chỉ phù hợp">
                  {suggestions.map((item) => (
                    <li key={item.id}>
                      <button type="button" onClick={() => selectAddress(item)}>
                        <strong>{item.address}</strong>
                        <span>{item.title}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.mapHint} role="status">
                  Không tìm thấy phản ánh phù hợp.
                </p>
              ))}
          </div>

          {focused ? (
            <div className={styles.focusedAddress} role="status">
              <span>Đang xem điểm</span>
              <Link href={`/reports/${focused.id}`}>{focused.address}</Link>
              <button type="button" className={styles.resetFocusBtn} onClick={() => setFocusedId(null)}>
                Quay lại danh sách
              </button>
            </div>
          ) : (
            <div className={styles.nearbyList}>
              <p className={styles.mapHint} role="status">
                {scopeWithDistance.length > 0
                  ? `Hiển thị ${markers.length}/${scopeWithDistance.length} phản ánh · ${area || "Toàn tỉnh Đồng Nai"}`
                  : "Chưa có phản ánh công khai trong khu vực đang xem."}
              </p>
              <ul>
                {scopeWithDistance.slice(0, 4).map(({ item, distance }) => (
                  <li key={item.id}>
                    <button type="button" onClick={() => setFocusedId(item.id)}>
                      <MapPin size={14} aria-hidden="true" />
                      <div>
                        <strong>{item.title}</strong>
                        <span>
                          {item.neighborhood}
                          {distance !== null
                            ? ` · ${distance >= 1000 ? `${(distance / 1000).toFixed(1)} km` : `${Math.round(distance)} m`}`
                            : ""}
                        </span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className={`${styles.mapFrame} ${styles.previewMap}`}>
          <IncidentMap
            compact
            items={markers}
            wards={wards}
            selectedWardId={selectedWard?.publicId ?? "all"}
            viewport={viewport}
            onLocationFound={(point) => {
              setFocusedId(null);
              onLocationChange(point);
            }}
          />
        </div>
      </div>
    </section>
  );
}
