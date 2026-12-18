# Maptec Route Planning Reference

Use this reference when planning or rendering driving routes, truck routes, waypoint routes, alternative routes, route styling, route summaries, or turn-by-turn steps.

## 中文能力入口

本文件对应功能 **路线规划**：面向路线规划场景，支持驾车路线规划和路线展示。

| 用户需求 | 优先实现 |
|---|---|
| “绘制从国家美术馆到乌节路的驾车路线并标起终点” | 起终点分别解析坐标（美术馆用 `PlaceSearch.search`，乌节路等路名可 `PlaceSearch` 或 `Geocode`），再 `Driving.search`，最后起终点 `Marker` |
| “绘制一个新加坡国立大学到乌节路的驾车路线” | 两端均为具名地点/校园/路名：优先 `PlaceSearch.search`（关键词与用户原文一致），再 `Maptec.Driving.search` |
| “展示驾车路线” | `new Maptec.Driving({ map, enableDrawRoute: true })` |
| “避开高速/收费路” | 使用 `avoid` 参数 |
| “货车路线” | 使用 `Maptec.TruckDriving` 和车辆规格参数 |

## Resolving route endpoints (before Driving.search)

`Driving.search` accepts **`[lng, lat]`** coordinates or **supported place id strings**. It does **not** accept arbitrary address or POI text. Resolve each endpoint first, then call route search.

| Endpoint kind | Resolve with | Examples |
|---|---|---|
| Landmark, venue, mall, brand, airport/station | **`Maptec.PlaceSearch.search`** (`place-search.md`) | 国家美术馆, National Gallery Singapore, Changi Airport |
| Street address with number / postal-style address | **`Maptec.Geocode.getLocation`** (`geocoding.md`) | 10 Bayfront Avenue, 邮编式地址 |
| Road name or corridor only | **`Geocode.getLocation`** or **`PlaceSearch.search`** with correct `region` | 乌节路, Orchard Road |

Rules:

- Do **not** use `Geocode.getLocation` for POI/landmark names when `PlaceSearch` applies; geocoding is for street addresses.
- Use the **same language and wording** as the user for `PlaceSearch` keywords when possible (中文任务用中文 keyword).
- If `PlaceSearch` returns `ZERO_RESULTS`, you may retry `Geocode.getLocation` for that endpoint when it still looks like an address or road name.
- Optional: pass a resolved **`place.id`** into `Driving.search` when the SDK documents it as a supported place id string.

## Capability Selection

- Use `Maptec.Driving` for normal driving routes.
- Use `Maptec.TruckDriving` when the scenario mentions truck, freight, vehicle height/weight/length, cargo constraints, or truck-specific restrictions.
- Resolve each origin/destination with **PlaceSearch or Geocode** per the table above, then pass `[lng, lat]` (or supported place id) into route search.
- Do not pass arbitrary natural-language addresses or POI names directly to route search.
- Do not use a hand-drawn `Polyline` as a substitute for route planning when the requirement is a real route. Use `Driving`/`TruckDriving`; optionally render or restyle the returned path afterward.
- Route planning results must mark direction with start/end icons. Use `Maptec.Marker` at resolved origin/destination (or route path endpoints), for example green "起" and red "终"; include these markers in cleanup.

## Standard driving scenes (AiBuddy / LBS AI Buddy)

**Scope:** Only when the current agent host documents **`maptec_map_action`** (for example AiBuddy / LBS AI Buddy). In generic JSAPI-only contexts, skip this section and follow the JSAPI flows below; do not invent host-only tools.

For **ordinary** Singapore driving between two named places **with start/end markers** (for example 国家美术馆 → 乌节路), **do not hand-write a full `Driving` + polyline scene** when the product supports Map Actions:

- Prefer **`maptec_map_action`** with **`driving.route.v1`** and schema `{ origin, destination, ... }`. The host compiles route resolution, `Driving.search`, polyline decode, and endpoint markers.
- Use **`maptec_publish_code`** only when the request needs behavior **outside** Map Actions (custom UI, multi-step logic, non-catalog overlays).

When custom JSAPI is required, follow **Route rendering contract** below; duplicate long decode helpers in agent code only if the host does not inject them.

## Route rendering contract (after Driving.search)

Live responses often include **`overviewPolyline`** only — **do not assume `route.path`**.

| Approach | Requirements |
|---|---|
| SDK draw | `new Maptec.Driving({ map, enableDrawRoute: true })` and run `search` **inside** `map.on("load")` |
| Custom draw | `enableDrawRoute: false` and **decode `overviewPolyline`** (or step polylines) into `[lng,lat][]`, then `new Maptec.PolylineOverlay({ positions, ... })` + `map.addOverlay` |

