# 程序化三维场景（Three.js → GLB → ModelOverlay）

当用户要用自然语言**生成可编辑的园区、建筑、车辆等概念模型**，而不是加载现成 glTF/GLB URL 时，使用本参考。流程是：在 JavaScript 中用 **Three.js 只构建几何与材质**（不创建独立 WebGLRenderer/画布），**GLTFExporter** 导出二进制 GLB，再通过 **`Maptec.ModelOverlay` / `Maptec.ModelInstanceOverlay`** 的 `data` 字段（`ArrayBuffer` / `Uint8Array`）落到地图上。

已有静态模型文件、简单拉伸或围栏类需求仍优先读 `references/model-overlay.md`。需要自定义着色器或与地图共享 WebGL 上下文渲染时读 `references/custom-layer.md`。

## 按任务选读示例

- 物流园与坡顶仓库：`references/3d-scene-logistics.md`
- 现代办公楼与建筑群：`references/3d-scene-buildings.md`
- 厢式货车与车队：`references/3d-scene-vehicles.md`

文件型 Skill 直接读上面的路径。AI Buddy 可调用 `maptec_sdk_reference`，将 scenario 设为文件名去掉扩展名，例如 `3d-scene-vehicles`。按需借用结构，尺寸、风格、数量和地理位置以当前需求为准。

## 从观察距离决定细节

1. 从最终机位想象轮廓。鸟瞰园区时，屋脊、采光带和体块高差比门把手更容易辨认。近景再补轮毂、立柱和窗框。用户指定方块风格时保留简洁体块。
2. 先定基准尺寸，再由尺寸推导重复结构。比如按层高排窗，按轮径放车轴，按码头泊位宽度排吊机。把可编辑的尺寸、朝向、颜色放在建模函数入口，保留稳定业务 ID。
3. 在同一米制平面草排布局，算入挑檐和旋转后的占地。宽 w、深 d、转角 t（弧度）在东西方向的包围宽为 `abs(w*cos(t)) + abs(d*sin(t))`，南北方向交换 w 和 d。检查相邻物体间距及通道，再转经纬度。
4. 用少量主色统一材质，让功能部件形成对比。薄片和墙面留微小间距避免闪烁。批量重复优先复用 GLB，近景独有的细节无需复制给每个远处实例。

| 现象 | 先检查 |
| --- | --- |
| 悬浮或下沉 | 导出前用 new THREE.Box3().setFromObject(group) 看 min.y，区分局部底面与地图高程 |
| 能拾取但轮廓挤在一起 | 检查米制偏移、旋转后的占地与相机范围 |
| 只有底图 | 分别检查依赖、GLB 字节数、overlay.ready 和视口，每一步保留原始异常 |

## 先按实物尺寸取景

用户说「拉近」「看清细节」时，根据主体尺寸和容器宽度主动选近景，无需追问具体 zoom。尊重用户明确指定的镜头。地图 load 且覆盖物 ready 后确定最终视角，避免后续自动适配覆盖近景。

- **单体**：以主体中心为焦点。以赤道附近、宽约 560 CSS 像素的地图为例，12 米货车可从 zoom 21 左右、pitch 45° 起试，斜看车头和侧面。狭长物体尽量让长边沿画面横向展开。若高度较大，给顶部留空间。
- **园区**：用各栋实际占地的外缘求并集，包含屋檐、朝向与车辆，避免把无关搜索点算进来。约 210 米宽的物流园可从 zoom 17.3 左右起试。多点 fitBounds 用少量屏幕像素留白，避免同时扩经纬度范围、加大 padding、再设过低的 maxZoom。窄屏酌减留白。
- **高耸物体**：风机要计入塔高和叶片半径，按最高点留出画面上方空间，优先错开投影轮廓。标注按用户需求添加，避免大字号名称盖住主体。

可用下式估算初始 zoom（512 像素世界基准，局部平面近似）。spanM 取沿画面横向的总宽度，widthPx 取地图容器宽度。实际再按地图允许范围、纵向空间和俯仰调整。

```js
function framingZoom(spanM, widthPx, lat) {
  const metresAtZero = 40075016.686 * Math.cos(lat * Math.PI / 180) / 512;
  return Math.log2(metresAtZero * (widthPx * 0.65) / spanM);
}
```

## 区分几何和可摆放对象

Geometry 描述顶点。先用材质把它包装成 Mesh，再设置位置、旋转或加入 Group。Group 用于整体移动多个子对象。辅助函数的入参保持一致，尤其不要把 CylinderGeometry 直接传给访问 mesh.position 的函数。

