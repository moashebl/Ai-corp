import * as THREE from 'three';
import type { FloorType, FurnitureItem } from '../types/game';

export const CELL_SIZE = 1.6; // World units per grid tile

const floorMaterialsCache = new Map<FloorType, THREE.MeshStandardMaterial>();
let activeScreenTex: THREE.CanvasTexture | null = null;
let idleScreenTex: THREE.CanvasTexture | null = null;

function createProceduralFloorTexture(type: FloorType): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  if (type === 'wood') {
    ctx.fillStyle = '#a47549';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 235, 200, 0.07)' : 'rgba(60, 30, 10, 0.08)';
      ctx.fillRect(0, i * 64, 256, 62);
      ctx.fillStyle = 'rgba(45, 25, 10, 0.25)';
      ctx.fillRect(0, i * 64 + 62, 256, 2);
    }
    // Wood grain lines
    ctx.strokeStyle = 'rgba(70, 40, 15, 0.12)';
    ctx.lineWidth = 1.5;
    for (let y = 8; y < 256; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(80, y + 3, 180, y - 3, 256, y);
      ctx.stroke();
    }
  } else if (type === 'marble') {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(15, 40);
    ctx.bezierCurveTo(95, 120, 160, 80, 240, 210);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 252, 252);
  } else if (type === 'carpet') {
    ctx.fillStyle = '#262b5a';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(129, 140, 248, 0.12)';
    for (let y = 0; y < 256; y += 16) {
      for (let x = 0; x < 256; x += 16) {
        ctx.fillRect(x, y, 4, 4);
      }
    }
  } else {
    // slate
    ctx.fillStyle = '#2d3748';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 252);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function getFloorMaterial(type: FloorType): THREE.MeshStandardMaterial {
  const existing = floorMaterialsCache.get(type);
  if (existing) return existing;
  const tex = createProceduralFloorTexture(type);
  const material = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: type === 'marble' ? 0.22 : type === 'carpet' ? 0.92 : 0.58,
    metalness: type === 'marble' ? 0.1 : 0.04,
  });
  floorMaterialsCache.set(type, material);
  return material;
}

function getScreenTexture(active: boolean): THREE.CanvasTexture {
  if (active && activeScreenTex) return activeScreenTex;
  if (!active && idleScreenTex) return idleScreenTex;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 144;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = active ? '#0b1628' : '#0f172a';
  ctx.fillRect(0, 0, 256, 144);

  // Top bar
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 18);
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(12, 9, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(24, 9, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(36, 9, 3.5, 0, Math.PI * 2);
  ctx.fill();

  if (active) {
    // Vibrant code / AI dashboard bars
    const colors = ['#38bdf8', '#a855f7', '#34d399', '#fbbf24', '#f472b6'];
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(16 + (i % 2) * 14, 28 + i * 11, 70 + ((i * 37) % 120), 5);
    }
  } else {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.fillRect(72, 54, 112, 10);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.fillRect(92, 74, 72, 6);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (active) activeScreenTex = tex;
  else idleScreenTex = tex;
  return tex;
}

export function createCompanySignTexture(companyName: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#09111f';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 52px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(companyName.slice(0, 26), c.width / 2, c.height / 2 + 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function tileToWorld(tx: number, ty: number, gridWidth: number, gridHeight: number) {
  return {
    x: (tx - gridWidth / 2 + 0.5) * CELL_SIZE,
    z: (ty - gridHeight / 2 + 0.5) * CELL_SIZE,
  };
}

export function worldToTile(wx: number, wz: number, gridWidth: number, gridHeight: number) {
  return {
    tx: Math.floor(wx / CELL_SIZE + gridWidth / 2),
    ty: Math.floor(wz / CELL_SIZE + gridHeight / 2),
    fx: wx / CELL_SIZE + gridWidth / 2 - 0.5,
    fy: wz / CELL_SIZE + gridHeight / 2 - 0.5,
  };
}

function stdMat(color: string | number, roughness = 0.6, metalness = 0.1) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function buildSwivelChair(leatherColor: string, isExec = false): THREE.Group {
  const chair = new THREE.Group();
  const metal = stdMat('#334155', 0.35, 0.75);
  const cushion = stdMat(leatherColor, isExec ? 0.42 : 0.78, 0.08);

  // 5-star base & stem
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 10), metal);
  stem.position.y = 0.2;
  chair.add(stem);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.04), metal);
    spoke.position.set(Math.cos(a) * 0.14, 0.05, Math.sin(a) * 0.14);
    spoke.rotation.y = -a;
    chair.add(spoke);
  }

  // Seat cushion
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.54), cushion);
  seat.position.y = 0.42;
  seat.castShadow = true;
  chair.add(seat);

  // Backrest
  const backH = isExec ? 0.72 : 0.54;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.54, backH, 0.08), cushion);
  back.position.set(0, 0.42 + backH / 2, 0.24);
  back.castShadow = true;
  chair.add(back);

  // Armrests
  const armGeo = new THREE.BoxGeometry(0.06, 0.05, 0.36);
  const lArm = new THREE.Mesh(armGeo, metal);
  lArm.position.set(-0.29, 0.62, 0.02);
  const rArm = lArm.clone();
  rArm.position.x = 0.29;
  chair.add(lArm, rArm);

  return chair;
}