Forbidden: markers at endpoints without any successful route geometry; iterating `startLocation` as `[lng,lat]` when it is `{ latitude, longitude }`.

## DrivingOptions

Create the service with a map instance:

- `map: Map`
- `enableDrawRoute?: boolean`. Default `true`; when true, SDK draws the selected route.
- `strokeColor?: string`. Default `"#3FB1CE"`.
- `strokeWeight?: number`. Default `6`.
- `timeout?: number`. Default `10000`.

```js
const driving = new Maptec.Driving({
  map,
  enableDrawRoute: true,
  strokeColor: "#2563eb",
  strokeWeight: 6,
  timeout: 10000
});
```

## Driving.search

Supported call patterns:

```js
driving.search(origin, destination, callback);
driving.search(origin, destination, options, callback);
```

`origin` and `destination` can be `LngLatLike` coordinates or supported place id strings. Prefer `[lng, lat]` after **PlaceSearch or Geocode** per endpoint type. Do not pass plain address text or POI names directly unless they are confirmed place ids.

```js
const origin = [103.8318, 1.3048];
const destination = [103.7764, 1.2966];

driving.search(origin, destination, {
  strategy: "fastest",
  alternatives: true,
  language: "en-GB",
  units: "metric"
}, (error, result) => {
  if (error) {
    console.error("Driving search failed", error);
    return;
  }

  const route = result?.routes?.[0];
  if (!route) {
    console.warn("No route found", result?.status);
    return;
  }

  console.log(route.summary.distanceMeters, route.summary.durationSeconds);
});
```

## 起终点方向标识

路线绘制完成后，应使用 `Maptec.Marker` 标识起点和终点，帮助用户确认路线方向。推荐起点使用绿色“起”，终点使用红色“终”。起终点坐标来自 PlaceSearch/Geocode 解析结果；若路线结果返回 `route.path`，也可以用路径首尾点标识。

```js
function createRouteEndpointElement(label, color) {
  const element = document.createElement("div");
  element.textContent = label;
  Object.assign(element.style, {
    width: "30px",
    height: "30px",
    borderRadius: "999px",
    border: "2px solid #ffffff",
    background: color,
    color: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "800"
  });
  return element;
}

const startMarker = new Maptec.Marker({
  position: origin,
  element: createRouteEndpointElement("起", "#16a34a"),
  anchor: "bottom"
});

const endMarker = new Maptec.Marker({
  position: destination,
  element: createRouteEndpointElement("终", "#dc2626"),
  anchor: "bottom"
});

map.addOverlay(startMarker);
map.addOverlay(endMarker);
```

## DirectionsCommonSearchOptions

`DrivingSearchOptions = DirectionsCommonSearchOptions`.

`DirectionsCommonSearchOptions` does not include `mode`. Choose route mode by service class: use `Maptec.Driving` for normal driving and `Maptec.TruckDriving` for truck routing.

Fields:

- `waypoints?: LngLatLike[]`. Intermediate points.
- `departureTime?: string`. ISO 8601, for example `"2025-10-31T10:00:00Z"`.
- `strategy?: "fastest" | "shortest" | "eco" | "balanced"`. Default `"fastest"`.
- `alternatives?: boolean`. Default `false`.
- `language?: string`. Default `"en-GB"`.
- `units?: "metric" | "imperial"`. Default `"metric"`.
- `avoid?: DrivingAvoid`.
- `bearing?: number`. Origin heading `0..359`, helps road snapping.
- `radius?: number`. Origin/destination matching radius in meters.

```js
driving.search(origin, destination, {
  waypoints: [[103.82, 1.31]],
  strategy: "shortest",
  alternatives: true,
  avoid: { criteria: ["tolls", "ferries"] },
  bearing: 90,
  radius: 50
}, callback);
```

## DrivingAvoid

`DrivingAvoid`:

- `criteria?: ("tolls" | "highways" | "ferries")[]`
- `areas?: string[]`. AI-defined areas such as `["high_crime_zones"]`.
- `polygons?: any[]`. GeoJSON Polygon Geometry objects.

```js
const avoid = {
  criteria: ["tolls", "ferries"],
  polygons: [
    {
      type: "Polygon",
      coordinates: [[
        [100.505, 13.760],
        [100.515, 13.760],
        [100.515, 13.768],
        [100.505, 13.768],
        [100.505, 13.760]
      ]]
    }
  ]
};
```

## TruckDriving

`Maptec.TruckDriving` uses the same search pattern as `Driving`, with truck-specific `vehicleSpec`.

`TruckDrivingSearchOptions = DirectionsCommonSearchOptions & { vehicleSpec?: DrivingVehicleSpec }`.