```js
function makeTower(THREE, height = 80) {
  const group = new THREE.Group();
  const geometry = new THREE.CylinderGeometry(1.6, 3, height, 20);
  const material = new THREE.MeshStandardMaterial({ color: 0xf1f4f6 });
  const tower = new THREE.Mesh(geometry, material);
  tower.position.set(0, height / 2, 0);
  group.add(tower);
  return group;
}
```

## 分工与边界

| 层级 | 职责 |
| --- | --- |
| Three.js | `Group` / `Mesh`、局部变换、标准材质；导出后 `dispose` 独占几何与材质 |
| Maptec JSAPI | 地理锚点、地图相机、绘制、拾取、`map.pick`、原生动画 |
| 业务代码 | 布局参数、建模函数、实例 ID、事件与清理 |

不要用第二个 `<canvas>`、不要为建模单独建 `WebGLRenderer`。地图已是 WebGL 宿主。

## 坐标与尺寸

- **建模单位**：米。局部 **Y 向上**，模型**底部中心**为原点（建筑底面中心落在 `y = 0`）。
- **地理定位**：`position: [经度, 纬度, 高程米]`；`heading` / `pitch` / `roll` 为度。
- **东/北偏移**：园区内需移动实例时，用锚点加**平面距离换算**（见下方 `offsetEastNorth`），不要把米直接加到经纬度小数位上。
- **正面与朝向**：非对称几何（门、卸货口）应在模型局部 +X 或 +Z 做出可识别特征；在固定测试坐标上实测 `heading` 为 0°、90° 后，把结论写入布局常量，避免每实例重复试错旋转。

## 最小导出与落图

地图 load 后再 addOverlay。根据运行环境选择一种依赖方式。

- **AI Buddy 等已注入依赖的沙箱**：在宿主异步入口使用 `window.THREE` 与 `window.GLTFExporter`，先确认二者可用。场景正文不写 import、不重复安装依赖，不创建第二张地图。
- **独立 npm 工程**：安装匹配版本的 three，在模块顶层导入。

```js
import * as THREE from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
```

两种环境共用以下函数。

```js
async function exportGroupToGlb(group) {
  group.updateMatrixWorld(true);
  try {
    const bytes = await new GLTFExporter().parseAsync(group, { binary: true });
    if (!(bytes instanceof ArrayBuffer)) throw new Error("GLB_EXPORT_FAILED");
    return bytes;
  } finally {
    group.traverse((node) => {
      if (node.isMesh) {
        node.geometry?.dispose();
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        mats.forEach((m) => m?.dispose?.());
      }
    });
  }
}

async function placeModel(map, { id, bytes, position, heading = 0, scale = 1 }) {
  const overlay = new Maptec.ModelOverlay({ id, data: bytes, position, scale });
  const onError = (e) => console.error("模型加载失败", id, e.error);
  return mountModel(map, overlay, onError, heading);
}

async function mountModel(map, overlay, onError, heading) {
  let added = false;
  const dispose = () => {
    overlay.off("error", onError);
    if (added) map.removeOverlay(overlay);
    added = false;
  };
  overlay.on("error", onError);
  try {
    map.addOverlay(overlay);
    added = true;
    if (heading !== undefined) overlay.heading = heading;
    let timer;
    try {
      await Promise.race([
        overlay.ready,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("模型加载超时")), 30_000);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
    return dispose;
  } catch (error) {
    dispose();
    throw error;
  }
}
```

## 平面米偏移（布局）

```js
/** 自锚点向东、向北偏移米数，返回 [lng, lat, alt] */
function offsetEastNorth(anchor, eastMeters, northMeters, altitude = 0) {
  const [lng, lat] = anchor;
  const latRad = (lat * Math.PI) / 180;
  const metersPerDegLat = 111_320;
  const metersPerDegLng = 111_320 * Math.cos(latRad);
  return [lng + eastMeters / metersPerDegLng, lat + northMeters / metersPerDegLat, altitude];
}
```

复杂园区可在锚点处用 `Maptec.MercatorCoordinate.fromLngLat` 与 `meterInMercatorCoordinateUnits()` 做更高精度换算；小范围园区上表近似通常足够。

## 复用与实例

- **相同几何 + 相同材质**：每种类型只 `exportGroupToGlb` 一次；多栋同款仓库用 **`ModelInstanceOverlay`**，或多次 **`ModelOverlay`** 共用同一 `ArrayBuffer`（注意：改顶色等变体需重新导出另一份字节）。
- **`instanceIds`**：稳定唯一字符串（如 `warehouse-1`），便于 `map.pick` 后 `fleet.get(id)`。
- **拾取**：`map.pick(event.point)`；批量实例命中的是 **ModelInstance**。列表查询勿用 `queryRenderedFeatures` 查模型层。

