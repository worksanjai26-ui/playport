import type { LayerSpecification, StyleSpecification } from "maplibre-gl";

/** OpenFreeMap vector tiles (free, no key), recoloured below to a calm, Apple-like map. */
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

const LIGHT = {
  land: "#f6f3ec", water: "#a5d6ee", park: "#cfe8bd", wood: "#c3e0b0", sand: "#f5ecd0", place: "#efece4", building: "#ebe6dc",
  road: "#ffffff", roadEdge: "#dfdacf", highway: "#fbe3a1", highwayEdge: "#ecc873", rail: "#d3cec4", border: "#c9c4ba",
  city: "#26262a", town: "#5c5c63", street: "#84848b", waterText: "#3f86ad", stop: "#4d78b8",
};
const DARK: typeof LIGHT = {
  land: "#232427", water: "#17354b", park: "#22382a", wood: "#203326", sand: "#34322b", place: "#28292d", building: "#2d2e32",
  road: "#3d3f44", roadEdge: "#1c1d1f", highway: "#63604f", highwayEdge: "#1c1d1f", rail: "#37393d", border: "#4a4c51",
  city: "#f2f2f4", town: "#b4b4bb", street: "#8f9097", waterText: "#6ea3c4", stop: "#86aee0",
};

/** Left out, so the arenas stand out: shaded relief, 3D blocks, district lines, road numbers and shop icons. */
const HIDDEN = /^(natural_earth|building-3d|boundary_3|boundary_disputed|landcover_wetland|road_area_pattern|poi_r|road_one_way|highway-shield|road_shield|park_outline|.*hatching)/;

function fillOf(id: string, c: typeof LIGHT) {
  if (id === "water") return c.water;
  if (id === "park" || /grass|pitch|track|cemetery/.test(id)) return c.park;
  if (/wood/.test(id)) return c.wood;
  if (/sand/.test(id)) return c.sand;
  if (/building/.test(id)) return c.building;
  return /residential/.test(id) ? c.land : c.place;
}

function lineOf(id: string, c: typeof LIGHT) {
  if (id.startsWith("waterway")) return c.water;
  if (id.startsWith("boundary")) return c.border;
  if (id.startsWith("aeroway")) return c.road;
  if (/rail/.test(id)) return c.rail;
  const highway = /motorway/.test(id);
  if (/casing/.test(id)) return highway ? c.highwayEdge : c.roadEdge;
  return highway ? c.highway : c.road;
}

function textOf(id: string, c: typeof LIGHT) {
  if (/water/.test(id)) return c.waterText;
  if (id.startsWith("label_city") || id.startsWith("label_country")) return c.city;
  if (id.startsWith("highway")) return c.street;
  return id === "poi_transit" ? c.stop : c.town;
}

function recolour(layer: LayerSpecification, c: typeof LIGHT): LayerSpecification {
  const { id } = layer;
  if (layer.type === "background") return { ...layer, paint: { "background-color": c.land } };
  if (layer.type === "fill") return { ...layer, paint: { "fill-color": fillOf(id, c), "fill-antialias": true } };
  if (layer.type === "line") return { ...layer, paint: { ...layer.paint, "line-color": lineOf(id, c) } };
  if (layer.type === "symbol") {
    return { ...layer, paint: { ...layer.paint, "text-color": textOf(id, c), "text-halo-color": c.land, "text-halo-width": 1.2, "text-halo-blur": 0.5 } };
  }
  return layer;
}

let base: Promise<StyleSpecification> | null = null;

/** The map's look for light or dark mode. Fetched once, then only recoloured. */
export async function mapStyle(dark: boolean): Promise<StyleSpecification> {
  base ??= fetch(STYLE_URL).then((r) => {
    if (!r.ok) throw new Error(`Map style ${r.status}`);
    return r.json() as Promise<StyleSpecification>;
  });
  try {
    const style = await base;
    const colours = dark ? DARK : LIGHT;
    return { ...style, layers: style.layers.filter((l) => !HIDDEN.test(l.id)).map((l) => recolour(l, colours)) };
  } catch (e) {
    // Try again the next time a map opens.
    base = null;
    throw e;
  }
}
