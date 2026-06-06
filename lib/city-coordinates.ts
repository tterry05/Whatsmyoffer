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
  Atlanta: [-84.3880, 33.7490],
  Verona: [-89.5307, 42.9897],
};

/** Small nudges kept on land — large offsets can land in the ocean and break Albers USA projection */
const LOCATION_NUDGE: Record<string, [number, number]> = {
  Remote: [0, 0],
  "New York": [0.6, 0.8],
  Boston: [0.8, 1.4],
  "Washington, D.C.": [-0.8, -1],
  Chicago: [-0.6, 0.8],
  Seattle: [-0.8, 1],
  "San Francisco": [0.6, -0.6],
  Austin: [1, -0.8],
  Nashville: [0.4, 0.4],
  Denver: [1.2, 0.4],
  "Los Angeles": [-0.8, -0.8],
  Atlanta: [0.2, 0.2],
  Verona: [0.2, 0.2],
};

export function getPinCoordinates(location: string, remoteIndex = 0): [number, number] {
  const base = CITY_COORDINATES[location] ?? CITY_COORDINATES.Remote;
  const nudge = LOCATION_NUDGE[location] ?? [0, 0];

  let lng = base[0] + nudge[0];
  let lat = base[1] + nudge[1];

  if (location === "Remote") {
    lng += remoteIndex * 2.5;
    lat -= remoteIndex * 1.5;
  }

  return [Number(lng.toFixed(4)), Number(lat.toFixed(4))];
}

