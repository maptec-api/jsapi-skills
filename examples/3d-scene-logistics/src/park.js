import { offsetEastNorth } from "./geo.js";

export const PARK_ANCHOR = [103.7452, 1.3284];

/** 可编辑布局：刷新页面或重建时应得到一致结果 */
function createLayout() {
  return {
    warehouses: [
      { id: "warehouse-1", east: -75, north: -20, roof: "#3678AB", heading: 0 },
      { id: "warehouse-2", east: 0, north: -20, roof: "#3678AB", heading: 0 },
      { id: "warehouse-3", east: 75, north: -20, roof: "#3678AB", heading: 0 },
    ],
    office: { id: "office", east: -10, north: 45, heading: 0 },
    trucks: { eastStart: -40, north: -55, count: 4, spacingEast: 22, heading: 90 },
  };
}

export function createPark(map, Maptec, builders, setStatus, timeoutMs = 30_000) {
  const layout = createLayout();
  const assets = new Map();
  const active = new Map();
  const pending = new Map();
  let sequence = 0;
  let disposed = false;
  let cancelLoad;
  let tail = Promise.resolve();

  // 串行提交布局编辑，失败的操作不阻塞下一次重试。
  function enqueue(action) {
    const result = tail.then(() => {
      if (disposed) throw new Error("地图已销毁");
      return action();
    });
    tail = result.catch(() => {});
    return result;
  }

  async function asset(key, build) {
    if (!assets.has(key)) {
      const data = await build();
      if (disposed) throw new Error("地图已销毁");
      assets.set(key, data);
    }
    // SDK 可能将缓冲区转交给 worker，缓存保留独立副本。
    return assets.get(key).slice(0);
  }

  function position(spec) {
    return offsetEastNorth(PARK_ANCHOR, spec.east, spec.north);
  }

  function remove(entry) {
    entry.overlay.off("error", entry.onError);
    map.removeOverlay(entry.overlay);
  }

  async function stage(id, overlay, heading) {
    if (disposed) throw new Error("地图已销毁");
    const onError = (event) => console.error("模型加载失败", id, event.error);
    overlay.visible = false;
    overlay.on("error", onError);
    try {
      map.addOverlay(overlay);
    } catch (error) {
      overlay.off("error", onError);
      throw error;
    }
    pending.set(id, { overlay, onError });
    if (heading !== undefined) overlay.heading = heading;
    let timer;
    const deadline = new Promise((_, reject) => {
      cancelLoad = () => reject(new Error("地图已销毁"));
      timer = setTimeout(() => reject(new Error(id + " 加载超时，请重试")), timeoutMs);
    });
    try {
      await Promise.race([overlay.ready, deadline]);
    } finally {
      clearTimeout(timer);
      cancelLoad = undefined;
    }
    if (disposed) throw new Error("地图已销毁");
  }

  // 新旧模型短暂共存，SDK ID 唯一，业务 ID 保持稳定。
  async function replace(specs, includeFleet) {
    const version = ++sequence;
    const points = [];
    try {
      for (const spec of specs) {
        const data = spec.id === layout.office.id
          ? await asset("office", builders.buildOffice)
          : await asset("roof:" + spec.roof, () => builders.buildWarehouse(spec.roof));
        const point = position(spec);
        points.push(point);
        await stage(spec.id, new Maptec.ModelOverlay({
          id: spec.id + "-" + version, data, position: point, scale: 1,
        }), spec.heading);
      }
      if (includeFleet) {
        const trucks = layout.trucks;
        const positions = Array.from({ length: trucks.count }, (_, i) =>
          position({ east: trucks.eastStart + i * trucks.spacingEast, north: trucks.north })
        );
        points.push(...positions);
        const data = await asset("truck", builders.buildTruck);
        await stage("truck-fleet", new Maptec.ModelInstanceOverlay({
          id: "truck-fleet-" + version, data, positions,
          instanceIds: positions.map((_, i) => "truck-" + (i + 1)),
          rotations: positions.map(() => [trucks.heading, 0, 0]),
        }));
        const lng = points.map(p => p[0]);
        const lat = points.map(p => p[1]);
        map.fitBounds([
          [Math.min(...lng) - 0.001, Math.min(...lat) - 0.001],
          [Math.max(...lng) + 0.001, Math.max(...lat) + 0.001],
        ], { padding: 80, maxZoom: 18 });
      }
      for (const entry of pending.values()) entry.overlay.visible = true;
    } catch (error) {
      pending.forEach(remove);
      pending.clear();
      throw error;
    }
    for (const [id, entry] of pending) {
      if (active.has(id)) remove(active.get(id));
      active.set(id, entry);
    }
    pending.clear();
  }

  function pick(event) {
    const target = map.pick(event.point)?.object;
    const match = [...active].find(([, entry]) => entry.overlay === target);
    const id = match?.[0] ?? target?.instanceId ?? target?.id;
    setStatus(id ? "拾取：" + id : "未命中模型。");
  }
  map.on("click", pick);

  return {
    rebuild: () => enqueue(async () => {
      await replace([...layout.warehouses, layout.office], true);
      return "园区已就绪，点击模型拾取。";
    }),
    redRoof: () => enqueue(async () => {
      const warehouse = layout.warehouses.find(w => w.id === "warehouse-2");
      if (!active.has(warehouse.id)) throw new Error("请先重建园区");
      const roof = "#C0392B";
      if (warehouse.roof !== roof) {
        await replace([{ ...warehouse, roof }], false);
        warehouse.roof = roof;
      }
      return "第二座仓库已改为红顶。";
    }),
    moveOffice: () => enqueue(() => {
      const entry = active.get(layout.office.id);
      if (!entry) throw new Error("请先重建园区");
      const east = layout.office.east + 20;
      entry.overlay.position = position({ ...layout.office, east });
      layout.office.east = east;
      return "办公楼已向东移动 20 米。";
    }),
    dispose() {
      disposed = true;
      cancelLoad?.();
      map.off("click", pick);
      for (const entries of [pending, active]) {
        entries.forEach(remove);
        entries.clear();
      }
      assets.clear();
    },
  };
}
