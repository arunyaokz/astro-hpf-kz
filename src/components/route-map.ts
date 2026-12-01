import maplibregl from "maplibre-gl";

const LAND_ROUTE = [
  [[87.62, 43.83], [80.42, 44.21], [76.9, 43.24]],
  [[76.9, 43.24], [68.2, 45.4], [59.7, 45.0], [51.9, 43.42]],
  [[49.87, 40.42], [44.79, 41.72], [41.67, 42.15]],
  [[28.66, 44.17], [19.05, 47.5], [16.37, 48.21]],
];
const SEA_ROUTE = [
  [[51.9, 43.42], [51.0, 42.4], [49.87, 40.42]],
  [[41.67, 42.15], [35.0, 43.2], [28.66, 44.17]],
];

export function mountRouteMap(container: HTMLElement) {
  const map = new maplibregl.Map({
    container,
    interactive: false,
    pixelRatio: Math.min(window.devicePixelRatio, 2),
    canvasContextAttributes: { powerPreference: "low-power" },
    attributionControl: false,
    bounds: [[10.5, 35.5], [93, 55.5]],
    fitBoundsOptions: { padding: { top: 28, bottom: 28, left: 36, right: 36 } },
    style: {
      version: 8,
      sources: { omt: { type: "vector", url: "https://tiles.openfreemap.org/planet" } },
      layers: [
        { id: "bg", type: "background", paint: { "background-color": "#0e0a28" } },
        { id: "water", type: "fill", source: "omt", "source-layer": "water", paint: { "fill-color": "#070420" } },
        { id: "borders", type: "line", source: "omt", "source-layer": "boundary",
          filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]],
          paint: { "line-color": "rgba(255,255,255,.14)", "line-width": 0.8 } },
      ],
    },
  });

  map.on("error", (event) => console.warn("RouteMap map error:", event.error?.message));
  /* The renderer can stall pre-load when the map mounts mid-scroll; a resize kick unsticks it. */
  const resizeFrame = requestAnimationFrame(() => map.resize());
  map.once("load", () => {
    map.resize();
    map.addSource("corridor", {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [
          { type: "Feature", properties: { kind: "land" }, geometry: { type: "MultiLineString", coordinates: LAND_ROUTE } },
          { type: "Feature", properties: { kind: "sea" }, geometry: { type: "MultiLineString", coordinates: SEA_ROUTE } },
        ],
      },
    });
    map.addLayer({ id: "corridor-glow", type: "line", source: "corridor",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#7658ff", "line-width": 7, "line-blur": 6, "line-opacity": 0.35 } });
    map.addLayer({ id: "corridor-land", type: "line", source: "corridor",
      filter: ["==", ["get", "kind"], "land"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#9c8cff", "line-width": 2.4 } });
    map.addLayer({ id: "corridor-sea", type: "line", source: "corridor",
      filter: ["==", ["get", "kind"], "sea"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#9c8cff", "line-width": 2.2, "line-dasharray": [0.2, 2.2] } });

    const nodes = JSON.parse(container.dataset.nodes ?? "[]");
    for (const node of nodes) {
      if (!Number.isFinite(node.lng) || !Number.isFinite(node.lat)) continue;
      const el = document.createElement("div");
      el.className = `rm-node rm-node--${node.pos}${node.hub ? " rm-node--hub" : ""}`;
      const label = document.createElement("div");
      label.className = "rm-label";
      const place = document.createElement("strong");
      place.textContent = node.place;
      const role = document.createElement("small");
      role.textContent = node.role;
      label.appendChild(place);
      label.appendChild(role);
      el.appendChild(document.createElement("i"));
      el.appendChild(label);
      new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([node.lng, node.lat]).addTo(map);
    }
    container.setAttribute("data-map-ready", "");
  });

  return () => {
    cancelAnimationFrame(resizeFrame);
    container.removeAttribute("data-map-ready");
    map.remove();
  };
}
