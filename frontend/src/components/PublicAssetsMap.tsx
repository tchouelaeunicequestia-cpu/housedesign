'use client';

import { useEffect, useRef } from 'react';
import type { LayerGroup, Map as LeafletMap } from 'leaflet';
import { DEFAULT_CENTER, L, createMap, pinIcon } from './map/leafletBase';
import { googleMapsUrl } from '@/lib/location';

export interface MapAsset {
  id: string;
  title: string;
  price: number;
  category: string;
  status: string;
  latitude: number;
  longitude: number;
  locationName?: string | null;
}

interface Props {
  assets: MapAsset[];
  onOffer: (assetId: string) => void;
  labels: { offer: string; maps: string };
}

export default function PublicAssetsMap({ assets, onOffer, labels }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const layerRef = useRef<LayerGroup | null>(null);
  const onOfferRef = useRef(onOffer);
  onOfferRef.current = onOffer;

  useEffect(() => {
    if (!containerRef.current) return;
    const map = createMap(containerRef.current, DEFAULT_CENTER, 6);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    for (const asset of assets) {
      // The popup is built from DOM nodes and textContent, so titles can never inject HTML
      const box = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = asset.title;
      const meta = document.createElement('div');
      meta.textContent = `${asset.category} · ${asset.status} · $${Number(asset.price).toLocaleString()}`;
      box.append(title, meta);

      if (asset.locationName) {
        const place = document.createElement('div');
        place.textContent = asset.locationName;
        box.append(place);
      }

      const link = document.createElement('a');
      link.href = googleMapsUrl(asset.latitude, asset.longitude);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = labels.maps;
      link.style.display = 'block';
      link.style.marginTop = '6px';

      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = labels.offer;
      button.style.cssText = 'margin-top:6px;padding:4px 10px;border-radius:6px;background:#2563eb;color:#fff;cursor:pointer';
      button.addEventListener('click', () => onOfferRef.current(asset.id));
      box.append(link, button);

      L.marker([asset.latitude, asset.longitude], { icon: pinIcon }).bindPopup(box).addTo(layer);
    }

    if (assets.length > 0) {
      map.fitBounds(L.latLngBounds(assets.map((a) => [a.latitude, a.longitude] as [number, number])), {
        padding: [40, 40],
        maxZoom: 15,
      });
    }
  }, [assets, labels.maps, labels.offer]);

  return <div ref={containerRef} className="h-[500px] w-full rounded-2xl border border-slate-200 shadow-xl z-0" />;
}
