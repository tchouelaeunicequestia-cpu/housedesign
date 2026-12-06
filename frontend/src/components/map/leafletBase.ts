import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export const DEFAULT_CENTER: [number, number] = [3.848, 11.502]; // Yaoundé

export function createMap(element: HTMLElement, center: [number, number], zoom: number) {
  const map = L.map(element).setView(center, zoom);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  return map;
}

// A CSS pin, so no marker image files are needed
export const pinIcon = L.divIcon({
  className: '',
  html: '<div style="width:22px;height:22px;border-radius:50% 50% 50% 0;background:#dc2626;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.5);transform:rotate(-45deg)"></div>',
  iconSize: [22, 22],
  iconAnchor: [4, 22],
  popupAnchor: [7, -20],
});

export { L };