单次导出、多位置同款（如一排货车）；`rotations` 与 `positions` 等长，更多字段见 `references/model-overlay.md`：

```js
const truckBytes = await buildTruck(); // 自定义：Three Group → exportGroupToGlb
const positions = specs.map((s) =>
  offsetEastNorth(anchor, s.east, s.north, 0)
);
const fleet = new Maptec.ModelInstanceOverlay({
  id: "truck-fleet",
  data: truckBytes,
  instanceIds: specs.map((s) => s.id),
  positions,
  rotations: specs.map((s) => [s.heading, 0, 0]),
});
const disposeFleet = await mountModel(map, fleet, (e) =>
  console.error("实例加载失败", e.error)
);
```

## 多轮编辑策略

1. **改局部外观**（如「第二座仓库红顶」）：新建 `buildWarehouse('#c0392b')` 导出字节，只替换对应 `ModelOverlay` 或更新该实例所属覆盖物；不要对整栋楼做 CSS `color` 染色代替屋顶几何。
2. **改布局**（如「办公楼向东 20 米」）：只改布局参数对象中的 `east`/`north`，重算 `position` 后更新 `overlay.position`，无需重新导出 GLB。
3. **可重建**：把 `buildWarehouse`、`layout.office` 留在源码中；刷新页面应得到同一布局（固定随机种子时树木等点缀一致）。

## 生命周期与取消

- 区分阶段：`exporting` → `overlay.ready` → `texturesready`（若监听）→ 视口内可见。
- 连续编辑默认串行执行，成功后再提交布局参数。若允许并发且仅保留最新请求，异步导出使用 **generation 令牌**：`const gen = ++layoutGeneration;` 导出完成后若 `gen !== layoutGeneration` 则丢弃字节，不 `addOverlay`。等待 `ready` 后再次检查，过期时清理本轮模型。
- 按几何和材质参数缓存成功导出的 GLB。替换时给新模型分配独立 SDK ID，保留业务 ID。先设 `visible = false`，等本轮全部模型就绪后显示，再清理旧模型。任一步失败都要清理本轮已添加的模型。
- 地图拾取监听只绑定一次，销毁地图前解绑。场景重建只清理模型及其监听。
- 导出失败或 GLB 损坏：保留上一版可用预览，并 `console.error` 上报阶段。

## 资产与细节

- 第一期优先**无纹理**几何 + `MeshStandardMaterial` 少量纯色；GLB **自包含**，不引用外部图片。
- 不要把二进制 GLB 粘贴进对话；只传代码与参数。
- 简单拉伸、围墙、官方 demo GLB 不必上 Three.js；只有需要**自定义截面/组合结构**时才程序化建模。

## 维护者本地验收（非 Skill 安装内容）

仅在 **Git 仓库** 中提供 `examples/3d-scene-logistics/`，供维护者在改本文档时对照运行（物流园：三座仓库、办公楼、货车、拾取与布局参数）。`npx @maptec/jsapi-skills install` 与 npm 包**不包含**该目录。

```bash
# 仅 clone 本仓库后的开发验收，非 Agent / 终端用户使用 Skill 的步骤
cd examples/3d-scene-logistics
npm ci
npm test
npm run dev
```

与 `SKILL.md` 鉴权节同名；演示工程也接受 AiBuddy 常用的 `VITE_MAPTEC_API_KEY`（或 `.env` 中任一名称）。密钥仅从环境变量或本地演示的页面提示注入，勿写入 Skill 文档。

## Agent 规则

- 程序化园区 / 生成模型 / 构建三维场景：读本文件 + `references/model-overlay.md`。
- 全部模型 ready 后按上文取景。多点用实际占地范围调用 `map.fitBounds(bounds, { padding, maxZoom? })`，单体或小范围可用 `map.jumpTo` 或 `map.easeTo`。
- 要在模型旁标仓库名等文字时，另读 `references/text-overlay.md`，勿在 Three 里挤文字几何代替专用标注。
- **不要**要求用户打开、克隆或运行 `examples/3d-scene-logistics`；向用户交付实现时只给可并入其业务的代码（与上文最小导出片段一致），该路径仅维护者在仓库开发时使用。
- 禁止发明 `Maptec` 未公开的建模 API；落图只用已确认的 `ModelOverlay` / `ModelInstanceOverlay`。
- Three.js 仅用于离屏建几何；禁止第二画布与独立渲染循环（持续动画例外见 `custom-layer.md` 的 `triggerRepaint` 说明，静态园区默认不需要）。
- 布局偏移必须经地理换算；实例 ID 稳定；清理须解绑事件并 `removeOverlay`。
- 用户要「沿道路行驶」时，第二期再查 `references/track.md` 与 `ModelPathTrack`；静态园区默认不开持续重绘。
