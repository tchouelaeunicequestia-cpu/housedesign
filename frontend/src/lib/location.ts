export interface Located {
  latitude?: number | null;
  longitude?: number | null;
}

export function hasLocation<T extends Located>(
  asset: T,
): asset is T & { latitude: number; longitude: number } {
  return (
    typeof asset.latitude === 'number' &&
    typeof asset.longitude === 'number' &&
    Number.isFinite(asset.latitude) &&
    Number.isFinite(asset.longitude)
  );
}

export function googleMapsUrl(latitude: number, longitude: number): string {
  return `https://www.google.com/maps?q=${latitude},${longitude}`;
}

/** Parses a typed coordinate; returns null when empty or out of range. */
export function parseCoordinate(value: string, limit: number): number | null {
  if (value.trim() === '') return null;
  const n = Number(value.replace(',', '.'));
  return Number.isFinite(n) && Math.abs(n) <= limit ? n : null;
}