Use `TruckDrivingSearchOptions` when the route must consider truck dimensions, gross weight, cargo, or truck-restricted roads. If `vehicleSpec` is omitted, the server plans with generic truck defaults.

`DrivingVehicleSpec`:

- `heightMeters?: number`
- `lengthMeters?: number`
- `weightTons?: number`
- `payloadType?: string[]`

```js
const truck = new Maptec.TruckDriving({
  map,
  enableDrawRoute: true
});

truck.search(origin, destination, {
  vehicleSpec: {
    heightMeters: 4.2,
    weightTons: 40,
    lengthMeters: 16
  },
  avoid: { criteria: ["ferries"] },
  alternatives: true
}, callback);
```

Truck search supports the same call patterns:

```js
truck.search(origin, destination, callback);
truck.search(origin, destination, truckOptions, callback);
```

Truck-specific option example:

```js
truck.search(origin, destination, {
  vehicleSpec: {
    heightMeters: 3.8,
    weightTons: 20,
    lengthMeters: 12
  },
  avoid: { criteria: ["ferries"] },
  alternatives: true,
  strategy: "shortest"
}, (error, result) => {
  if (error) return console.error(error);
  console.log(result?.routes);
});
```

## Result Types

`DrivingCallback = (error, result?) => void`.

`DrivingError`:

- `code: string`
- `message: string`

`DrivingResult`:

- `status: "OK" | "NO_ROUTE_FOUND" | "ERROR"`
- `routes?: DrivingRoute[]`
- `error?: DrivingError`

`DrivingRoute`:

- `summary: DrivingSummary`
- `legs: DrivingLeg[]`
- `overviewPolyline?: string`. **Common live geometry** from directions APIs: Google-encoded polyline (precision `1e5`). Decode before custom `PolylineOverlay` when `path` is absent.
- `path?: LngLat[]`. Optional decoded coordinates when the SDK provides them. **Do not assume `path` exists** in production responses.
- `warnings?: string[]`

`DrivingSummary`:

- `distanceMeters: number`
- `durationSeconds: number`
- `trafficDurationSeconds?: number`

`DrivingLeg`:

- `startAddress: string`
- `endAddress: string`
- `summary: DrivingSummary`
- `steps: DrivingStep[]`

`DrivingStep`:

- `instruction: string`
- `startLocation: LngLatLike`
- `endLocation: LngLatLike`
- `distanceMeters: number`
- `durationSeconds: number`
- `polyline: string` (encoded; same encoding as `overviewPolyline`)
- `turnType: string`

### Extracting a drawable path

Prefer `new Maptec.Driving({ map, enableDrawRoute: true })` so the SDK draws the route. When you must draw yourself (for example `enableDrawRoute: false` + `PolylineOverlay`):

1. Use `route.overviewPolyline` (or concatenate step `polyline`s).
2. Decode with a standard Google encoded-polyline decoder (precision `1e5`) into `[lng, lat][]`.
3. Normalize `{ latitude, longitude }` to `[longitude, latitude]` before overlays or array destructuring.
4. Never pass location objects into `forEach(([lng, lat]) => …)` — that throws **`object is not iterable`** even when HTTP 200 / `status: OK`.

```js
function decodeOverviewPolyline(encoded) {
  if (!encoded || typeof encoded !== "string") return [];
  const points = [];
  let index = 0, lat = 0, lng = 0;
  const chunk = () => {
    let result = 0, shift = 0, byte = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    return result & 1 ? ~(result >> 1) : result >> 1;
  };
  while (index < encoded.length) {
    lat += chunk();
    lng += chunk();
    points.push([lng / 1e5, lat / 1e5]);
  }
  return points;
}

function routePath(route) {
  if (Array.isArray(route?.path) && route.path.length >= 2) return route.path;
  return decodeOverviewPolyline(route?.overviewPolyline);
}

function toLngLat(location) {
  if (!location) return null;
  if (Array.isArray(location)) return location;
  const lng = location.longitude ?? location.lng;
  const lat = location.latitude ?? location.lat;
  return lng == null || lat == null ? null : [lng, lat];
}
```

## Route from user-named endpoints (PlaceSearch + Driving)

Prefer **PlaceSearch** for landmarks/venues; use **Geocode** only for street addresses. Example: 国家美术馆 → 乌节路 (Singapore).

