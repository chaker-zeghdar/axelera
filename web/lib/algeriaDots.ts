/**
 * A stylised dot-grid silhouette of Algeria, generated from a rough outline
 * polygon (lon/lat). Not a survey-accurate map — a decorative shape only.
 */

type Point = [lon: number, lat: number];

const OUTLINE: Point[] = [
  [-8.67, 27.67],
  [-8.67, 28.7],
  [-5.0, 30.0],
  [-3.6, 31.0],
  [-1.2, 32.1],
  [-1.2, 32.7],
  [-1.9, 33.7],
  [-1.7, 34.9],
  [-2.2, 35.1],
  [-1.0, 35.7],
  [0.1, 35.9],
  [1.5, 36.5],
  [3.0, 36.8],
  [4.8, 36.9],
  [6.2, 37.1],
  [8.0, 36.95],
  [8.6, 36.9],
  [8.4, 36.2],
  [8.2, 35.0],
  [7.5, 34.2],
  [7.6, 33.3],
  [9.0, 32.1],
  [9.5, 30.3],
  [9.8, 29.4],
  [9.9, 27.5],
  [9.6, 26.4],
  [10.2, 25.0],
  [11.0, 24.2],
  [12.0, 23.5],
  [7.4, 20.85],
  [5.8, 19.45],
  [4.25, 19.15],
  [3.2, 19.0],
  [1.6, 20.4],
  [1.1, 20.9],
  [-4.8, 25.0],
  [-6.5, 26.0],
  [-8.67, 27.3],
];

export const MAP_BOUNDS = { west: -9.2, east: 12.4, north: 37.6, south: 18.6 };
export const MAP_WIDTH = (MAP_BOUNDS.east - MAP_BOUNDS.west) * 10;
export const MAP_HEIGHT = (MAP_BOUNDS.north - MAP_BOUNDS.south) * 10;

/** Projects lon/lat into the map's SVG coordinates (simple equirectangular). */
export function project(lon: number, lat: number): { x: number; y: number } {
  return { x: (lon - MAP_BOUNDS.west) * 10, y: (MAP_BOUNDS.north - lat) * 10 };
}

function inside([x, y]: Point): boolean {
  let hit = false;
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
    const [xi, yi] = OUTLINE[i];
    const [xj, yj] = OUTLINE[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

export interface MapDot {
  x: number;
  y: number;
  /** 0–1: denser and brighter towards the populated north. */
  weight: number;
}

const STEP = 0.62;

export const ALGERIA_DOTS: MapDot[] = (() => {
  const dots: MapDot[] = [];
  for (let lat = MAP_BOUNDS.south; lat <= MAP_BOUNDS.north; lat += STEP) {
    for (let lon = MAP_BOUNDS.west; lon <= MAP_BOUNDS.east; lon += STEP) {
      if (!inside([lon, lat])) continue;
      const { x, y } = project(lon, lat);
      const weight = Math.min(1, Math.max(0, (lat - 28) / 9));
      dots.push({
        x: Math.round(x * 10) / 10,
        y: Math.round(y * 10) / 10,
        weight: Math.round(weight * 100) / 100,
      });
    }
  }
  return dots;
})();

/** Number of opacity bands the dots are grouped into (north = denser, more opaque). */
const BANDS = 6;

/**
 * The dot map as a handful of paths, one per opacity band: each dot is a zero-length
 * segment drawn with a round cap. Same picture as ~600 <circle>s, far less DOM to
 * render and hydrate. Draw with stroke-width = 2 × dot radius, stroke-linecap="round".
 */
export const ALGERIA_DOT_PATHS: { opacity: number; d: string }[] = (() => {
  const bands: string[][] = Array.from({ length: BANDS }, () => []);
  for (const dot of ALGERIA_DOTS) {
    const band = Math.min(BANDS - 1, Math.floor(dot.weight * BANDS));
    bands[band].push(`M${dot.x} ${dot.y}h0`);
  }
  return bands
    .map((segments, band) => ({
      opacity: Math.round((0.16 + ((band + 0.5) / BANDS) * 0.34) * 100) / 100,
      d: segments.join(""),
    }))
    .filter((band) => band.d.length > 0);
})();
