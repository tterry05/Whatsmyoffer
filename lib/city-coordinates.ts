/** [longitude, latitude] — react-simple-maps / GeoJSON order */
export const CITY_COORDINATES: Record<string, [number, number]> = {
  Chicago: [-87.6298, 41.8781],
  "New York": [-74.006, 40.7128],
  Seattle: [-122.3321, 47.6062],
  Austin: [-97.7431, 30.2672],
  "San Francisco": [-122.4194, 37.7749],
  Boston: [-71.0589, 42.3601],
  "Washington, D.C.": [-77.0369, 38.9072],
  Nashville: [-86.7816, 36.1627],
  "Los Angeles": [-118.2437, 34.0522],
  Denver: [-104.9903, 39.7392],
  Remote: [-108, 33.5],
};

/** Visual nudges on the Albers USA projection to keep nearby metros readable */
const LOCATION_NUDGE: Record<string, [number, number]> = {
  Remote: [0, 0],
  "New York": [1.2, 1],
  Boston: [4, 2.5],
  "Washington, D.C.": [-3.5, -2.5],
  Chicago: [-1.5, 1.5],
  Seattle: [-2.5, 2],
  "San Francisco": [1.5, -1],
  Austin: [2, -1.5],
  Nashville: [1, 0.5],
  Denver: [3, 1],
  "Los Angeles": [-2, -2],
};

export function getPinCoordinates(location: string, remoteIndex = 0): [number, number] {
  const base = CITY_COORDINATES[location] ?? CITY_COORDINATES.Remote;
  const nudge = LOCATION_NUDGE[location] ?? [0, 0];

  let lng = base[0] + nudge[0];
  let lat = base[1] + nudge[1];

  if (location === "Remote") {
    lng += remoteIndex * 4;
    lat -= remoteIndex * 2.5;
  }

  return [lng, lat];
}
