export const BASE = import.meta.env.BASE_URL;
export const DATA_URL = new URL(BASE + 'data/', location.origin).href;
export const SYDNEY = { lat: -33.87, lon: 151.21, zoom: 10 } as const;
export const ARCGIS_KEY: string = import.meta.env.VITE_ARCGIS_KEY ?? '';
