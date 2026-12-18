# 原生三维模型

单个 glTF/GLB 用 `Maptec.ModelOverlay`。同一资产的多辆车或多棵树用 `Maptec.ModelInstanceOverlay`。需要自定义着色器或接入已有 Three.js 场景时再读 `references/custom-layer.md`。

## 单模型

以下片段假设地图已初始化，调用方提供可跨域读取的模型 URL 或 GLB 字节（ArrayBuffer / Uint8Array）。位置为经度、纬度、可选高程（米）。heading、pitch、roll 用度，scale 可为统一比例或三轴比例。

```js
function addVehicle(map, data) {
  const car = new Maptec.ModelOverlay({
    id: "vehicle", data, position: [103.851, 1.29, 0], scale: 1
  });
  const onError = e => console.error("模型加载失败", e.error);
  car.on("error", onError);
  map.addOverlay(car);
  car.heading = 90;
  return () => {
    car.off("error", onError);
    map.removeOverlay(car);
  };
}
```

需要读取内置动画列表时，在添加前监听 `load`，加载后读取 `car.animations`，按动画索引配置 `animationIndices`。纹理就绪监听 `texturesready`。清理时用原函数解绑已注册的事件。

## 批量实例与点选

`positions` 必填。提供 `instanceIds`、`rotations`、`scales`、`colors`、`shows` 时各数组与位置一一对应。旋转元组顺序为 heading、pitch、roll。实例 ID 使用唯一字符串。

```js
function addFleet(map, data) {
  const fleet = new Maptec.ModelInstanceOverlay({
    id: "fleet", data, instanceIds: ["a", "b"],
    positions: [[103.851, 1.29], [103.852, 1.291]]
  });
  const onError = e => console.error("车队模型加载失败", e.error);
  fleet.on("error", onError);
  map.addOverlay(fleet);
  const a = fleet.get("a");
  const onClick = e => {
    const target = map.pick(e.point)?.object;
    if (a && target === a) a.heading += 15;
  };
  map.on("click", onClick);
  return () => {
    map.off("click", onClick);
    fleet.off("error", onError);
    map.removeOverlay(fleet);
  };
}
```

## Agent 规则

`fleet.add({id, position})` 返回 ModelInstance，`fleet.get(id)` 未命中返回 undefined，`fleet.remove(id)` 删除单个实例。拾取默认开启，可在构造时设 `allowPicking: false`。单模型命中对象是模型本身，批量模型命中对象是实例。直接修改实例属性，避免假设存在 updateItem。
