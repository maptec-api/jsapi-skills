# jsapi-skills

为 AI Agent 提供 MAPTEC JSAPI 服务能力的 Skill 集合，支持地图加载、交互、控件、事件、文字标注、三维模型、地图截图、基础与高级可视化覆盖物、地点检索、路线规划和自定义图层等功能。

## 简介

本版以 MAPTEC JSAPI v1.8.0 为基准。使用旧版 SDK 时请先确认项目依赖版本。新增 [原生模型](references/model-overlay.md)、[程序化三维场景](references/3d-scene.md)、[文字标注](references/text-overlay.md)、[地图截图](references/print-screen.md) 和 [三维墙体](references/visualization-overlays.md)，并更新了覆盖物管理与渲染要素查询范围。

通过 `npx @maptec/jsapi-skills install` 或 npm 包安装时，仅包含 `SKILL.md`、`README.md`、`LICENSE` 与 `references/`。**`examples/` 为 Git 仓库内的维护者本地验收工程，不属于 Skill 本体，不会随安装复制。**

`jsapi-skills` 把 Maptec JSAPI 能力整理成结构化文档，供 AI Agent 进行能力归类、API 选型、参数约束、生命周期清理和代码生成。核心入口是 `SKILL.md`，各项能力的详细规则在 `references/` 目录下。海量圆点、OD 飞线与空间三维折线见 [overlay-advanced.md](references/overlay-advanced.md)；其余高级覆盖物见各分专题（如 `icon-overlay.md`、`visualization-overlays.md`）。

## 合规使用说明（Compliance Guidelines）

1. 当前 Maptec JSAPI 正式开放的地图服务区域为新加坡，其他地区以 Maptec 开放平台公布的服务范围为准。
2. 开发者及 AI Agent 应在已开放的服务区域及授权范围内使用地图服务，并遵守地图应用发布地及目标市场适用的地图管理、地理信息安全等法律法规。
3. 不得擅自修改依法应当保留的地图要素、移除必要的版权标识或超出授权范围使用地图数据。
4. 涉及个人信息处理的，应遵守适用的个人信息保护法律法规，不得泄露私密凭证或绕过服务访问限制。
5. 本 Skill 的开源许可不构成对底层地图数据及 API 服务的额外授权。

## 功能列表

| 能力 | 说明 | 用户示例 |
|---|---|---|
| 地图加载 | 创建地图实例，初始化加载地图 | “生成一个新加坡的地图” |
| 地图交互 | 拖拽、缩放、旋转、倾斜、手势控制、交互开关配置 | “禁止用户旋转或拖拽地图” |
| 地图控件 | 缩放导航、比例尺、全屏、指南针、鹰眼控件配置 | “在地图右下角添加比例尺控件” |
| 样式切换 | 白天、黑夜和 TMC 交通底图样式切换 | “切换到交通态势暗色地图” |
| 底图标注 | 底图文字/图标语言切换和显隐 | “底图显示中文并隐藏 POI 名称” |
| 事件监听 | 地图点击、缩放变化、中心点变化、覆盖物点击等 | “点击地图获取当前位置的经纬度” |
| Marker | Marker 覆盖物 | “在点击位置增加 Marker 点” |
| 矢量覆盖物 | 点、线、圆、多边形、GeoJSON，以及 Circle 特效与聚合 | “绘制雷达扫描点并聚合密集圆点” |
| 批量图标 | IconOverlay 图标、文字、碰撞避让和聚合 | “批量展示站点图标和名称” |
| 高级可视化 | 三维棱柱、二维/三维热力、三维蜂窝、区域遮罩、海量圆点、OD 飞线、空间三维折线 | “展示三维订单热力图”“画 OD 飞线” |
| 覆盖物管理 | 统一显隐、查询、批量添加/移除与清空 | “隐藏全部业务覆盖物” |
| 渲染要素查询 | 点击、框选、全视口查询可见要素；`map.pick` 拾取覆盖物并按 ID 更新样式 | “框选 POI”“点击高亮所选圆点” |
| 文字标注 | TextOverlay 批量绘制纯文字，支持高度和描边 | “标注仓库名称” |
| 三维模型 | ModelOverlay 加载单个模型，ModelInstanceOverlay 批量复用模型 | “显示一组车辆” |
| 程序化三维场景 | Three.js 导出 GLB，内存交给 ModelOverlay / 实例批量落图 | “在坐标旁建物流园概念模型” |
| 三维墙体 | WallOverlay 沿路径拉伸墙面 | “绘制园区电子围栏” |
| 地图截图 | printScreen 导出视口或局部图片 | “下载高清 PNG” |
| 自定义图层 | 自定义 WebGL / Three.js 渲染 | “使用自定义着色器” |
| 信息窗口 | 信息窗口覆盖物 | “点击地图增加一个信息窗口” |
| 轨迹动画 | 关键帧轨迹、轨迹增长、沿线移动、车头朝向、视角跟随 | “让小车图标沿路线移动” |
| POI 检索 | 关键词、周边、类型、详情检索 | “搜索新加坡所有咖啡馆并标注” |
| 路线规划 | 驾车路线规划与展示 | “绘制 NUS 到乌节路的驾车路线” |
| 地理编码 | 街道/门牌地址转经纬度坐标 | “将 10 Bayfront Avenue 转换为坐标并标注” |
| 逆地理编码 | 经纬度坐标转地址信息 | “将用户当前位置坐标转换为详细地址” |

## Maptec JSAPI 接入

本 Skill 文档假设应用已加载 `@maptec/maptec-js`。Script（unpkg + `maptec.css`）与 npm（`npm i @maptec/maptec-js`）默认跟 registry 最新版，步骤见 [SKILL.md — 安装接入](SKILL.md#安装接入)。

## 安装 Skill

用于将 `jsapi-skills` 安装到本机 Agent Skills 目录，供 AI Agent 识别和使用。

### （1）通过 npm 包安装

```bash
npx @maptec/jsapi-skills install
```

安装完成后，默认目录为：`~/.agents/skills/jsapi-skills`（内容同上：文档与 references，不含 `examples/`）。

### （2）自定义安装目录

支持用环境变量 `MAPTEC_SKILL_INSTALL_DIR` 指定安装父目录：

```bash
MAPTEC_SKILL_INSTALL_DIR=/path/to/skills npx @maptec/jsapi-skills install
```

### （3）GitHub 开源地址

`jsapi-skills` 已开源到 GitHub 的 [maptec-api/jsapi-skills](https://github.com/maptec-api/jsapi-skills) 仓库，可以查看源码、了解目录结构，或在本地按需扩展能力文档：

[https://github.com/maptec-api/jsapi-skills](https://github.com/maptec-api/jsapi-skills)

## 如何被 Agent 使用

1. 根据用户需求归类到功能列表中的一个或多个能力。
2. 按 `SKILL.md` 的能力路由，只读取相关的 `references/*.md`。
3. 使用参考文档中的真实 Maptec 类、方法、参数和生命周期规则。
4. 生成代码前说明命中的能力和使用的 API。
5. 生成代码时必须包含错误处理、空结果处理、事件解绑和资源清理。
6. 对不确定的能力标记 `需确认 Maptec 是否支持`，不要写成确定 API。
