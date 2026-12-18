# queryRenderedFeatures 渲染要素查询参考

当用户要求点击拾取地图要素、框选要素、查询当前视口内可见要素，限定图层/覆盖物查询，或通过 **`map.pick`** 拾取覆盖物实例并按 ID 更新样式时，使用本参考。

## map.pick 覆盖物拾取

`map.pick` 在地图画布像素坐标处拾取**覆盖物实例**（及 GeoJSON/Circle 聚合簇），返回 `{ object, id?, cluster? }`。与 `queryRenderedFeatures` 不同：前者面向 Overlay 批量项的高亮/编辑，后者面向样式图层或已确认 `overlays` 列表的 GeoJSON 式要素查询。

已确认签名：

```ts
map.pick(windowPosition, width?, height?)
```

- `windowPosition`：`[x, y]` 或 `{ x, y }`，相对地图画布左上角；点击场景优先使用 `event.point`。
- `width` / `height`：拾取窗口像素尺寸，默认 `3`；目标较细时可适当增大（如 `7`）。
- 返回值：`undefined` 表示未命中；`object` 为 Overlay/Marker 等实例；`id` 为业务项 ID 或聚合簇 ID；`cluster: true` 表示命中聚合簇。

```js
let selection;

const onMapClick = (event) => {
  const picked = map.pick(event.point, 7, 7);

  if (
    picked?.object === clusteredGeoJSONOverlay &&
    typeof picked.id === "number" &&
    picked.cluster
  ) {
    const center = map.unproject(event.point);
    clusteredGeoJSONOverlay
      .getClusterExpansionZoom(picked.id)
      .then((zoom) => map.easeTo({ center, zoom }))
      .catch(console.error);
    return;
  }

  if (!picked) {
    if (selection) {
      applyNormalStyle(selection.overlay, selection.id);
      selection = undefined;
    }
    return;
  }

  if (selection) {
    applyNormalStyle(selection.overlay, selection.id);
  }
  applySelectedStyle(picked.object, picked.id);
  selection = { overlay: picked.object, id: picked.id };
};

map.on("click", onMapClick);
```

拾取后按类型更新单项样式（`id` 来自 `pick` 返回值）：

| 覆盖物 | 典型更新 API |
| --- | --- |
| `TextOverlay` | 按返回的 id 调用 `overlay.getItem(id)` 或 `overlay.updateItem({id, text})` |
| `WallOverlay` | 返回墙体 ID，使用 `overlay.updateItem({id, fillOpacity: 0.8})` |
| `ModelOverlay` / `ModelInstanceOverlay` | 直接修改命中的 `object`（单模型或 ModelInstance）的 heading 等属性，不能要求命中结果带 id |
| `PointOverlay` | `overlay.updateItem({ id, fillColor, size, ... })` |
| `Polyline3DOverlay` | `overlay.updateItem({ id, strokeColor, strokeWidth, ... })` |
| `PulseLinkOverlay` | `overlay.updateItem({ id, start?, end?, properties? })`；线色与脉冲用覆盖物级 `lineColors`、`pulseColors` 或样式回调，不要放进 `updateItem` |
| `IconOverlay` | `overlay.updateItem({ id, iconImage, textColor, ... })` |
| `CircleOverlay` | `overlay.updateItem({ id, fillColor, ... })` |
| `HexagonOverlay` | `overlay.updateItem({ id, topColor, sideColor, ... })` |
| `GeoJSONOverlay` | 按要素更新样式字段（见 overlay 文档） |

`Marker`、`Popup` 等也可被 `pick` 命中；样式通常通过 DOM/CSS 或实例属性调整，不要假设所有 Overlay 都支持 `updateItem`。

清理阶段：`map.off("click", onMapClick)`，并重置已高亮项。

## 查询边界

`map.queryRenderedFeatures` 查询当前已渲染且可见的要素，坐标参数是相对地图画布左上角的像素坐标，不是经纬度。

已确认签名：

```ts
map.queryRenderedFeatures(pointOrBox?, options?)
```