```js
const placeSearch = new Maptec.PlaceSearch({ region: "sg", language: "zh-CN" });
const geocode = new Maptec.Geocode({ region: "SG", language: "zh-CN" });
const driving = new Maptec.Driving({ map, enableDrawRoute: true });

function resolvePlaceKeyword(keyword) {
  return new Promise((resolve, reject) => {
    placeSearch.search(keyword, { region: "sg", language: "zh-CN" }, (error, result) => {
      if (error) {
        reject(error);
        return;
      }
      const place = result?.places?.[0];
      const position = toLngLat(place?.location);
      if (!position) {
        reject(new Error(`No PlaceSearch result for ${keyword}`));
        return;
      }
      resolve({ position, label: place.displayName?.text || place.name || keyword });
    });
  });
}

function resolveStreetOrRoad(query) {
  return new Promise((resolve, reject) => {
    geocode.getLocation(query, { region: "SG", language: "zh-CN" }, (error, result) => {
      if (error) {
        reject(error);
        return;
      }
      const location = result?.results?.[0]?.geometry?.location;
      const position = toLngLat(location);
      if (!position) {
        reject(new Error(`No geocode result for ${query}`));
        return;
      }
      resolve({ position, label: query });
    });
  });
}

Promise.all([
  resolvePlaceKeyword("国家美术馆"),
  resolveStreetOrRoad("乌节路, Singapore")
]).then(([start, end]) => {
  const origin = start.position;
  const destination = end.position;
  driving.search(origin, destination, { strategy: "fastest", language: "zh-CN" }, (error, result) => {
    if (error) return console.error(error);
    const route = result?.routes?.[0];
    const path = routePath(route);
    if (path.length >= 2) {
      const bounds = path.reduce((nextBounds, point) => [
        [Math.min(nextBounds[0][0], point[0]), Math.min(nextBounds[0][1], point[1])],
        [Math.max(nextBounds[1][0], point[0]), Math.max(nextBounds[1][1], point[1])]
      ], [path[0], path[0]]);
      map.fitBounds(bounds, { padding: 80 });
    }
    // Add 起/终 markers at origin/destination (see section above).
  });
});
```

(`routePath` and `toLngLat` are defined in **Extracting a drawable path** above.)

For two campus/landmark names (e.g. university to shopping street), resolve **both** endpoints with `PlaceSearch.search` using the user's phrases before `Driving.search`.

## Service Methods

Route services expose:

- `search(...)`
- `clear()`: clear drawn route.
- `setActiveRoute(index)`: switch active route by route index when alternatives exist.
- `setStyle(style)`: update route drawing style when supported.

## Pitfalls

- Do not decompose a route request into only markers. A route request must call `Driving.search` or `TruckDriving.search`.
- Do not pass address or POI text to route search. Resolve with **PlaceSearch** (POI/landmark) or **Geocode** (street address) first.
- Do not use `Geocode.getLocation` for landmark/venue POI names when `PlaceSearch.search` is the correct tool.
- Do not pass `mode` in search options. Route mode is selected by `Maptec.Driving` or `Maptec.TruckDriving`.
- Live direction responses commonly return **`overviewPolyline` only**. Assuming `route.path` and iterating `legs`/`startLocation` objects as coordinate pairs throws (`object is not iterable`) and looks like a false route-planning failure even when `status: OK`.
- If `enableDrawRoute` is `true`, avoid also drawing a duplicate custom `Polyline` unless product intentionally needs a second visual.
- When `alternatives: true`, render route selection UI or call `setActiveRoute(...)`; otherwise the user cannot compare alternatives.
- Truck constraints belong in `vehicleSpec`, not in normal `DrivingSearchOptions`.
- Do not use `TruckDriving` for normal passenger-car routing unless the user specifically needs truck restrictions.

## Agent 规则

- 真实路线规划必须使用 `Maptec.Driving.search` 或 `Maptec.TruckDriving.search`，不能用手写折线冒充。
- 起终点解析：**场馆、地标、商场、品牌、机场/车站** → `Maptec.PlaceSearch.search`；**门牌/街道地址** → `Maptec.Geocode.getLocation`；**路名**可 Geocode 或 PlaceSearch，并设置正确 `region`。禁止用 Geocode 代替 POI 检索。
- 关键词尽量与用户原文一致（中文场景用中文 keyword）。
- 优先 `enableDrawRoute: true`；自定义画线时必须解码 `overviewPolyline`（或 step `polyline`），禁止假设存在 `route.path`。
- `startLocation`/`endLocation` 为 `{ latitude, longitude }` 时先转成 `[longitude, latitude]`，禁止对对象做数组解构。
- 货车路线只有在用户明确提到货车、载重、限高、限宽、货运等约束时才使用 `TruckDriving`。
- 路线结果必须处理 `NO_ROUTE_FOUND`、错误和空 `routes`，不能渲染假路线。
- 路线规划必须使用 `Maptec.Marker` 增加起终点图标，起点标识“起”，终点标识“终”，并在清理阶段移除这两个 Marker。
