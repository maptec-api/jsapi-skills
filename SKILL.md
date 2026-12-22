---
name: jsapi-skills
description: 为 AI Agent 提供 MAPTEC JSAPI 服务能力的 Skill 集合，支持地图加载、交互、控件、事件、文字标注、三维模型、程序化三维场景（Three.js 导出 GLB 落图）、地图截图、基础与高级可视化覆盖物、地点检索、路线规划、自定义图层等功能，让AI能够精准选择类、方法、参数、生命周期和清理方式。
---

# Maptec JSAPI Skill

为 AI Agent 提供 MAPTEC JSAPI 服务能力的 Skill 集合，支持地图加载、交互、控件、事件、文字标注、三维模型、地图截图、基础与高级可视化覆盖物、地点检索、路线规划、自定义图层等功能，让AI能够精准选择类、方法、参数、生命周期和清理方式。

## 合规使用说明（Compliance Guidelines）

1. 当前 Maptec JSAPI 正式开放的地图服务区域为新加坡，其他地区以 Maptec 开放平台公布的服务范围为准。
2. 开发者及 AI Agent 应在已开放的服务区域及授权范围内使用地图服务，并遵守地图应用发布地及目标市场适用的地图管理、地理信息安全等法律法规。
3. 不得擅自修改依法应当保留的地图要素、移除必要的版权标识或超出授权范围使用地图数据。
4. 涉及个人信息处理的，应遵守适用的个人信息保护法律法规，不得泄露私密凭证或绕过服务访问限制。
5. 本 Skill 的开源许可不构成对底层地图数据及 API 服务的额外授权。

## 安装接入

支持 Script 和 npm 两种方式接入 MAPTEC JSAPI，Script 适合用于 HTML 页面使用，npm 适合用于工程化项目使用。

### Script 接入

