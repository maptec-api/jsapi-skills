# 现代办公楼与建筑群

4 米层高决定窗带节奏。深色玻璃退到浅色楼板内侧，入口雨棚和屋顶设备分别照顾街景与鸟瞰。组合楼群时可把 floors 设为 5、9、13，平面中心间距从 50 米起，给入口留出步行空间。相同层数共享一次导出。

按 `references/3d-scene.md` 选择宿主或 npm 依赖。下面的函数只创建离屏几何，可直接放入已有场景。调用 `await exportGroupToGlb(office(THREE))` 获得 GLB，再用主指南的 placeModel 落图。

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

function office(THREE, floors = 7) {
  const { group, box } = parts(THREE);
  const stone = "#e3ded1", glass = "#34596c";
  const height = floors * 4;
  box(34, height, 26, glass, 0, height / 2, 0);
  for (let i = 0; i <= floors; i++) {
    box(35, 0.74, 27, stone, 0, i * 4 + 0.37, 0);
  }
  for (const side of [-1, 1]) {
    for (let x = -16; x <= 16; x += 4) {
      box(0.32, height, 0.5, "#9eafb2", x, height / 2, side * 13);
    }
    box(1.2, height, 8, stone, side * 17, height / 2, -4);
  }
  box(9, 3.6, 1.4, "#193541", 0, 1.8, 13.6);
  box(12, 0.35, 5, "#bd7743", 0, 3.8, 15.5);
  box(16, 2.8, 11, "#8295a0", 0, height + 2, -3);
  for (const x of [-5, 0, 5]) box(3, 0.4, 4, "#455c66", x, height + 3.6, -3);
  return group;
}
```

## Agent 规则

- 复用当前宿主提供的地图和依赖。合并示例时共享 parts 函数，按业务对象保留独立 ID。
- 导出前核对米制尺寸与底面，加载与销毁按 `references/3d-scene.md` 执行。
