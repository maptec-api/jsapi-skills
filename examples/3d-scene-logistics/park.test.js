import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { createPark } from "./src/park.js";

function fixture(timeoutMs) {
  const map = new EventEmitter();
  const models = new Set();
  const exports = [];
  const builders = {
    buildWarehouse: color => exports.push(color) && new ArrayBuffer(8),
    buildOffice: () => new ArrayBuffer(8),
    buildTruck: () => new ArrayBuffer(8),
  };
  class Model extends EventEmitter {
    constructor(options) {
      super();
      Object.assign(this, options);
    }
  }
  map.addOverlay = model => {
    assert.equal(model.visible, false);
    assert.ok(![...models].some(m => m.id === model.id));
    models.add(model);
    model.ready = map.load?.(model) ?? Promise.resolve();
  };
  map.removeOverlay = model => {
    assert.equal(model.listenerCount("error"), 0);
    assert.ok(models.delete(model));
  };
  map.fitBounds = () => {};
  map.pick = point => ({ object: point });
  const messages = [];
  const park = createPark(map, { ModelOverlay: Model, ModelInstanceOverlay: Model },
    builders, message => messages.push(message), timeoutMs);
  const find = prefix => [...models].find(m => m.id.startsWith(prefix));
  return { map, models, park, exports, find, builders, messages };
}

test("连续重建保留一次拾取监听，按业务 ID 拾取并复用 GLB", async () => {
  const { park, map, models, find, exports, messages } = fixture();
  await Promise.all([park.rebuild(), park.redRoof(), park.rebuild(), park.rebuild()]);
  assert.equal(models.size, 5);
  assert.ok([...models].every(m => m.visible));
  assert.deepEqual(exports, ["#3678AB", "#C0392B"]);
  assert.equal(map.listenerCount("click"), 1);
  map.emit("click", { point: find("warehouse-2") });
  map.emit("click", { point: { id: "truck-1" } });
  assert.deepEqual(messages, ["拾取：warehouse-2", "拾取：truck-1"]);
  park.dispose();
  assert.equal(map.listenerCount("click"), 0);
});

test("连续东移只修改位置，重建后保留布局", async () => {
  const { park, models, find } = fixture();
  await park.rebuild();
  const initial = [...models];
  const office = find("office");
  const [lng, lat] = office.position;
  await Promise.all([park.moveOffice(), park.moveOffice()]);
  assert.ok(initial.every(m => models.has(m)));
  const meters = (office.position[0] - lng) * 111320 * Math.cos(lat * Math.PI / 180);
  assert.ok(Math.abs(meters - 40) < 0.001);
  await park.rebuild();
  assert.deepEqual(find("office").position, office.position);
});

test("导出失败保留旧屋顶，重试只替换一个模型", async () => {
  const { park, models, builders, find } = fixture();
  await park.rebuild();
  const initial = [...models];
  const warehouse = find("warehouse-2");
  const build = builders.buildWarehouse;
  builders.buildWarehouse = async () => { throw new Error("export"); };
  await assert.rejects(park.redRoof(), /export/);
  assert.deepEqual([...models], initial);
  builders.buildWarehouse = build;
  await park.redRoof();
  assert.ok(!models.has(warehouse));
  assert.equal(initial.filter(m => models.has(m)).length, 4);
});

test("ready 失败清理本轮所有模型，旧场景仍可用", async () => {
  const { park, map, models } = fixture();
  await park.rebuild();
  const initial = [...models];
  map.load = m => m.id.startsWith("office") ? Promise.reject(new Error("decode")) : undefined;
  await assert.rejects(park.rebuild(), /decode/);
  assert.deepEqual([...models], initial);
  assert.ok(initial.every(m => m.visible));
  await park.moveOffice();
});

test("等待 ready 时销毁场景，迟到的回调不会恢复模型", async () => {
  const { park, map, models } = fixture();
  let finish;
  const loading = new Promise(resolve => {
    map.load = () => new Promise(done => {
      finish = done;
      resolve();
    });
  });
  const rebuild = park.rebuild();
  await loading;
  park.dispose();
  assert.equal(models.size, 0);
  finish();
  await assert.rejects(rebuild, /销毁/);
  assert.equal(models.size, 0);
  assert.equal(map.listenerCount("click"), 0);
});

test("单模型超时后恢复队列，迟到的 ready 不覆盖重试结果", async () => {
  const { park, map, models, find } = fixture(10);
  await park.rebuild();
  const original = find("warehouse-2");
  let finish;
  map.load = () => new Promise(resolve => { finish = resolve; });
  const failure = assert.rejects(park.redRoof(), /warehouse-2 加载超时/);
  const move = park.moveOffice();
  await failure;
  await move;
  assert.equal(find("warehouse-2"), original);
  assert.equal(models.size, 5);
  map.load = undefined;
  await park.redRoof();
  const replacement = find("warehouse-2");
  assert.notEqual(replacement, original);
  finish();
  await Promise.resolve();
  assert.equal(find("warehouse-2"), replacement);
  assert.equal(models.size, 5);
});
