import * as THREE from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";

async function exportGroupToGlb(group) {
  group.updateMatrixWorld(true);
  try {
    const bytes = await new GLTFExporter().parseAsync(group, { binary: true });
    if (!(bytes instanceof ArrayBuffer)) {
      throw new Error("GLB_EXPORT_FAILED");
    }
    return bytes;
  } finally {
    group.traverse((node) => {
      if (!node.isMesh) return;
      node.geometry?.dispose();
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      mats.forEach((m) => m?.dispose?.());
    });
  }
}

function addBox(group, size, centerY, color) {
  const [w, h, d] = size;
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05 })
  );
  mesh.position.y = centerY;
  group.add(mesh);
}

/** 仓库：墙体 + 屋顶；局部 +X 方向橙色条标识正面（卸货口） */
export async function buildWarehouse(roofColor = "#3678AB") {
  const group = new THREE.Group();
  addBox(group, [60, 12, 30], 6, "#D9DEE5");
  addBox(group, [62, 0.8, 32], 12.4, roofColor);
  addBox(group, [4, 8, 2], 5, "#E67E22");
  group.children.at(-1).position.set(31, 5, 0);
  return exportGroupToGlb(group);
}

export async function buildOffice() {
  const group = new THREE.Group();
  addBox(group, [35, 28, 35], 14, "#B8C5D6");
  addBox(group, [30, 3, 30], 29.5, "#7F8C9B");
  return exportGroupToGlb(group);
}

export async function buildTruck() {
  const group = new THREE.Group();
  addBox(group, [8, 3.5, 4], 2.5, "#2980B9");
  addBox(group, [14, 4, 4], 3, "#ECF0F1");
  group.children[1].position.set(-6, 3, 0);
  return exportGroupToGlb(group);
}