通过 [unpkg](https://unpkg.com) 加载已发布的 `@maptec/maptec-js`（示例固定为 v1.8.0）：

```html
<link rel="stylesheet" href="https://unpkg.com/@maptec/maptec-js@1.8.0/maptec.css">
<script src="https://unpkg.com/@maptec/maptec-js@1.8.0/Maptec.js"></script>
```

Script 加载完成后，通过全局对象 `Maptec` 使用 JSAPI。

### npm 接入

```bash
npm i @maptec/maptec-js
```

安装完成后，可执行以下命令检查依赖是否安装成功：

```bash
npm ls @maptec/maptec-js
```

## 鉴权

- Header：`Authorization: Bearer $MAPTEC_JSAPI_KEY`
- `MAPTEC_JSAPI_KEY` 从环境变量获取
- 若未设置，提示用户执行：
  `export MAPTEC_JSAPI_KEY=<你的 MAPTEC JSAPI Key>`

## 功能列表

| 能力 | 说明 | 用户示例 |
|---|---|---|
| 地图加载 | 创建地图实例，初始化加载地图 | “生成一个新加坡的地图” |
| 地图交互 | 支持地图拖拽、缩放、旋转、倾斜、手势控制、交互开关配置 | “禁止用户旋转或拖拽地图” |
| 地图控件 | 支持缩放导航、比例尺、全屏、指南针、鹰眼控件的位置配置、添加、移除与清理 | “在地图右下角添加比例尺控件” |
| 样式切换 | 支持白天、黑夜和 TMC 交通底图样式切换 | “将地图切换为交通态势样式”“增加一个按钮切换白天和黑夜地图” |
| 底图标注 | 支持底图文字/图标语言切换和显隐控制 | “底图显示中文”“隐藏底图 POI 名称” |
| 事件监听 | 支持地图事件和用户交互监听，配置地图点击、缩放变化、中心点变化、覆盖物点击等事件监听代码 | “点击地图获取当前位置的经纬度”“监听地图缩放级别变化” |
| Marker | 面向业务可视化场景，支持 Marker 覆盖物 | “在点击位置增加Marker点” |
| 矢量覆盖物 | 支持点、线、圆、多边形和 GeoJSON；支持 Circle 波纹、雷达、阴影、发光与聚合 | “在地图上绘制雷达扫描点并对密集点聚合” |
| 批量图标 | 支持 IconOverlay 图标、文字、碰撞避让和点聚合 | “批量展示站点图标和名称” |
| 高级可视化 | 支持三维棱柱、二维/三维热力、三维蜂窝、区域遮罩、海量圆点、OD 飞线与空间三维折线 | “把订单密度展示成三维热力图”“画 OD 飞线” |
| 覆盖物管理 | 支持统一显隐、按 ID 查询、批量添加/移除和清空 | “隐藏全部业务覆盖物并按 ID 恢复一个图层” |
| 渲染要素查询 | 支持点击、框选和全视口查询当前可见要素；支持 `map.pick` 拾取覆盖物并按 ID 更新样式 | “框选并列出当前区域内的 POI”“点击圆点高亮所选海量点” |
| 文字标注 | TextOverlay 批量绘制纯文字，支持高度和描边 | “标注仓库名称” |
| 三维模型 | ModelOverlay 加载单个模型，ModelInstanceOverlay 批量复用模型 | “显示一组车辆” |
| 程序化三维场景 | Three.js 建模导出 GLB，内存交给 ModelOverlay / 实例批量落图 | “在坐标旁建三座蓝顶仓库和办公楼” |
| 三维墙体 | WallOverlay 沿路径拉伸墙面 | “绘制园区电子围栏” |
| 地图截图 | printScreen 导出视口或局部图片 | “下载高清 PNG” |
| 自定义图层 | 自定义 WebGL / Three.js 渲染 | “使用自定义着色器” |
| 信息窗口 | 面向业务可视化场景，支持信息窗口覆盖物 | “点击地图增加一个信息窗口展示当前位置经纬度” |
| 轨迹动画 | 面向动态轨迹可视化场景，支持关键帧轨迹、行驶轨迹增长、图标沿线移动、车头自动朝向、视角跟随 | “让小车图标沿路线移动”“实现轨迹回放并支持暂停、继续、停止” |
| POI检索 | 面向 POI 检索场景，支持关键词检索、周边检索、类型检索、详情检索 | “搜索新加坡所有咖啡馆并标注在地图上”“乌节路附近的餐厅” |
| 路线规划 | 面向路线规划场景，支持驾车路线规划和路线展示 | “绘制一个新加坡国立大学到乌节路的驾车路线” |
| 地理编码 | 面向街道/门牌地址解析，支持将地址转换为经纬度坐标 | “将 10 Bayfront Avenue 转换为坐标并标注” |
| 逆地理编码 | 面向坐标反查地址场景，支持将经纬度转换为地址信息 | “将用户当前位置坐标转换为详细地址” |

## 能力路由

以下能力以 SDK v1.8.0 为基准。旧版项目先检查已安装版本，按需读取相关参考文档：

- **地图加载**：`references/map.md`。
- **地图交互**：`references/operate.md`。
- **地图控件**：`references/controls.md`。
- **样式切换 / TMC 交通底图**：`references/map-style.md`；运行时样式切换使用 `map.setStyle(styleID)`。
- **底图标注语言与显隐**：`references/map-labels.md`。
- **事件监听**：`references/events.md`；涉及 Marker、矢量覆盖物或信息窗口事件时读取对应能力文档。
- **Marker**：`references/marker.md`。
- **矢量覆盖物**：`references/overlay.md`；Circle 波纹、雷达、阴影、发光或聚合读取 `references/circle-effects.md`。
- **批量图标**：`references/icon-overlay.md`。
- **纯文字与带高度的标注**：`references/text-overlay.md`。图文组合与碰撞避让用 IconOverlay，自定义 HTML 用 Marker。
- **单个或批量 glTF / GLB 模型**：优先读取 `references/model-overlay.md`。
- **生成模型、程序化建模、构建三维场景、园区概念方案**（可编辑 JS 重建布局）：读取 `references/3d-scene.md`，落图 API 仍以 `references/model-overlay.md` 为准。按需参考以下建模示例。
  - 物流园与坡顶仓库：`references/3d-scene-logistics.md`
  - 现代办公楼与建筑群：`references/3d-scene-buildings.md`
  - 厢式货车与车队：`references/3d-scene-vehicles.md`
- **地图截图、图片下载**：`references/print-screen.md`。
- **三维墙体、三维棱柱、二维/三维热力、三维蜂窝、区域遮罩**：`references/visualization-overlays.md`。
- **海量纯色圆点、OD 飞线脉冲、空间三维折线**：`references/overlay-advanced.md`（仅上述三类；批量图标仍读 `icon-overlay.md`，热力/棱柱/蜂窝/遮罩仍读 `visualization-overlays.md`，同一需求不要重复读取多份高级可视化文档）。
- **覆盖物统一管理**：`references/overlay-manager.md`。
- **点击、框选或全视口渲染要素查询 / 覆盖物拾取**：`references/query-rendered-features.md`（`queryRenderedFeatures` 与 `map.pick` + `updateItem`）。
- **自定义 WebGL / Three.js 图层**：`references/custom-layer.md`。
- **信息窗口**：`references/popup.md`。
- **轨迹动画**：`references/track.md`；如果轨迹来自真实道路，先读取 `references/routing.md`。
- **POI检索**：`references/place-search.md`；需要填写或匹配 POI `type/types` 时读取 `references/poi-categories.md`；地点范围不明确或附近检索需要中心点时读取 `references/geocoding.md`。
- **路线规划**：`references/routing.md`；起终点为 POI/地标读 `references/place-search.md`，街道/门牌地址读 `references/geocoding.md`。
- **地理编码**：`references/geocoding.md`；需要标注结果时读取 `references/marker.md`。
- **逆地理编码**：`references/re-geocoding.md`；需要用户当前位置时结合浏览器 `navigator.geolocation`。

## 实现流程

1. 先把用户需求归入一个或多个功能列表条目。
2. 明确输入：地点名、地址、坐标、POI 类型、半径、路线起终点、样式模式、标注语言/显隐、数据规模与权重、高度/聚合规则、控件位置、交互开关、事件类型。
3. 只使用已确认能力：
   - 地图加载：`Maptec.Map`
   - 地图交互：`MapOptions` 交互字段、`map.interactive`、`minZoom/maxZoom`、`minPitch/maxPitch`、`maxBounds`、`jumpTo/easeTo/flyTo/fitBounds`
   - 地图控件：`NavigationControl`、`ScaleControl`、`FullscreenControl`、`CompassControl`、`HawkeyeControl`
   - 样式切换：初始化 `style`；运行时使用 `map.setStyle(styleID)`；测试分支已确认 TMC 样式 `traffic_dark`、`traffic_light`
   - 底图标注：`map.language`、`showLabels`、`map.setLabelsVisible(visible)`
   - 事件监听：`map.on`、`map.once`、`map.off`、Marker/矢量覆盖物/信息窗口 `on/off`
   - Marker：`Maptec.Marker`
   - 矢量覆盖物：`Maptec.CircleOverlay`、`Maptec.PolylineOverlay`、`Maptec.PolygonOverlay`、`Maptec.GeoJSONOverlay`
   - Circle 特效：`Maptec.CircleOverlayType.Wave`、`Maptec.CircleOverlayType.RadarScan`、阴影、发光和聚合参数
   - 批量图标：`Maptec.IconOverlay`
   - 文字与模型：`Maptec.TextOverlay`、`Maptec.ModelOverlay`、`Maptec.ModelInstanceOverlay`
   - 程序化三维场景（读 `references/3d-scene.md`，落图 API 同 `references/model-overlay.md`）：优先使用宿主已提供的 THREE 和 GLTFExporter，独立 npm 工程安装匹配的 `three`；离屏 `Group`/`Mesh` + `GLTFExporter` 导出 GLB 为 `ArrayBuffer`/`Uint8Array`，经 `ModelOverlay`/`ModelInstanceOverlay` 的 `data` 落图；禁止为建模单独创建 `WebGLRenderer` 或第二 `<canvas>`
   - 地图截图：`map.printScreen(options?)`
   - 高级可视化：`Maptec.WallOverlay`、`Maptec.PrismOverlay`、`Maptec.HeatmapOverlay`、`Maptec.Heatmap3DOverlay`、`Maptec.HexagonOverlay`、`Maptec.MaskOverlay`、`Maptec.PointOverlay`、`Maptec.PulseLinkOverlay`、`Maptec.Polyline3DOverlay`
   - 覆盖物管理：`map.overlayManager`、`map.addOverlay/removeOverlay`、按 ID 查询与 `removeAll`
   - 渲染要素查询与覆盖物拾取：`map.queryRenderedFeatures(pointOrBox?, options?)`；`map.pick(windowPosition, width?, height?)` 与对应实例的更新方法
   - 自定义图层：`map.addCustomLayer/removeCustomLayer`、`Maptec.MercatorCoordinate`
   - 信息窗口：`Maptec.Popup`
   - 轨迹动画：`PointKeyFrameTrack`、`PolylineKeyFrameTrack`、`CameraKeyFrameTrack`、`CameraOrbitKeyFrameTrack`
   - POI检索：`Maptec.PlaceSearch`
   - 路线规划：`Maptec.Driving`；货车路线才使用 `Maptec.TruckDriving`
   - 地理编码：`Maptec.Geocode.getLocation`
   - 逆地理编码：`Maptec.Geocode.getAddress`
4. 生成代码前说明命中的能力、使用的类/方法、异步流程和需要用户确认的不确定点。
5. 生成代码时包含错误处理、空结果处理、分页限制、事件解绑、覆盖物/控件清理和视图适配。

## 强约束

- 地理坐标统一使用 `[lng, lat]`，不要使用 `[lat, lng]`。
- 不要发明 Maptec 不存在或未在当前文档确认的类、方法、参数或事件名。
- **必须严格按照 reference 文档中定义的响应字段名访问 API 数据**，不得套用其他地图 SDK（如 Google Maps、Mapbox）的字段名惯例。各服务响应字段名不同，严禁混用：

| 服务 | 结果列表字段 | 坐标字段 | ❌ 常见错误 |
|---|---|---|---|
| POI 检索 `PlaceSearch` | `result.places` | `place.location`（直接含 `latitude`/`longitude`） | ~~`result.results`~~、~~`place.geometry?.location`~~ |

- 真实 POI 必须使用 `Maptec.PlaceSearch`，不要伪造咖啡馆、餐厅、酒店等真实数据。
- POI `type/types` 必须来自 `references/poi-categories.md` 的 Maptec 类目值；不要使用未确认的通用词如 `school`、`restaurant`、`hotel`、`parking`，除非该值在类目补充中明确存在。不确定时只用关键词检索，不要强塞类型过滤。
- **街道地址、门牌或邮编式址点**转坐标使用 `Maptec.Geocode.getLocation`；**地标、商场、景点、品牌等具名 POI** 使用 `Maptec.PlaceSearch.search`（见 `references/place-search.md`）。路线起终点按 `references/routing.md` 解析，不要用 Geocode 代替 POI 检索。
- 坐标反查地址必须用 `Maptec.Geocode.getAddress`。
- 真实驾车路线必须使用 `Maptec.Driving` 或 `Maptec.TruckDriving`，不要用手写折线冒充路线规划。
- 路线规划结果必须使用 `Maptec.Marker` 增加起终点方向图标，起点标识“起”，终点标识“终”，并在清理阶段移除这两个 Marker。
- Marker、Popup 和所有公开 Overlay 通过 `map.addOverlay(overlay)` 添加，通过 `map.removeOverlay(overlay)` 或对应销毁方法清理；需要统一显隐、按 ID 查询或清空时使用 `map.overlayManager`。
- Circle 波纹、雷达和聚合只在 `unit: "pixels"` 时生效；表示实际地理范围时必须使用 `unit: "meters"`。
- `queryRenderedFeatures({overlays})` 在 v1.8.0 支持 `GeoJSONOverlay`、`CircleOverlay`、`PolylineOverlay`、`PolygonOverlay`、`IconOverlay`、`PrismOverlay`、`HeatmapOverlay`、`HexagonOverlay`、`MaskOverlay`。不要传入 Heatmap3D、文字、墙体或模型覆盖物。
- `map.pick` 使用画布像素坐标；返回的 `object`/`id` 用于实例属性更新、`updateItem` 或聚合展开（`getClusterExpansionZoom` 等），不要与 `queryRenderedFeatures` 的 GeoJSON 要素结果混用。
- 底图 `map.language` 与 PlaceSearch/Geocode/Driving 的服务返回语言是不同作用域，不能混为一个设置。
- 自定义图层必须提供唯一 ID、`type: "custom"`、`render` 和资源清理；经纬度转模型世界坐标使用 `Maptec.MercatorCoordinate`。
- TMC 样式 `traffic_dark`、`traffic_light` 以当前 `@maptec/maptec-js` npm 发行版与项目已配置的样式环境为准；接入前仍需确认 API Key 权限、交通数据授权及目标环境是否提供这两个样式 ID。
- 控件通过 `map.addControl(control, position?)` 添加，通过 `map.removeControl(control)` 清理。
- 事件订阅必须保存订阅对象或 listener 引用，并在清理阶段取消。
- 地图加载后再添加依赖地图资源的控件、Marker、矢量覆盖物、信息窗口、检索结果、路线结果和动画对象。
- 地图初始化 `center` 必须设置为用户提及的地理区域的合理默认坐标（如"新加坡"→ `[103.8198, 1.3521]`），不得使用 `[0, 0]` 或空值。路线规划、POI 检索等场景，先用区域默认中心初始化地图，数据加载完成后再通过 `fitBounds` 适配实际数据视口。
- 绘制 Marker、Popup、基础/高级 Overlay、POI 检索结果或路线结果后，必须根据所有可见地理元素计算 bounds，并调用 `map.fitBounds(bounds, { padding, maxZoom? })` 进行视图适配；单点或小范围场景可使用 `map.easeTo/jumpTo` 设置中心和合适 zoom。
- “所有/尽可能多”的 POI 检索必须说明分页和前端上限，不要补造缺失结果。
- 样式切换使用 `map.setStyle(styleID)`；定位按钮使用浏览器 `navigator.geolocation` 加自定义业务按钮，不要编造内置定位控件类。
- 未在 `@maptec/maptec-js` 公开 API（包导出与 `Maptec.d.ts`）或本 Skill reference 中确认的能力，统一标记为需确认。

## 语言自适应

- **必须**根据用户输入的语言自动选择响应语言。如果用户使用英文提问，所有输出（意图识别、代码注释、UI 文本、错误信息、日志输出等）必须使用英文；如果用户使用中文提问，则使用中文。
- 代码中的用户可见文本（如 Popup 内容、Marker 标签、按钮文字）必须与用户输入语言一致。
- 不要在英文场景下使用中文注释或中文 UI 文本，反之亦然。

## 输出要求

面对代码实现任务，输出：

- 命中的功能名称。
- 使用的 Maptec 类、方法和关键参数。
- 必要的地理编码、POI 检索、路线规划或轨迹动画流程。
- 可直接落地的代码或补丁。
- 未确认能力或 SDK 限制。

面对方案设计任务，输出：

- 能力归类。
- 数据与服务调用计划。
- Marker、基础/高级可视化覆盖物、信息窗口、控件、事件、样式、资源与清理计划。
- 生命周期和清理策略。
