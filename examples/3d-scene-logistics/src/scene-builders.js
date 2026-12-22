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

// Local coordinates in metres. Each model rests on y = 0.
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

// Long axis X, loading bays on +Z, three bays per building.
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

// Recessed window ribbons, a setback crown and a service core.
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

// Vehicle points along +X. Wheel axles run along Z.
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

export const buildWarehouse = color => exportGroupToGlb(warehouse(THREE, color));
export const buildOffice = () => exportGroupToGlb(office(THREE));
export const buildTruck = () => exportGroupToGlb(truck(THREE));
