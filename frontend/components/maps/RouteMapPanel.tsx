"use client";

import dynamic from "next/dynamic";

import { LoadingBlock } from "@/components/ui/primitives";
import type { MapStop } from "@/components/maps/RouteMap";

const RouteMap = dynamic(() => import("@/components/maps/RouteMap"), {
  ssr: false,
  loading: () => <LoadingBlock label="Loading map..." />,
});

export function RouteMapPanel({
  stops,
  geometry,
  height,
}: {
  stops: MapStop[];
  geometry?: number[][] | null;
  height?: string;
}) {
  return <RouteMap stops={stops} geometry={geometry} height={height} />;
}

export type { MapStop };
