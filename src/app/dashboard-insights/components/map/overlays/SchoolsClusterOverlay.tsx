"use client";

import { useEffect, useRef } from "react";
import maplibregl, {
  Map as MLMap,
  MapLayerMouseEvent,
  MapGeoJSONFeature,
} from "maplibre-gl";
import { getPublicData } from "@/firebase/publicData";
import {
  replaceFixedRadiusFromCenter,
  clearFixedRadius,
  PolygonFeature,
} from "./click-radius";
import { useLanguage } from "@/components/LanguageContext";

/**
 * Props for the schools cluster overlay component.
 *
 * @property map                    Live MapLibre GL map instance. If null, nothing is rendered/attached.
 *
 * @property idSuffix               Optional suffix appended to all internal source/layer IDs so multiple
 *                                  instances can coexist without collisions (e.g., "-schools").
 *
 * @property onAreaSelect           Callback fired when a user clicks an **unclustered** school point.
 *                                  Receives the freshly drawn fixed-radius polygon (Feature<Polygon>)
 *                                  and the school's display name. Use this to update app state/sidebars.
 */
type Props = {
  map: MLMap | null;
  idSuffix?: string; // to avoid id clashes if you mount multiple overlays
  onAreaSelect?: (poly: PolygonFeature | null, schoolName?: string) => void;
};

/**
 * Shape of the school document in Firestore. Coordinates are expected to be
 * WGS84 lon/lat. Missing or non-numeric coords are skipped.
 */
type SchoolDoc = {
  name?: string;
  county?: string;
  enrollment?: number | null;
  state?: string;
  coords?: { lat: number; lng: number };
  lunchStats?: {
    schoolYear?: string;
    freeEligible?: number | null;
    reducedPriceEligible?: number | null;
    totalEligible?: number | null;
  };
};

const NOT_AVAILABLE = "Not available";

function formatCount(value: unknown, es: boolean) {
  return typeof value === "number" && Number.isFinite(value)
    ? new Intl.NumberFormat("en-US").format(value)
    : es ? "No disponible" : NOT_AVAILABLE;
}

function appendTooltipRow(
  container: HTMLElement,
  labelText: string,
  valueText: string
) {
  const row = document.createElement("div");
  const label = document.createElement("strong");
  const value = document.createElement("span");

  label.textContent = `${labelText}: `;
  value.textContent = valueText;
  row.append(label, value);
  container.append(row);
}

function appendTooltipSection(container: HTMLElement, title: string) {
  const heading = document.createElement("div");
  const label = document.createElement("strong");
  heading.style.marginTop = "0.4rem";
  label.textContent = title;
  heading.append(label);
  container.append(heading);
}

/**
 * SchoolsClusterOverlay
 *
 * Renders clustered school points from Firestore:
 *  - Adds a clustered circle layer + count label for clusters.
 *  - Adds a circle layer for **unclustered** (single) school points.
 *  - On clicking an unclustered point, draws/replaces a fixed-radius ring centered on the school
 *    (via `replaceFixedRadiusFromCenter`), highlights the selected school point with a distinct
 *    marker, and emits the polygon + name via `onAreaSelect`.
 *
 * Layer/Source IDs are derived from `idSuffix` to avoid collisions when mounting
 * multiple overlays. Cleanup removes all layers/sources and resets cursor/selection.
 */
