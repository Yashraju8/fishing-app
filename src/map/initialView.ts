import { SYDNEY } from '../config';

export interface View { lat: number; lon: number; zoom: number; message?: string }
export type GetPosition = () => Promise<{ lat: number; lon: number }>;

/** Start on the phone's location; if it's refused or slow, start on Sydney and say so. */
export async function initialView(getPosition: GetPosition, timeoutMs = 5000): Promise<View> {
  try {
    const pos = await Promise.race([
      getPosition(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), timeoutMs)),
    ]);
    return { lat: pos.lat, lon: pos.lon, zoom: 13 };
  } catch {
    return { lat: SYDNEY.lat, lon: SYDNEY.lon, zoom: SYDNEY.zoom, message: 'Location is off. Showing Sydney.' };
  }
}

export const browserPosition: GetPosition = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('no geolocation'));
    navigator.geolocation.getCurrentPosition(
      p => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
      reject,
      { enableHighAccuracy: false, maximumAge: 60_000, timeout: 5000 },
    );
  });
