"use client";

import "leaflet/dist/leaflet.css";

import { CircleMarker, MapContainer, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import { useEffect } from "react";

const TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

export interface MapStop {
  latitude: number;
  longitude: number;
  label: string;
  sequence?: number;
  detail?: string;
  color?: string;
}

function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], 14);
      return;
    }
    map.fitBounds(points, { padding: [40, 40] });
  }, [map, points]);
  return null;
}

export default function RouteMap({
  stops,
  geometry,
  height = "420px",
}: {
  stops: MapStop[];
  geometry?: number[][] | null;
  height?: string;
}) {
  const points: [number, number][] = stops.map((s) => [s.latitude, s.longitude]);
  const path: [number, number][] = geometry
    ? geometry.map(([lon, lat]) => [lat, lon] as [number, number])
    : points;
  const center: [number, number] = points[0] || [12.9716, 77.5946];

  return (
    <div style={{ height }} className="overflow-hidden rounded-2xl border border-slate-100">
      <MapContainer center={center} zoom={13} scrollWheelZoom style={{ height: "100%" }}>
        <TileLayer attribution="&copy; OpenStreetMap contributors" url={TILE_URL} />
        <FitBounds points={points} />
        {path.length > 1 && <Polyline positions={path} pathOptions={{ color: "#15803D", weight: 4 }} />}
        {stops.map((stop, index) => (
          <CircleMarker
            key={`${stop.latitude}-${stop.longitude}-${index}`}
            center={[stop.latitude, stop.longitude]}
            radius={9}
            pathOptions={{
              color: "#14532D",
              fillColor: stop.color || "#15803D",
              fillOpacity: 0.9,
            }}
          >
            <Popup>
              <div className="text-sm">
                <p className="font-semibold">
                  {stop.sequence ? `${stop.sequence}. ` : ""}
                  {stop.label}
                </p>
                {stop.detail && <p className="text-xs text-muted">{stop.detail}</p>}
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