export default function SchoolsClusterOverlay({
  map,
  idSuffix = "",
  onAreaSelect,
}: Props) {
  const { language } = useLanguage();
  const languageRef = useRef(language);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    if (!map) return;
    const m = map;

    // Stable IDs to make add/remove idempotent across re-renders
    const SRC_ID = `schools${idSuffix}`;
    const CLUST_ID = `clusters${idSuffix}`;
    const CNT_ID = `cluster-count${idSuffix}`;
    const PT_ID = `unclustered-point${idSuffix}`;
    const SELECTED_ID = `selected-point${idSuffix}`; // Highlight overlay for the currently-selected school
    const SCHOOL_ICON_ID = `satisfeed-school-icon${idSuffix}`;

    let unmounted = false;
    let removeListeners = () => {};

    const tooltip = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      anchor: "bottom",
      offset: 15,
    });

    /**
     * Fetch school docs from Firestore, build a FeatureCollection<Point>, then
     * add a clustered source with 3 layers: clusters, cluster-count symbol, and unclustered points.
     */
    async function draw() {
      const snap = await getPublicData("schools");
      if (unmounted) return;

      const features = snap.docs.flatMap((docSnap) => {
        const d = docSnap.data() as SchoolDoc;
        const lat = d?.coords?.lat;
        const lng = d?.coords?.lng;
        if (typeof lat !== "number" || typeof lng !== "number") return [];
        return [
          {
            type: "Feature" as const,
            properties: {
              id: docSnap.id,
              name: d.name ?? "School",
              county: d.county ?? "",
              enrollment: d.enrollment ?? null,
              state: d.state ?? "",
              lunchSchoolYear: d.lunchStats?.schoolYear ?? "",
              freeLunchEligible: d.lunchStats?.freeEligible ?? null,
              reducedPriceLunchEligible:
                d.lunchStats?.reducedPriceEligible ?? null,
              totalLunchEligible: d.lunchStats?.totalEligible ?? null,
            },
            geometry: {
              type: "Point" as const,
              coordinates: [lng, lat] as [number, number],
            },
          },
        ];
      });

      const geojson = { type: "FeatureCollection" as const, features };

      // Add logo for individual school markers
      if (!m.hasImage(SCHOOL_ICON_ID)) {
        const schoolIcon = await m.loadImage("/marker-school-filled.png");
        if (unmounted) return;
        m.addImage(SCHOOL_ICON_ID, schoolIcon.data, { pixelRatio: 4 });
      }

      // Defensive remove before re-adding to avoid duplicate IDs
      try {
        if (m.getLayer(CNT_ID)) m.removeLayer(CNT_ID);
        if (m.getLayer(CLUST_ID)) m.removeLayer(CLUST_ID);
        if (m.getLayer(PT_ID)) m.removeLayer(PT_ID);
        if (m.getSource(SRC_ID)) m.removeSource(SRC_ID);
      } catch {}

      // Clustered source
      m.addSource(SRC_ID, {
        type: "geojson",
        data: geojson,
        cluster: true,
        clusterRadius: 40,
        clusterMaxZoom: 14,
      } as any);

      // Cluster bubbles
      m.addLayer({
        id: CLUST_ID,
        type: "circle",
        source: SRC_ID,
        filter: ["has", "point_count"],
        paint: {
          "circle-radius": [
            "step",
            ["get", "point_count"],
            15,
            50,
            18,
            150,
            20,
          ],
          "circle-color": [
            "step",
            ["get", "point_count"],
            "#b00b58",
            50,
            "#b5286c",
            150,
            "#96064c",
          ],
          "circle-stroke-color": "#fff",
          "circle-stroke-width": 1.5,
        },
      } as any);

      // Cluster count labels
      m.addLayer({
        id: CNT_ID,
        type: "symbol",
        source: SRC_ID,
        filter: ["has", "point_count"],
        layout: {
          "text-field": ["get", "point_count_abbreviated"],
          "text-font": ["Open Sans Bold", "Arial Unicode MS Bold"],
          "text-size": 15,
        },
        paint: { "text-color": "#fff" },
      } as any);

      // Unclustered single points (click targets)
      m.addLayer({
        id: PT_ID,
        type: "symbol",
        source: SRC_ID,
        filter: ["!", ["has", "point_count"]],
        layout: {
          "icon-image": SCHOOL_ICON_ID,
          "icon-size": 1.125,
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
        },
      } as any);

      /**
       * Handle click on an **unclustered** school:
       *  - Draw/replace a fixed 3-mile radius polygon centered on the school.
       *  - Emit selection via onAreaSelect.
       *  - Highlight the clicked school with a distinct marker (SELECTED_ID).
       *  - Show a small popup with name/id/state.
       */
      const onPointClick = (e: MapLayerMouseEvent) => {
        const f = e.features?.[0] as MapGeoJSONFeature | undefined;
        if (!f) return;

        const [lng, lat] = (f.geometry as any).coordinates as [number, number];
        const { id, name, state } = (f.properties ?? {}) as {
          id?: string;
          name?: string;
          state?: string;
        };

        // Draw/replace a fixed-radius ring (3 miles) around the clicked school
        const poly = replaceFixedRadiusFromCenter(m, [lng, lat], 3, {
          idSuffix,
        });
        onAreaSelect?.(poly, name ?? "School");

        // Remove any previous highlight marker, then add this one on top
        try {
          if (m.getLayer(SELECTED_ID)) m.removeLayer(SELECTED_ID);
          if (m.getSource(SELECTED_ID)) m.removeSource(SELECTED_ID);
        } catch {}

        m.addSource(SELECTED_ID, {
          type: "geojson",
          data: {
            type: "Feature",
            geometry: { type: "Point", coordinates: [lng, lat] },
            properties: {},
          },
        } as any);

        // Switched from a coverup highlighted circle into an outline circle
        m.addLayer({
          id: SELECTED_ID,
          type: "circle",
          source: SELECTED_ID,
          paint: {
            "circle-radius": 14,
            "circle-color": "rgba(0, 0, 0, 0)",
            "circle-stroke-color": "#1d3b32",
            "circle-stroke-width": 3,
          },
        } as any);

        // Lightweight info popup
        // new maplibregl.Popup({ offset: 12 })
        //   .setLngLat([lng, lat])
        //   .setHTML(
        //     `<strong>${name ?? "School"}</strong><br/>${id ?? ""}${
        //       state ? ` • ${state}` : ""
        //     }`
        //   )
        //   .addTo(m);
      };

      /**
       * Handle click on a **cluster** bubble:
       *  - Expand the clicked cluster to the appropriate zoom level and center.
       */
      const onClusterClick = (e: MapLayerMouseEvent) => {
        const feats = m.queryRenderedFeatures(e.point, { layers: [CLUST_ID] });
        if (!feats?.length) return;
        const clusterId = (feats[0].properties as any)?.cluster_id;
        (m.getSource(SRC_ID) as any)?.getClusterExpansionZoom(
          clusterId,
          (err: any, z: number) => {
            if (err) return;
            const center = (feats[0].geometry as any).coordinates as [
              number,
              number
            ];
            m.easeTo({ center, zoom: z });
          }
        );
      };

      // Single School Hover
      const onEnterPoint = (e: MapLayerMouseEvent) => {
        const school = e.features?.[0];
        if (!school) return;

        m.getCanvas().style.cursor = "pointer";

        const es = languageRef.current === "es";
        const schoolLabel = es ? "Escuela" : "School";
        const notAvailable = es ? "No disponible" : NOT_AVAILABLE;

        const content = document.createElement("div");
        content.style.lineHeight = "1.6";
        content.style.minWidth = "14rem";

        const schoolName = String(school.properties?.name ?? "").trim();
        const county = String(school.properties?.county ?? "").trim();
        const lunchSchoolYear = String(school.properties?.lunchSchoolYear ?? "").trim();
        const lunchTitle = es ? "Elegibilidad para el almuerzo" : "Lunch eligibility";

        appendTooltipRow(content, schoolLabel, schoolName || schoolLabel);
        appendTooltipRow(content, es ? "Condado" : "County", county || notAvailable);

        appendTooltipRow(
          content,
          es ? "Matrícula" : "Enrollment",
          formatCount(school.properties?.enrollment, es)
        );

        appendTooltipSection(
          content,
          lunchSchoolYear ? `${lunchTitle} (${lunchSchoolYear})` : lunchTitle
        );

        appendTooltipRow(
          content,
          es ? "Elegibles para almuerzo gratuito" : "Free lunch eligible",
          formatCount(school.properties?.freeLunchEligible, es)
        );

        appendTooltipRow(
          content,
          es ? "Elegibles para almuerzo a precio reducido" : "Reduced-price eligible",
          formatCount(school.properties?.reducedPriceLunchEligible, es)
        );

        appendTooltipRow(
          content,
          es
            ? "Elegibles para almuerzo gratuito o a precio reducido"
            : "Free or reduced-price eligible",
          formatCount(school.properties?.totalLunchEligible, es)
        );

        tooltip
          .setLngLat((school.geometry as GeoJSON.Point).coordinates as [number, number])
          .setDOMContent(content)
          .addTo(m);
      };

      // Cluster School Hover
      const onEnterCluster = async (e: MapLayerMouseEvent) => {
        const feature = e.features?.[0];
        if (!feature) return;

        m.getCanvas().style.cursor = "pointer";
        tooltip.remove();
        tooltip.setLngLat((e.features![0].geometry as GeoJSON.Point).coordinates as [number, number]);

        try {
          const source = m.getSource(SRC_ID) as maplibregl.GeoJSONSource;
          const schools = await source.getClusterLeaves(Number(feature.properties.cluster_id), 3, 0);

          if (unmounted || m.getCanvas().style.cursor !== "pointer") return;

          const es = languageRef.current === "es";

          const list = document.createElement("div");
          list.style.whiteSpace = "pre-line";
          list.style.lineHeight = "1.4";
          list.textContent = es
            ? "Acércate para ver las escuelas de este grupo:"
            : "Zoom in to see schools in this cluster:";
          for (const school of schools) {
            list.textContent += "\n• " + (school.properties?.name ?? "School");
          }

          const remaining = Number(feature.properties.point_count) - schools.length;
          if (remaining > 0) {
            list.textContent += es ? `\nY ${remaining} más.` : `\nAnd ${remaining} more.`;
          }
          tooltip.setDOMContent(list).addTo(m);
        } 
        catch {
          console.error("Could not load school names.");
        }
      };

      const onLeavePoint = () => {
        m.getCanvas().style.cursor = "";
        tooltip.remove();
      };

      const onLeaveCluster = onLeavePoint;

      // Wire events
      m.on("click", PT_ID, onPointClick);
      m.on("click", CLUST_ID, onClusterClick);
      m.on("mouseenter", PT_ID, onEnterPoint);
      m.on("mouseleave", PT_ID, onLeavePoint);
      m.on("mouseenter", CLUST_ID, onEnterCluster);
      m.on("mouseleave", CLUST_ID, onLeaveCluster);

      // Per-effect cleanup for listeners
      removeListeners = () => {
        try {
          m.off("click", PT_ID, onPointClick);
        } catch {}
        try {
          m.off("click", CLUST_ID, onClusterClick);
        } catch {}
        try {
          m.off("mouseenter", PT_ID, onEnterPoint);
        } catch {}
        try {
          m.off("mouseleave", PT_ID, onLeavePoint);
        } catch {}
        try {
          m.off("mouseenter", CLUST_ID, onEnterCluster);
        } catch {}
        try {
          m.off("mouseleave", CLUST_ID, onLeaveCluster);
        } catch {}
      };
    }

    // Defer drawing until the style is ready
    if (!m.isStyleLoaded()) {
      const onLoad = () => {
        void draw();
        m.off("load", onLoad);
      };
      m.on("load", onLoad);
    } else {
      void draw();
    }

    // Full overlay cleanup on unmount or dependency change
    return () => {
      unmounted = true;
      removeListeners();
      tooltip.remove();
      try {
        if (m.getLayer(CNT_ID)) m.removeLayer(CNT_ID);
      } catch {}
      try {
        if (m.getLayer(CLUST_ID)) m.removeLayer(CLUST_ID);
      } catch {}
      try {
        if (m.getLayer(PT_ID)) m.removeLayer(PT_ID);
      } catch {}
      try {
        if (m.getSource(SRC_ID)) m.removeSource(SRC_ID);
      } catch {}
      try {
        m.getCanvas().style.cursor = "";
      } catch {}
      try {
        clearFixedRadius(m, { idSuffix });
      } catch {}
      try {
        onAreaSelect?.(null);
      } catch {}
      try {
        if (m.getLayer(SELECTED_ID)) m.removeLayer(SELECTED_ID);
        if (m.getSource(SELECTED_ID)) m.removeSource(SELECTED_ID);
      } catch {}
    };
  }, [map, idSuffix, onAreaSelect]);

  return null;
}
