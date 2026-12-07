/**
 * Contour simplifié de la France métropolitaine et de la Corse, en [longitude, latitude].
 * Volontairement grossier : il sert à rasteriser une carte en pixels, pas à faire de la cartographie.
 */
export const FRANCE_OUTLINE: [number, number][] = [
  [2.55, 51.09], [3.15, 50.8], [3.7, 50.35], [4.25, 49.95], [4.85, 50.15], [4.8, 49.8],
  [5.4, 49.6], [6.15, 49.5], [6.7, 49.2], [7.4, 49.17], [8.2, 48.97], [7.8, 48.5],
  [7.55, 47.9], [7.55, 47.55], [6.95, 47.45], [7.0, 47.1], [6.4, 46.6], [6.1, 46.4],
  [6.8, 46.4], [7.0, 45.9], [6.8, 45.6], [7.1, 45.2], [6.6, 45.0], [7.0, 44.7],
  [7.0, 44.2], [7.5, 43.8], [7.0, 43.55], [6.2, 43.1], [5.4, 43.2], [4.6, 43.4],
  [4.0, 43.55], [3.2, 43.2], [3.05, 42.8], [3.17, 42.45], [2.5, 42.35], [1.7, 42.5],
  [0.7, 42.8], [-0.3, 42.8], [-1.3, 43.1], [-1.8, 43.4], [-1.45, 43.8], [-1.2, 44.6],
  [-1.25, 45.3], [-1.2, 45.8], [-1.15, 46.3], [-1.85, 46.7], [-2.2, 47.1], [-2.55, 47.3],
  [-3.0, 47.55], [-3.9, 47.7], [-4.4, 47.95], [-4.75, 48.35], [-4.6, 48.6], [-4.0, 48.72],
  [-3.3, 48.85], [-2.7, 48.55], [-2.0, 48.65], [-1.55, 48.65], [-1.6, 49.2], [-1.9, 49.7],
  [-1.3, 49.7], [-1.1, 49.4], [-0.2, 49.3], [0.2, 49.7], [1.4, 50.1], [1.6, 50.4],
  [1.6, 50.9],
]

export const CORSICA_OUTLINE: [number, number][] = [
  [9.4, 43.0], [9.55, 42.6], [9.4, 41.4], [9.2, 41.37], [8.6, 41.7], [8.6, 42.3], [8.7, 42.6], [9.3, 42.7],
]

/** Emprise (lon/lat) de la carte métropolitaine. */
export const FRANCE_BOUNDS = { minLng: -5.2, maxLng: 9.8, minLat: 41.2, maxLat: 51.3 }

/** Projection équirectangulaire corrigée de la latitude moyenne (~46.5°N). */
export const LNG_SCALE = Math.cos((46.5 * Math.PI) / 180)

export function pointInPolygon(lng: number, lat: number, poly: [number, number][]): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