export interface FurnitureMeshHandle {
  group: THREE.Group;
  screenMeshes: THREE.Mesh[];
  ledMeshes: THREE.Mesh[];
  holoMesh?: THREE.Mesh;
}

export function buildFurnitureMesh3D(
  item: FurnitureItem,
  gridWidth: number,
  gridHeight: number
): FurnitureMeshHandle {
  const group = new THREE.Group();
  const screenMeshes: THREE.Mesh[] = [];
  const ledMeshes: THREE.Mesh[] = [];
  let holoMesh: THREE.Mesh | undefined;

  const w = item.w * CELL_SIZE;
  const d = item.h * CELL_SIZE;
  const centerX = (item.x + item.w / 2 - gridWidth / 2) * CELL_SIZE;
  const centerZ = (item.y + item.h / 2 - gridHeight / 2) * CELL_SIZE;
  group.position.set(centerX, 0, centerZ);
  group.userData = { furnitureId: item.id, furnitureType: item.type };

  if (item.type === 'desk' || item.type === 'exec_desk') {
    const isExec = item.type === 'exec_desk';
    const topMat = isExec ? stdMat('#5c2e0e', 0.35, 0.15) : stdMat('#e2e8f0', 0.45, 0.05);
    const legMat = isExec ? stdMat('#3b1c07', 0.45, 0.2) : stdMat('#334155', 0.35, 0.7);
    const darkMetal = stdMat('#0f172a', 0.35, 0.65);

    // Tabletop
    const tabletop = new THREE.Mesh(new THREE.BoxGeometry(w - 0.18, 0.09, d - 0.32), topMat);
    tabletop.position.y = 0.86;
    tabletop.castShadow = true;
    tabletop.receiveShadow = true;
    group.add(tabletop);

    // Gold trim for CEO Executive desk
    if (isExec) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(w - 0.14, 0.035, d - 0.28), stdMat('#f59e0b', 0.25, 0.8));
      trim.position.y = 0.82;
      group.add(trim);
    }

    // Side legs / drawers
    const leftPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.82, d - 0.42), legMat);
    leftPedestal.position.set(-w / 2 + 0.34, 0.41, 0);
    leftPedestal.castShadow = true;
    group.add(leftPedestal);

    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.82, d - 0.42), legMat);
    rightLeg.position.set(w / 2 - 0.22, 0.41, 0);
    rightLeg.castShadow = true;
    group.add(rightLeg);

    // Dual Monitors (facing +Z toward the sitting employee!)
    const addMonitor = (mx: number, rotY: number) => {
      const mGroup = new THREE.Group();
      mGroup.position.set(mx, 0.9, -0.22);
      mGroup.rotation.y = rotY;

      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.06), darkMetal);
      stand.position.y = 0.12;
      mGroup.add(stand);

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.2), darkMetal);
      base.position.y = 0.01;
      mGroup.add(base);

      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.48, 0.045), darkMetal);
      bezel.position.y = 0.42;
      bezel.castShadow = true;
      mGroup.add(bezel);

      const screenMat = new THREE.MeshStandardMaterial({
        map: getScreenTexture(false),
        emissive: new THREE.Color('#0ea5e9'),
        emissiveIntensity: 0.25,
        roughness: 0.2,
      });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.42), screenMat);
      screen.position.set(0, 0.42, 0.025);
      mGroup.add(screen);
      screenMeshes.push(screen);

      group.add(mGroup);
    };

    addMonitor(-0.48, 0.15);
    addMonitor(0.48, -0.15);

    // Keyboard & mouse
    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.025, 0.22), darkMetal);
    kb.position.set(-0.08, 0.915, 0.24);
    group.add(kb);

    const mouse = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.028, 0.14), darkMetal);
    mouse.position.set(0.36, 0.915, 0.25);
    group.add(mouse);

    // Desk lamp or gold nameplate
    if (isExec) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.08), stdMat('#fbbf24', 0.25, 0.85));
      plate.position.set(-0.88, 0.95, 0.28);
      group.add(plate);
    } else {
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.12, 12), stdMat('#38bdf8', 0.3, 0.1));
      mug.position.set(0.95, 0.96, 0.18);
      group.add(mug);
    }

    // Swivel Office Chair aligned right with the character seat tile
    const chair = buildSwivelChair(isExec ? '#78350f' : '#1e293b', isExec);
    chair.position.set(item.w >= 2 ? -CELL_SIZE * 0.5 : 0, 0, d / 2 + 0.55);
    group.add(chair);
  } else if (item.type === 'meeting_table') {
    const tableTop = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.55, 0.1, d - 0.75),
      stdMat('#1e293b', 0.28, 0.25)
    );
    tableTop.position.y = 0.86;
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    group.add(tableTop);

    // Glowing cyan trim border
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.5, 0.03, d - 0.7),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    trim.position.y = 0.83;
    group.add(trim);

    // Central pedestals
    for (const px of [-w * 0.25, w * 0.25]) {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.82, 14), stdMat('#0f172a', 0.4, 0.6));
      ped.position.set(px, 0.41, 0);
      ped.castShadow = true;
      group.add(ped);
    }

    // Center holographic ring
    const holo = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.04, 10, 24),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.75 })
    );
    holo.rotation.x = Math.PI / 2;
    holo.position.y = 1.04;
    group.add(holo);
    holoMesh = holo;

    // 6 Chairs around table
    const chairOffsets = [
      [-1.1, -1.15, Math.PI],
      [0, -1.15, Math.PI],
      [1.1, -1.15, Math.PI],
      [-1.1, 1.15, 0],
      [0, 1.15, 0],
      [1.1, 1.15, 0],
    ];
    for (const [cx, cz, ry] of chairOffsets) {
      const ch = buildSwivelChair('#334155', false);
      ch.position.set(cx, 0, cz);
      ch.rotation.y = ry;
      group.add(ch);
    }
  } else if (item.type === 'coffee') {
    // Espresso counter
    const counter = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.9, d - 0.25), stdMat('#78350f', 0.5, 0.1));
    counter.position.y = 0.45;
    counter.castShadow = true;
    group.add(counter);

    const top = new THREE.Mesh(new THREE.BoxGeometry(w - 0.14, 0.07, d - 0.18), stdMat('#e2e8f0', 0.3, 0.15));
    top.position.y = 0.92;
    group.add(top);

    // Espresso machine
    const machine = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.48), stdMat('#1e293b', 0.25, 0.7));
    machine.position.set(-0.18, 1.24, -0.08);
    machine.castShadow = true;
    group.add(machine);

    const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), new THREE.MeshBasicMaterial({ color: '#22c55e' }));
    led.position.set(-0.04, 1.38, 0.17);
    group.add(led);
    ledMeshes.push(led);

    // Stacked mugs
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.14, 12), stdMat('#f8fafc', 0.2, 0.1));
    cup.position.set(0.36, 1.03, 0.1);
    group.add(cup);
  } else if (item.type === 'plant') {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.44, 14), stdMat('#c2410c', 0.72, 0.05));
    pot.position.y = 0.22;
    pot.castShadow = true;
    group.add(pot);

    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.05, 12), stdMat('#3f2718', 0.95, 0));
    soil.position.y = 0.43;
    group.add(soil);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.65, 8), stdMat('#5c3820', 0.85, 0));
    stem.position.y = 0.75;
    group.add(stem);

    // Layered lush 3D fronds
    const leafColors = ['#16a34a', '#22c55e', '#15803d', '#4ade80'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const leaf = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.56, 6),
        stdMat(leafColors[i % leafColors.length], 0.65, 0.02)
      );
      leaf.position.set(Math.cos(a) * 0.22, 1.02 + (i % 2) * 0.2, Math.sin(a) * 0.22);
      leaf.rotation.z = -Math.cos(a) * 0.75;
      leaf.rotation.x = Math.sin(a) * 0.75;
      leaf.castShadow = true;
      group.add(leaf);
    }
  } else if (item.type === 'sofa') {
    const fabric = stdMat('#4f46e5', 0.85, 0.04);
    const darkFabric = stdMat('#3730a3', 0.85, 0.04);
    const base = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.42, d - 0.35), fabric);
    base.position.y = 0.26;
    base.castShadow = true;
    group.add(base);

    const back = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.58, 0.26), darkFabric);
    back.position.set(0, 0.65, -(d - 0.35) / 2 + 0.13);
    back.castShadow = true;
    group.add(back);

    const armGeo = new THREE.BoxGeometry(0.24, 0.48, d - 0.32);
    const lArm = new THREE.Mesh(armGeo, darkFabric);
    lArm.position.set(-(w - 0.2) / 2 + 0.12, 0.52, 0);
    const rArm = lArm.clone();
    rArm.position.x = (w - 0.2) / 2 - 0.12;
    group.add(lArm, rArm);

    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.14), stdMat('#fbbf24', 0.8, 0));
    pillow.position.set(-0.85, 0.62, -0.15);
    pillow.rotation.y = 0.25;
    pillow.rotation.z = 0.12;
    group.add(pillow);
  } else if (item.type === 'whiteboard') {
    const frameMat = stdMat('#64748b', 0.35, 0.7);
    for (const lx of [-w * 0.38, w * 0.38]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.85, 8), frameMat);
      leg.position.set(lx, 0.92, 0);
      group.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.6), frameMat);
      foot.position.set(lx, 0.03, 0);
      group.add(foot);
    }
    const board = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 1.15, 0.07), stdMat('#f8fafc', 0.25, 0.05));
    board.position.y = 1.38;
    board.castShadow = true;
    group.add(board);

    const stickies = [
      [-0.7, 1.55, '#fef08a'],
      [-0.35, 1.55, '#fbcfe8'],
      [0.05, 1.55, '#bae6fd'],
      [0.45, 1.55, '#bbf7d0'],
    ] as const;
    for (const [sx, sy, col] of stickies) {
      const note = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.02), stdMat(col, 0.8, 0));
      note.position.set(sx, sy, 0.045);
      group.add(note);
    }
  } else if (item.type === 'server') {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(w - 0.32, 1.95, d - 0.32), stdMat('#0f172a', 0.3, 0.7));
    cab.position.y = 0.975;
    cab.castShadow = true;
    group.add(cab);

    const ledColors = ['#22c55e', '#38bdf8', '#a855f7', '#22c55e', '#0ea5e9'];
    for (let r = 0; r < 5; r++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(w - 0.56, 0.06, 0.03),
        new THREE.MeshBasicMaterial({ color: ledColors[r] })
      );
      bar.position.set(0, 0.35 + r * 0.32, (d - 0.32) / 2 + 0.01);
      group.add(bar);
      ledMeshes.push(bar);
    }
  } else if (item.type === 'bookshelf') {
    const wood = stdMat('#78350f', 0.65, 0.05);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 1.85, 0.52), wood);
    frame.position.set(0, 0.925, -0.2);
    frame.castShadow = true;
    group.add(frame);

    const bookCols = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];
    for (let shelf = 0; shelf < 3; shelf++) {
      for (let b = 0; b < 9; b++) {
        const bh = 0.3 + ((b + shelf) % 3) * 0.05;
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, bh, 0.34),
          stdMat(bookCols[(b + shelf * 2) % bookCols.length], 0.7, 0.05)
        );
        book.position.set(-w / 2 + 0.38 + b * 0.27, 0.35 + shelf * 0.55 + bh / 2 - 0.15, -0.05);
        group.add(book);
      }
    }
  }

  return { group, screenMeshes, ledMeshes, holoMesh };
}

