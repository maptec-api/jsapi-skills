# 海量圆点、飞线与空间三维折线参考

当用户要求**十万级纯色圆点**、**起点到终点的 OD 飞线/脉冲链路**或**带标高的空间三维折线**时，使用本参考。基础圆/线/面/GeoJSON 见 `references/overlay.md`；其余高级覆盖物按分专题读取，**不要**用本文件替代它们。

## 分专题路由（优先读对应文档）

| 用户需求 | 读取 |
|---|---|
| 自定义图标、文字注记、图标聚合与点击展开 | `references/icon-overlay.md` |
| 三维棱柱、平面/3D 热力、蜂窝柱、区域遮罩 | `references/visualization-overlays.md` |
| Circle 波纹、雷达、阴影、发光与圆点聚合 | `references/circle-effects.md` |
| 统一显隐、按 ID 查询、清空全部覆盖物 | `references/overlay-manager.md` |
| 点击/框选查询当前渲染要素 | `references/query-rendered-features.md` |

本文件只展开 **`Maptec.PointOverlay`**、**`Maptec.PulseLinkOverlay`**、**`Maptec.Polyline3DOverlay`**。

统一生命周期：`map.addOverlay(overlay)`、`map.removeOverlay(overlay)`。上述三类以展示为主；点击高亮或编辑单项时使用 `map.on('click')` + `map.pick` + `updateItem`（见 `query-rendered-features.md`）；框选或查询样式图层/GeoJSON 要素时用 `queryRenderedFeatures`。有绑定则清理阶段必须解绑。

坐标均为 `[lng, lat]`；`PointOverlay`、`Polyline3DOverlay` 支持可选高度 `[lng, lat, altitude]`（米）。

## PointOverlay

面向大批量圆点（可达数十万级），走专用渲染路径；支持按点样式、`additive` 混合与 TypedArray 批量数据。需要自定义图标或文字时读 `icon-overlay.md`；需要属性驱动点线面或 `pointCluster` 时优先 `GeoJSONOverlay`（见 `overlay.md`）。

对象模式：

```js
const points = new Maptec.PointOverlay({
  size: 4,
  fillColor: "#3FB1CE",
  strokeWidth: 1,
  strokeColor: "#ffffff",
  blendMode: "normal",
  depthTest: true,
  data: [
    { id: "a", position: [103.82, 1.35, 0] },
    { id: "b", position: [103.83, 1.36, 120], fillColor: "#ff6600", size: 8 }
  ]
});

map.addOverlay(points);
```

高性能数组模式（调用方持有数组，不复制）：

```js
const data = {
  positions: new Float64Array([103.82, 1.35, 0, 103.83, 1.36, 50]),
  indices: new Uint32Array([0, 1])
};
points.data = data;
```

常用配置：`blendMode` 为 `'additive'` 时重叠区域更亮，适合密度可视化；`depthTest` 控制与地形的深度关系。更新数据通过 `overlay.data` 赋值。

## PulseLinkOverlay

起点到终点的弧线飞线，支持沿线渐变、虚线、脉冲光带；样式可按每条 `link` 回调。

```js
const flylines = new Maptec.PulseLinkOverlay({
  links: [
    {
      start: [103.8545, 1.2838],
      end: [103.8318, 1.3048],
      properties: { name: "Orchard", pulseSpeed: 1200 }
    }
  ],
  unit: "meter",
  lineWidth: [220, 16],
  height: ({ linkDistance }) => linkDistance / 3 + 10,
  lineColors: ["rgb(255,228,105)", "rgb(255,164,105)", "rgba(1, 34, 249, 1)"],
  pulseColors: ["rgba(255, 255, 0, 1)", "rgba(255, 255, 0, 0)"],
  pulseSpeed: ({ properties }) => properties.pulseSpeed,
  pulseLength: 1500,
  sampleCount: 30,
  depthTest: true
});

map.addOverlay(flylines);
```

