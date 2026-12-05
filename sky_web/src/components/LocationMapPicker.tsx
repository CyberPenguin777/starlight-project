"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface LocationMapPickerProps {
  lat: number;
  lon: number;
  onChange: (lat: number, lon: number) => void;
}

export default function LocationMapPicker({
  lat,
  lon,
  onChange,
}: LocationMapPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      zoomControl: true,
      attributionControl: true,
    }).setView([lat, lon], 6);

    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "&copy; Esri, OpenStreetMap",
        maxZoom: 16,
      }
    ).addTo(map);

    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
      {
        maxZoom: 16,
        opacity: 0.75,
      }
    ).addTo(map);

    const marker = L.circleMarker([lat, lon], {
      radius: 8,
      color: "#070913",
      weight: 2,
      fillColor: "#e8c167",
      fillOpacity: 1,
    }).addTo(map);

    map.on("click", (ev: L.LeafletMouseEvent) => {
      const nextLat = Number(ev.latlng.lat.toFixed(4));
      const nextLon = Number(ev.latlng.lng.toFixed(4));
      marker.setLatLng([nextLat, nextLon]);
      onChangeRef.current(nextLat, nextLon);
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Inicializar una sola vez al montar el componente
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sincronizar marcador cuando cambian coordenadas desde búsqueda o presets
  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    markerRef.current.setLatLng([lat, lon]);
    mapRef.current.panTo([lat, lon], { animate: true, duration: 0.4 });
  }, [lat, lon]);

  return (
    <div
      ref={containerRef}
      className="h-[210px] w-full overflow-hidden rounded-xl bg-[var(--bg-void)]"
      aria-label="Mapa interactivo para seleccionar latitud y longitud"
    />
  );
}