export function setDeskMonitorsActive(handle: FurnitureMeshHandle, active: boolean) {
  const tex = getScreenTexture(active);
  for (const mesh of handle.screenMeshes) {
    const m = mesh.material as THREE.MeshStandardMaterial;
    if (m.map !== tex) {
      m.map = tex;
      m.emissiveIntensity = active ? 0.85 : 0.22;
      m.needsUpdate = true;
    }
  }
}

export function buildOfficeEnvironment3D(
  gridWidth: number,
  gridHeight: number,
  companyName: string
): { group: THREE.Group; signMesh: THREE.Mesh } {
  const group = new THREE.Group();
  const totalW = gridWidth * CELL_SIZE;
  const totalD = gridHeight * CELL_SIZE;
  const wallH = 3.9;

  // Base platform slab under the office
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(totalW + 0.8, 0.45, totalD + 0.8),
    stdMat('#0f172a', 0.8, 0.1)
  );
  slab.position.y = -0.24;
  slab.receiveShadow = true;
  group.add(slab);

  // Back wall (-Z)
  const wallMat = stdMat('#1e293b', 0.78, 0.05);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.4, wallH, 0.28), wallMat);
  backWall.position.set(0, wallH / 2, -totalD / 2 - 0.14);
  backWall.receiveShadow = true;
  group.add(backWall);

  // Left architectural glass wall (-X)
  const leftWallLower = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.1, totalD), wallMat);
  leftWallLower.position.set(-totalW / 2 - 0.12, 0.55, 0);
  group.add(leftWallLower);

  const glassMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.16,
    roughness: 0.08,
    metalness: 0.3,
  });
  const leftGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, wallH - 1.1, totalD), glassMat);
  leftGlass.position.set(-totalW / 2 - 0.12, 1.1 + (wallH - 1.1) / 2, 0);
  group.add(leftGlass);

  // Panoramic skyline windows along back wall
  const winMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: new THREE.Color('#0284c7'),
    emissiveIntensity: 0.45,
    roughness: 0.1,
    metalness: 0.2,
  });
  const frameMat = stdMat('#0f172a', 0.35, 0.7);
  const winPositions = [-totalW * 0.35, -totalW * 0.14, totalW * 0.14, totalW * 0.35];
  for (const wx of winPositions) {
    const winW = 4.2;
    const winH = 2.1;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.12), winMat);
    pane.position.set(wx, 2.35, -totalD / 2 + 0.02);
    group.add(pane);

    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.1, winH + 0.1, 0.16), frameMat);
    mullion.position.set(wx, 2.35, -totalD / 2 + 0.03);
    group.add(mullion);
  }

  // Distant 3D City Skyline behind office!
  const skyBuildingMat = stdMat('#0b1325', 0.8, 0.2);
  const litWinMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
  for (let i = 0; i < 14; i++) {
    const bh = 5 + ((i * 3.7) % 9);
    const bw = 2.4 + (i % 3) * 0.9;
    const bx = -totalW * 0.75 + i * 3.5;
    const bz = -totalD / 2 - 5.5 - (i % 3) * 2.5;
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 2.2), skyBuildingMat);
    bldg.position.set(bx, bh / 2 - 1.2, bz);
    group.add(bldg);

    // Tiny lit building window strips
    for (let r = 0; r < 3; r++) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(bw * 0.65, 0.18), litWinMat);
      strip.position.set(bx, 1.8 + r * 1.4, bz + 1.12);
      group.add(strip);
    }
  }

  // Glowing Company Wall Sign in center of back wall
  const signTex = createCompanySignTexture(companyName);
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 1.0, 0.14),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 0.18,
      roughness: 0.3,
    })
  );
  signMesh.position.set(0, 2.45, -totalD / 2 + 0.08);
  group.add(signMesh);

  return { group, signMesh };
}
