"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ALL_DONG_NAI, DONG_NAI_VIEW, getDongNaiLocality, incidentLocalityId } from "@/lib/dong-nai-localities";
import { mapPublicIssueToIncident } from "@/lib/api/issue.adapter";
import { collectAllPages } from "@/lib/api/pagination";
import {
  masterDataService,
  type DepartmentDto,
  type WardDto,
} from "@/services/master-data.service";
import { staffService, type StaffVolunteerDto } from "@/services/staff.service";
import type { Incident } from "@/types/incident";

export const OfficerArea = createContext(ALL_DONG_NAI);

interface OfficerContextValue {
  locality: string;
  setLocality: (value: string) => void;
  selectedWard: WardDto | undefined;
  wards: WardDto[];
  departments: DepartmentDto[];
  volunteers: StaffVolunteerDto[];
  allIncidents: Incident[] | null;
  incidents: Incident[] | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const OfficerDataContext = createContext<OfficerContextValue>({
  locality: ALL_DONG_NAI,
  setLocality: () => {},
  selectedWard: undefined,
  wards: [],
  departments: [],
  volunteers: [],
  allIncidents: null,
  incidents: null,
  isLoading: false,
  error: null,
  refresh: async () => {},
});

const empty: Incident[] = [];

/** Check whether an incident belongs to the given Đồng Nai ward. */
export function matchesOfficerWard(item: Incident, ward: WardDto): boolean {
  if (item.wardPublicId && item.wardPublicId === ward.publicId) return true;
  if (
    item.neighborhood &&
    item.neighborhood.trim().toLowerCase() === ward.name.trim().toLowerCase()
  ) {
    return true;
  }
  return false;
}

export function OfficerAreaProvider({
  enabled,
  locality,
  onChangeLocality,
  children,
}: {
  enabled: boolean;
  locality: string;
  onChangeLocality?: (value: string) => void;
  children: React.ReactNode;
}) {
  const [wards, setWards] = useState<WardDto[]>([]);
  const [departments, setDepartments] = useState<DepartmentDto[]>([]);
  const [volunteers, setVolunteers] = useState<StaffVolunteerDto[]>([]);
  const [allIncidents, setAllIncidents] = useState<Incident[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    setIsLoading(true);
    try {
      const [issuesRes, wardsRes, deptRes, volRes] = await Promise.all([
        collectAllPages((page) => staffService.listIssues({ page, limit: 100 })),
        masterDataService.getWards({ includeBoundary: true }),
        masterDataService.getDepartments(),
        staffService.listVolunteers(),
      ]);
      if (wardsRes.success) setWards(wardsRes.data);
      if (deptRes.success) setDepartments(deptRes.data);
      if (volRes.success) setVolunteers(volRes.data);
      if (issuesRes.success) {
        setAllIncidents(issuesRes.data.map(mapPublicIssueToIncident));
        setError(null);
      } else {
        setAllIncidents((prev) => prev ?? []);
        setError(issuesRes.error.message);
      }
    } finally {
      setIsLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    void refresh();
    const onRefresh = () => void refresh();
    window.addEventListener("naisee-staff-refresh", onRefresh);
    return () => window.removeEventListener("naisee-staff-refresh", onRefresh);
  }, [enabled, refresh]);

  const selectedWard = useMemo(
    () => wards.find((w) => w.publicId === locality || w.code === locality || w.name === locality),
    [wards, locality],
  );

  const incidents = useMemo(() => {
    if (allIncidents === null) return null;
    if (locality === ALL_DONG_NAI) return allIncidents;
    return allIncidents.filter((item) => {
      if (selectedWard && matchesOfficerWard(item, selectedWard)) return true;
      return incidentLocalityId(item) === locality;
    });
  }, [allIncidents, locality, selectedWard]);

  const setLocality = useCallback(
    (value: string) => {
      onChangeLocality?.(value);
    },
    [onChangeLocality],
  );

  const value = useMemo<OfficerContextValue>(
    () => ({
      locality,
      setLocality,
      selectedWard,
      wards,
      departments,
      volunteers,
      allIncidents,
      incidents,
      isLoading,
      error,
      refresh,
    }),
    [
      locality,
      setLocality,
      selectedWard,
      wards,
      departments,
      volunteers,
      allIncidents,
      incidents,
      isLoading,
      error,
      refresh,
    ],
  );

  return (
    <OfficerArea.Provider value={locality}>
      <OfficerDataContext.Provider value={value}>{children}</OfficerDataContext.Provider>
    </OfficerArea.Provider>
  );
}

export function useOfficerContext() {
  return useContext(OfficerDataContext);
}

export function useOfficerIncidents() {
  return useContext(OfficerDataContext).incidents;
}

export function useOfficerMap() {
  const { locality, selectedWard, incidents: rawIncidents } = useContext(OfficerDataContext);
  const incidents = rawIncidents ?? empty;
  const selectedWardId = selectedWard?.publicId ?? ALL_DONG_NAI;

  const viewport = useMemo(() => {
    if (locality === ALL_DONG_NAI) return DONG_NAI_VIEW;
    if (
      selectedWard &&
      Number.isFinite(selectedWard.centerLat) &&
      Number.isFinite(selectedWard.centerLng)
    ) {
      return {
        lat: selectedWard.centerLat,
        lng: selectedWard.centerLng,
        zoom: selectedWard.defaultZoom || 13,
      };
    }
    const points = incidents.filter(({ lat, lng }) => Number.isFinite(lat) && Number.isFinite(lng));
    if (points.length > 0) {
      const lats = points.map(({ lat }) => lat);
      const lngs = points.map(({ lng }) => lng);
      const latSpan = Math.max(...lats) - Math.min(...lats);
      const lngSpan = Math.max(...lngs) - Math.min(...lngs);
      return {
        lat: Math.min(...lats) + latSpan / 2,
        lng: Math.min(...lngs) + lngSpan / 2,
        zoom: Math.max(latSpan, lngSpan) > 0.035 ? 12 : 14,
      };
    }
    return DONG_NAI_VIEW;
  }, [incidents, locality, selectedWard]);

  const areaLabel =
    selectedWard?.name ?? getDongNaiLocality(locality)?.label ?? "Toàn tỉnh Đồng Nai";
  return { locality, selectedWardId, selectedWard, areaLabel, incidents, viewport };
}