- 单点：`[x, y]` 或地图事件的 `event.point`
- 框选：`[[left, top], [right, bottom]]`
- 省略 geometry：查询当前视口
- options：`overlays`、`layers`、`filter`、`availableImages`、`validate`

如果同时传入 `overlays` 和 `layers`，SDK 忽略 `layers`。

## 点击查询

```js
const onMapClick = (event) => {
  const features = map.queryRenderedFeatures(event.point);
  if (features.length === 0) {
    console.log("当前位置没有可见要素");
    return;
  }
  console.log(features);
};

map.on("click", onMapClick);
```

## 限定覆盖物

```js
const features = map.queryRenderedFeatures(event.point, {
  overlays: [geojsonOverlay, circleOverlay, polylineOverlay, polygonOverlay],
  validate: true
});
```

`overlays` 在 v1.8.1 支持 `GeoJSONOverlay`、`CircleOverlay`、`PolylineOverlay`、`PolygonOverlay`、`IconOverlay`、`PrismOverlay`、`HeatmapOverlay`、`HexagonOverlay`、`MaskOverlay`。不要传入 Heatmap3D、文字、墙体或模型覆盖物。

## 框选查询

```js
const start = [120, 100];
const end = [420, 360];
const confirmedLayerIds = ["CONFIRMED_STYLE_LAYER_ID"];
const features = map.queryRenderedFeatures([start, end], {
  layers: confirmedLayerIds
});
```

拖拽框选时应把起止点归一化为左上角和右下角：

```js
const box = [
  [Math.min(start[0], end[0]), Math.min(start[1], end[1])],
  [Math.max(start[0], end[0]), Math.max(start[1], end[1])]
];
```

## 全视口查询

```js
const confirmedLayerIds = ["CONFIRMED_STYLE_LAYER_ID"];
const visibleFeatures = map.queryRenderedFeatures({
  layers: confirmedLayerIds
});
```

省略 geometry 时，第一个参数可以直接传 options。全视口结果可能很多，应设置图层或过滤条件，并对 UI 展示数量设上限。

## 过滤与结果处理

```js
const confirmedLayerIds = ["CONFIRMED_STYLE_LAYER_ID"];
const features = map.queryRenderedFeatures(event.point, {
  layers: confirmedLayerIds,
  filter: ["==", ["get", "CONFIRMED_PROPERTY_NAME"], "CONFIRMED_VALUE"],
  validate: true
});

const uniqueFeatures = Array.from(
  new Map(features.map((feature) => [
    `${feature.layer?.id ?? ""}:${feature.id ?? JSON.stringify(feature.geometry)}`,
    feature
  ])).values()
);
```

跨 tile 的同一逻辑要素可能重复出现；有稳定 `feature.id` 时优先用它去重。不要假设所有结果都有相同 properties。图层 ID 和过滤字段必须来自当前已加载样式或项目配置，不能照抄示例占位符。

## 清理

```js
function cleanup() {
  map.off("click", onMapClick);
}
```

框选 UI 还应清理鼠标事件、选择框 DOM 和临时 Popup/Overlay。

## Agent 规则

- 需要**高亮或编辑单个覆盖物 batch 项**时优先 `map.pick` + `updateItem`；需要**样式图层要素列表或框选 GeoJSON 要素**时用 `queryRenderedFeatures`。
- 像素查询参数不能使用 `[lng, lat]`。
- 点击查询优先使用地图事件的 `event.point`，不要自行把经纬度当像素。
- `map.pick` 的 `id` 必须原样传给对应 `updateItem`，不要自行换算为数组下标，除非 reference 明确说明。
- 同时传入 `overlays` 和 `layers` 时明确说明 `layers` 会被忽略。
- 全视口查询必须考虑结果上限、去重和空结果。
- `layers` 和 `filter` 中的图层 ID、属性名和值必须来自当前样式或业务数据定义。
- `validate: false` 只用于过滤表达式已预先校验的性能场景。
