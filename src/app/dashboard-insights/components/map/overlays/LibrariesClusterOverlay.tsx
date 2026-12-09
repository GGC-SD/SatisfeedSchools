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

export type LibrarySelection = {
  docId: string; //firestore document id
  id?: string;
  name: string;
  address?: string;
  city?: string;
  county?: string;
  state?: string;
  zip?: string;
  phone?: string;
  website?: string;
};

type Props = {
  map: MLMap | null;
  idSuffix?: string;
  onAreaSelect?: (
    poly: PolygonFeature | null,
    libraryName?: string,
    libraryDocId?: string
  ) => void;
};

type LibraryDoc = {
  name?: string;
  address?: string;
  city?: string;
  county?: string;
  state?: string;
  zip?: string;
  phone?: string;
  website?: string;
  coords?: { lat: number; lng: number };
};

export default function LibrariesClusterOverlay({
  map,
  idSuffix = "-libraries",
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

    const SRC_ID = `libraries-src${idSuffix}`;
    const CLUST_ID = `libraries-clusters${idSuffix}`;
    const CNT_ID = `libraries-cluster-count${idSuffix}`;
    const PT_ID = `libraries-unclustered${idSuffix}`;
    const SELECTED_ID = `selected-point${idSuffix}`;
    const LIBARY_ICON_ID = `library-icon${idSuffix}`;

    let unmounted = false;
    let removeListeners = () => {};

    const tooltip = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      anchor: "bottom",
      offset: 15,
    });

    async function draw() {
      const qSnap = await getPublicData("libraries");
      if (unmounted) return;

      const features = qSnap.docs.flatMap((docSnap) => {
        const d = docSnap.data() as LibraryDoc;
        const lat = d?.coords?.lat;
        const lng = d?.coords?.lng;
        if (typeof lat !== "number" || typeof lng !== "number") return [];

        return [
          {
            type: "Feature" as const,
            properties: {
              docId: docSnap.id,
              name: d.name ?? "Library",
              address: d.address ?? "",
              city: d.city ?? "",
              county: d.county ?? "",
              state: d.state ?? "",
              zip: d.zip ?? "",
              phone: d.phone ?? "",
              website: d.website ?? "",
            },
            geometry: {
              type: "Point" as const,
              coordinates: [lng, lat] as [number, number],
            },
          },
        ];
      });

      const geojson = { type: "FeatureCollection" as const, features };

      
      //Add logo for libary points
      if(!m.hasImage(LIBARY_ICON_ID)) {
        const libIcon= await m.loadImage("/marker-library-filled.png");
        if (unmounted) return;
        m.addImage(LIBARY_ICON_ID, libIcon.data, { pixelRatio: 4 });
      }


      const canvas = m.getCanvas() as HTMLCanvasElement;
      canvas.setAttribute("data-has-libraries", "true");
      canvas.setAttribute("data-libraries-count", String(features.length));

      try {
        if (m.getLayer(CNT_ID)) m.removeLayer(CNT_ID);
        if (m.getLayer(CLUST_ID)) m.removeLayer(CLUST_ID);
        if (m.getLayer(PT_ID)) m.removeLayer(PT_ID);
        if (m.getLayer(SELECTED_ID)) m.removeLayer(SELECTED_ID);
        if (m.getSource(SELECTED_ID)) m.removeSource(SELECTED_ID);
        if (m.getSource(SRC_ID)) m.removeSource(SRC_ID);
      } catch {}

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
            "#1d7c4f",
            50,
            "#15613e",
            150,
            "#0d3c27",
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

      // Unclustered library points
      m.addLayer({
        id: PT_ID,
        type: "symbol",
        source: SRC_ID,
        filter: ["!", ["has", "point_count"]],
        layout: {
          "icon-image": LIBARY_ICON_ID,
          "icon-size": 1.125,
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
        },
      } as any);

  

      const onPointClick = (e: MapLayerMouseEvent) => {
        const f = e.features?.[0] as MapGeoJSONFeature | undefined;
        if (!f) return;

        const [lng, lat] = (f.geometry as any).coordinates as [number, number];
        const p = (f.properties ?? {}) as any;

        const poly = replaceFixedRadiusFromCenter(m, [lng, lat], 3, {
          idSuffix,
        });

        const selection: LibrarySelection = {
          docId: String(p.docId ?? ""),
          name: String(p.name ?? "Library"),
          address: p.address || "",
          city: p.city || "",
          county: p.county || "",
          state: p.state || "",
          zip: p.zip || "",
          phone: p.phone || "",
          website: p.website || "",
        };

        onAreaSelect?.(poly, selection.name, selection.docId);

        const canvas = m.getCanvas() as HTMLCanvasElement;
        canvas.setAttribute("data-selected-library-docid", selection.docId);
        canvas.setAttribute("data-selected-library-name", selection.name);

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

        // Switch from cover highlighted circle to an outline circle for the selected point
        m.addLayer({
          id: SELECTED_ID,
          type: "circle",
          source: SELECTED_ID,
          paint: {
            "circle-radius": 14,
            "circle-color": "rgba(248, 248, 249, 0.5)",
            "circle-stroke-color": "#1d3b32",
            "circle-stroke-width": 3,
          },
        } as any);
      };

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

      // Single Library Hover
      const onEnter = (e: MapLayerMouseEvent) => {
      const library = e.features?.[0];
      if (!library) return;
      canvas.style.cursor = "pointer";

      const content = document.createElement("div");
      content.style.whiteSpace = "pre-line";
      content.style.lineHeight = "1.4";
      const es = languageRef.current === "es";
      content.textContent =
        (es ? "Haz clic para ver más información:\n" : "Click to see more info for:\n") +
        (library.properties?.name ?? (es ? "Biblioteca" : "Library"));

      tooltip
        .setLngLat((library.geometry as GeoJSON.Point).coordinates as [number, number])
        .setDOMContent(content)
        .addTo(m);
    };

      // Cluster Library Hover
      const onClusterEnter = async (e: MapLayerMouseEvent) => {
        const feature = e.features?.[0];
        if (!feature) return;

        canvas.style.cursor = "pointer";
        tooltip.remove();
        tooltip.setLngLat((feature.geometry as GeoJSON.Point).coordinates as [number, number]);

        try {
          const source = m.getSource(SRC_ID) as maplibregl.GeoJSONSource;
          const libraries = await source.getClusterLeaves(Number(feature.properties.cluster_id), 3, 0);

          if (unmounted || canvas.style.cursor !== "pointer") return;

          const es = languageRef.current === "es";

          const list = document.createElement("div");
          list.style.whiteSpace = "pre-line";
          list.style.lineHeight = "1.4";
          list.textContent = es
            ? "Acércate para ver las bibliotecas de este grupo:"
            : "Zoom in to see libraries in this cluster:";
          for (const library of libraries) {
            list.textContent += "\n• " + (library.properties?.name ?? "Library");
          }

          const remaining = Number(feature.properties.point_count) - libraries.length;
          if (remaining > 0) {
            list.textContent += es ? `\nY ${remaining} más.` : `\nAnd ${remaining} more.`;
          }

          tooltip.setDOMContent(list).addTo(m);
        } 
        catch {
          console.error("Could not load library names.");
        }
      };

      const onLeave = () => {
        canvas.style.cursor = "";
        tooltip.remove();
      };

      m.on("click", PT_ID, onPointClick);
      m.on("click", CLUST_ID, onClusterClick);
      m.on("mouseenter", PT_ID, onEnter);
      m.on("mouseleave", PT_ID, onLeave);
      m.on("mouseenter", CLUST_ID, onClusterEnter);
      m.on("mouseleave", CLUST_ID, onLeave);

      removeListeners = () => {
        m.off("click", PT_ID, onPointClick);
        m.off("click", CLUST_ID, onClusterClick);
        m.off("mouseenter", PT_ID, onEnter);
        m.off("mouseleave", PT_ID, onLeave);
        m.off("mouseenter", CLUST_ID, onClusterEnter);
        m.off("mouseleave", CLUST_ID, onLeave);
      };
    }

    if (!m.isStyleLoaded()) {
      const onLoad = () => {
        void draw();
        m.off("idle", onLoad);
      };
      m.on("idle", onLoad);
    } 
    else {
      void draw();
    }

    return () => {
      unmounted = true;
      removeListeners();
      tooltip.remove();

      try {
        if (m.getLayer(CNT_ID)) m.removeLayer(CNT_ID);
        if (m.getLayer(CLUST_ID)) m.removeLayer(CLUST_ID);
        if (m.getLayer(PT_ID)) m.removeLayer(PT_ID);
        if (m.getLayer(SELECTED_ID)) m.removeLayer(SELECTED_ID);
        if (m.getSource(SELECTED_ID)) m.removeSource(SELECTED_ID);
        if (m.getSource(SRC_ID)) m.removeSource(SRC_ID);
        m.getCanvas().style.cursor = "";
        clearFixedRadius(m, { idSuffix });
        onAreaSelect?.(null);
      } catch {}
    };
  }, [map, idSuffix, onAreaSelect]);

  return null;
}
