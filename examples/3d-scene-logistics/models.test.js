import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { buildWarehouse, buildOffice, buildTruck } from "./src/scene-builders.js";

// GLTFExporter uses the browser FileReader for binary chunks.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};

const source = readFileSync(new URL("./src/scene-builders.js", import.meta.url), "utf8");
for (const [topic, build, width] of [
  ["logistics", buildWarehouse, 62], ["buildings", buildOffice, 35.2], ["vehicles", buildTruck, 11.68],
]) {
  test(topic + " reference matches the demo and exports a grounded GLB", async () => {
    const doc = readFileSync(new URL("../../references/3d-scene-" + topic + ".md", import.meta.url), "utf8");
    const blocks = [...doc.matchAll(/```js\n([\s\S]*?)\n```/g)];
    for (const block of blocks) new Function(block[1]);
    for (const fn of blocks[0][1].split("\n\n")) assert.ok(source.includes(fn));
    const bytes = await build();
    const { scene } = await new GLTFLoader().parseAsync(bytes, "");
    const bounds = new THREE.Box3().setFromObject(scene);
    assert.ok(Math.abs(bounds.min.y) < 0.001);
    assert.ok(Math.abs(bounds.max.x - bounds.min.x - width) < 0.1);
    assert.ok(scene.children[0].children.length >= 12);
  });
}
