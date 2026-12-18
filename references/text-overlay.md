# 文字标注 TextOverlay

批量纯文字、带高度的名称用 TextOverlay。图标与文字组合或点聚合用 IconOverlay，交互式 HTML 用 Marker。切换底图地名语言见 `references/map-labels.md`。

```js
function addLabels(map) {
  const labels = new Maptec.TextOverlay({
    data: [{id: "dock", position: [103.85, 1.28, 12], text: "码头"}],
    fontFamily: "sans-serif", fontSize: 18,
    fillColor: "#ffffff", strokeColor: "#163353", strokeWidth: 2,
    anchor: "bottom", offset: [0, -8]
  });
  map.addOverlay(labels);
  const onClick = e => {
    const hit = map.pick(e.point, 7, 7);
    if (hit?.object !== labels || hit.id === undefined) return;
    const item = labels.getItem(hit.id);
    if (item) labels.updateItem({id: hit.id, text: "码头（已选）"});
  };
  map.on("click", onClick);
  return () => {
    map.off("click", onClick);
    map.removeOverlay(labels);
  };
}
```

## Agent 规则

- 每项必填 id、position、text。ID 为唯一字符串或有限数字，允许 0。高度单位米，省略为 0，不能假设自动贴地。空字符串不绘制。
- 使用本地字体，确保字体覆盖目标语言。单项样式覆盖集合默认值。
- `getItem(id)` 返回快照，修改快照不会刷新。局部修改用 `updateItem({id, ...fields})`，按 ID 完整替换用 `updateData(items)`。
- `setData(items)` 全量替换，`add(items)` 新增，`remove(ids)` 删除。新增前排除重复 ID，更新或删除前确认 ID 存在。
