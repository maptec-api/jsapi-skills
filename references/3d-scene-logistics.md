# 物流园与坡顶仓库

沿 60 米长轴挤出五边形截面，屋面倾角来自屋脊高差和半跨。天窗略高于坡面，避免共面闪烁。装卸面朝局部 +Z，雨棚伸出墙面约 3 米，车辆回转空间从雨棚外缘起算。

按 `references/3d-scene.md` 选择宿主或 npm 依赖。下面的函数只创建离屏几何，可直接放入已有场景。调用 `await exportGroupToGlb(warehouse(THREE))` 获得 GLB，再用主指南的 placeModel 落图。

```js
function parts(THREE) {
  const group = new THREE.Group();
  const materials = new Map();
  function mesh(geometry, color, x, y, z) {
    if (!materials.has(color)) {
      materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.72 }));
    }
    const item = new THREE.Mesh(geometry, materials.get(color));
    item.position.set(x, y, z);
    group.add(item);
    return item;
  }
  function box(w, h, d, color, x, y, z) {
    return mesh(new THREE.BoxGeometry(w, h, d), color, x, y, z);
  }
  return { group, mesh, box };
}

function warehouse(THREE, roof = "#3678AB") {
  const { group, mesh, box } = parts(THREE);
  const end = new THREE.Shape();
  end.moveTo(-15, 0);
  end.lineTo(15, 0);
  end.lineTo(15, 9);
  end.lineTo(0, 12);
  end.lineTo(-15, 9);
  end.closePath();
  mesh(new THREE.ExtrudeGeometry(end, { depth: 60, bevelEnabled: false }),
    "#dce3e7", -30, 0, 0).rotation.y = Math.PI / 2;
  const slope = Math.atan2(3, 15);
  for (const side of [-1, 1]) {
    const half = box(62, 0.32, 16 / Math.cos(slope), roof, 0, 10.55, side * 8);
    half.rotation.x = side * slope;
    for (const x of [-21, -7, 7, 21]) {
      box(2.2, 0.12, 10, "#a2d8e9", x, 10.8, side * 8).rotation.x = side * slope;
    }
    for (let x = -29; x <= 29; x += 5.8) {
      box(0.24, 8.9, 0.28, "#9eafb9", x, 4.45, side * 15);
    }
  }
  box(62, 0.4, 0.8, "#254963", 0, 12.12, 0);
  for (const x of [-17.4, 0, 17.4]) {
    box(6, 5.8, 0.5, "#243643", x, 2.9, 15.1);
    box(5, 5, 0.22, "#738593", x, 2.85, 15.35);
    box(8, 0.25, 3.4, roof, x, 6.1, 16.6);
    for (const dx of [-3.4, 3.4]) {
      box(0.35, 1.3, 0.35, "#ffac32", x + dx, 0.65, 16);
    }
  }
  return group;
}
```

## 从单体组成物流园

以园区中心为原点，东、北偏移单位为米。三座仓库中心相距 75 米，屋面宽 62 米，栋间净距约 13 米。办公楼与车队可分别从 `3d-scene-buildings`、`3d-scene-vehicles` 获取；合并时只保留一份 parts。下面的函数复用主指南的 offsetEastNorth、placeModel 和 exportGroupToGlb，返回清理函数。

```js
async function addWarehouses(map, anchor) {
  const bytes = await exportGroupToGlb(warehouse(THREE));
  const remove = [];
  const cleanup = () => remove.splice(0).forEach(dispose => dispose());
  try {
    for (const [i, east] of [-75, 0, 75].entries()) {
      remove.push(await placeModel(map, {
        id: "warehouse-" + (i + 1), bytes: bytes.slice(0),
        position: offsetEastNorth(anchor, east, -20, 0)
      }));
    }
    return cleanup;
  } catch (error) {
    cleanup();
    throw error;
  }
}
```

## Agent 规则

- 复用当前宿主提供的地图和依赖。合并示例时共享 parts 函数，按业务对象保留独立 ID。
- 导出前核对米制尺寸与底面，加载与销毁按 `references/3d-scene.md` 执行。
