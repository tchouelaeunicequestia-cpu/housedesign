'use client';

import { useEffect, useRef } from 'react';
import type { Map as LeafletMap, Marker } from 'leaflet';
import { DEFAULT_CENTER, L, createMap, pinIcon } from './map/leafletBase';

interface Props {
  latitude: number | null;
  longitude: number | null;
  onChange: (latitude: number, longitude: number) => void;
}

const round = (n: number) => Math.round(n * 1e6) / 1e6;

export default function LocationPicker({ latitude, longitude, onChange }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Create the map once
  useEffect(() => {
    if (!containerRef.current) return;
    const map = createMap(containerRef.current, DEFAULT_CENTER, 12);
    map.on('click', (e) => onChangeRef.current(round(e.latlng.lat), round(e.latlng.lng)));
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Keep the pin in step with the coordinates
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (latitude == null || longitude == null) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    const position: [number, number] = [latitude, longitude];
    if (!markerRef.current) {
      const marker = L.marker(position, { icon: pinIcon, draggable: true }).addTo(map);
      marker.on('dragend', () => {
        const p = marker.getLatLng();
        onChangeRef.current(round(p.lat), round(p.lng));
      });
      markerRef.current = marker;
      map.setView(position, Math.max(map.getZoom(), 14));
    } else {
      markerRef.current.setLatLng(position);
      if (!map.getBounds().contains(position)) map.panTo(position);
    }
  }, [latitude, longitude]);

  return <div ref={containerRef} className="h-64 w-full rounded-lg border border-slate-200 z-0" />;
}