- `links[].start` / `links[].end`：`LngLatLike`（`[lng, lat]`）。
- `unit`: `'px'` 或 `'meter'`，影响线宽、弧高、脉冲长度等量纲。
- `lineWidth`: `[起点宽度, 终点宽度]`，可与 `unit` 配合实现锥形飞线。
- 更新链路：`flylines.links = nextLinks`。
- 拾取后更新单条飞线：`map.pick` 返回的 `id` 传给 `flylines.updateItem({ id, ... })`；线色与脉冲用覆盖物级属性或样式回调，见 `query-rendered-features.md`（勿把 `lineColors` / `pulseColors` 放进 `updateItem`）。

## Polyline3DOverlay

空间折线：顶点可带高度，适合 3D 管道、空中航线、立体路径；支持全局默认样式 + 逐线覆盖。展示真实道路平面导航线仍用 `PolylineOverlay` + `Driving`（见 `routing.md`）。

```js
const lines3d = new Maptec.Polyline3DOverlay({
  strokeWidth: 6,
  strokeCap: "round",
  strokeJoin: "round",
  depthTest: true,
  data: [
    {
      id: "route-a",
      positions: [
        [103.82, 1.35, 0],
        [103.83, 1.36, 150],
        [103.84, 1.34, 80]
      ],
      strokeColor: "#00a9bd"
    }
  ]
});

map.addOverlay(lines3d);
```

覆盖物级线型示例（作用于全部线路）：

```js
lines3d.setOptions({
  strokeDasharray: [8, 4],
  strokeGradient: [
    { progress: 0, color: "#2563eb" },
    { progress: 1, color: "#ef4444" }
  ],
  showDirection: true,
  glowPower: 0.6
});
```

- `data`：`Polyline3DItem[]` 或 `Polyline3DArrayData`（`Float64Array` 位置 + `indices` 等，适合海量线）。
- 每项可设 `strokeColor`、`strokeWidth`、`strokeOpacity`、`strokeCap`、`strokeJoin`。
- 覆盖物级线型（`setOptions` 或构造选项，不对单条 `Polyline3DItem` 覆写）：`strokeDasharray` 虚线；`strokeGradient` 沿线渐变（至少 2 个 `{ progress, color }` 停点，progress 0–1 升序）；`showDirection`、`directionColor`、`directionImage`（须 `map.addImage` 注册的 ID 或合法图片源）、`directionImageGap` 箭头线；`glowPower`（0–1 发光线）；`taperPower` 锥形线宽。清除渐变/虚线时对属性赋值可传 `null`；`setOptions` 里仅 `null` 清除，不传表示不改动。
- 拾取后高亮单条线：`map.pick` 返回的 `id` 传给 `lines3d.updateItem({ id, strokeColor: "..." })`（见 `query-rendered-features.md`）。
- 3D 场景建议适当 `map` 的 `pitch`、`maxPitch`。

## 视图适配

- 圆点：对全部 `position` 计算 `LngLatBounds` 后 `map.fitBounds`。
- 飞线：合并所有 `start`、`end`。
- 三维折线：对所有顶点（含高度）求平面 bounds 后 `fitBounds`；已倾斜场景可在 `fitBounds` 后 `easeTo` 调整 `pitch`/`bearing`。

## 注意事项

- 不要编造 `Maptec.FlyLine` 等未导出类名；类名以 `@maptec/maptec-js` 包导出与 `Maptec.d.ts` 为准。
- 高性能场景优先 TypedArray / 批量 API，避免在循环中创建数万 `Marker`。
- `PulseLinkOverlay`、`Polyline3DOverlay` 依赖 WebGL 与地图倾斜；低性能设备应控制数据量。
- `Polyline3DOverlay` 线宽用 `strokeWidth`；`PulseLinkOverlay` 用 `lineWidth`；与宽度、弧高、脉冲长度相关的量纲统一通过 `unit: 'px' | 'meter'` 指定。

## Agent 规则

- 海量纯色圆点 → `PointOverlay`（本文件）；自定义图标批量点位 → `icon-overlay.md`。
- OD 流向弧线、脉冲飞线 → `PulseLinkOverlay`（本文件）。
- 带标高折线、立体路径 → `Polyline3DOverlay`（本文件）。
- 热力、棱柱、蜂窝、遮罩 → **只读** `visualization-overlays.md`，不要在本文件重复实现。
- 添加后按可见几何做 `fitBounds` 或合理的 `easeTo`；清理时 `map.removeOverlay` 并解绑地图点击等交互。
