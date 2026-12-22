# 厢式货车与车队

车头朝 +X，车轴沿 Z。先用轮胎半径确定轴心高度，再定位底盘与货箱。车头和尾灯的配色可用于检查朝向。远景可减少轮胎分段、去掉轮毂，保留驾驶室和车厢高差。

按 `references/3d-scene.md` 选择宿主或 npm 依赖。下面的函数只创建离屏几何，可直接放入已有场景。调用 `await exportGroupToGlb(truck(THREE))` 获得 GLB，再用主指南的 placeModel 落图。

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

function truck(THREE, paint = "#d64b35") {
  const { group, mesh, box } = parts(THREE);
  const dark = "#25303b", silver = "#bcc9ce";
  box(11.3, 0.42, 1.55, dark, 0, 0.92, 0);
  box(8.4, 2.65, 2.5, "#ebeee9", -1.65, 2.54, 0);
  box(2.85, 2.18, 2.4, paint, 4.18, 2.15, 0);
  box(2.95, 0.2, 2.5, paint, 4.18, 3.3, 0);
  box(0.18, 1.02, 2.16, "#244458", 5.59, 2.55, 0).rotation.z = 0.12;
  box(0.24, 0.35, 2.5, silver, 5.63, 1.04, 0);
  box(0.14, 0.55, 1.45, dark, 5.6, 1.55, 0);
  for (const side of [-1, 1]) {
    box(1.76, 0.94, 0.06, "#244458", 4.49, 2.54, side * 1.21);
    box(0.14, 0.23, 0.36, "#ffe4a1", 5.63, 1.46, side * 0.97);
    box(0.12, 0.22, 0.28, "#ef473b", -5.86, 1.38, side * 1.03);
    box(8.38, 0.23, 0.04, paint, -1.65, 1.73, side * 1.25);
    for (const x of [-4.4, -2.94, 4.36]) {
      mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.38, 20),
        dark, x, 0.56, side * 1.02).rotation.x = Math.PI / 2;
      mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.08, 16),
        silver, x, 0.56, side * 1.22).rotation.x = Math.PI / 2;
    }
  }
  return group;
}
```

## Agent 规则

- 复用当前宿主提供的地图和依赖。合并示例时共享 parts 函数，按业务对象保留独立 ID。
- 导出前核对米制尺寸与底面，加载与销毁按 `references/3d-scene.md` 执行。
