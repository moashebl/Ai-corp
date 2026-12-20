import * as THREE from 'three';
import type { FloorType, FurnitureItem } from '../types/game';

export const CELL_SIZE = 1.6; // World units per grid tile

const floorMaterialsCache = new Map<FloorType, THREE.MeshStandardMaterial>();
let activeScreenTex: THREE.CanvasTexture | null = null;
let idleScreenTex: THREE.CanvasTexture | null = null;
let kpiScreenTex: THREE.CanvasTexture | null = null;
let skylineBuildingTexCache: THREE.CanvasTexture[] = [];

export interface SeatAnchor {
  /** World X position of the seat center */
  worldX: number;
  /** World Z position of the seat center */
  worldZ: number;
  /** Tile X equivalent */
  tileX: number;
  /** Tile Y equivalent */
  tileY: number;
  /** Facing Y rotation in radians when seated */
  yaw: number;
  /** Seat cushion height in world units */
  seatHeight: number;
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

/**
 * Single source of truth for exact 3D seat anchor on a desk, sofa, or meeting table!
 * Guarantees the 3D character sits DEAD CENTER on the chair/cushion with zero floating/offset.
 */
export function getFurnitureSeatAnchors(
  item: FurnitureItem,
  gridWidth: number,
  gridHeight: number
): SeatAnchor[] {
  const centerX = (item.x + item.w / 2 - gridWidth / 2) * CELL_SIZE;
  const centerZ = (item.y + item.h / 2 - gridHeight / 2) * CELL_SIZE;
  const d = item.h * CELL_SIZE;

  const makeAnchor = (wx: number, wz: number, yaw: number, seatHeight = 0.44): SeatAnchor => ({
    worldX: wx,
    worldZ: wz,
    tileX: wx / CELL_SIZE + gridWidth / 2 - 0.5,
    tileY: wz / CELL_SIZE + gridHeight / 2 - 0.5,
    yaw,
    seatHeight,
  });

  if (item.type === 'desk' || item.type === 'exec_desk') {
    // Chair is centered at localX = 0, localZ = d/2 + 0.36
    const seatZ = centerZ + d / 2 + 0.36;
    return [makeAnchor(centerX, seatZ, Math.PI, 0.44)];
  }

  if (item.type === 'sofa') {
    // Two cozy seats on the velvet sofa facing +Z (forward into the room)
    return [
      makeAnchor(centerX - 0.55, centerZ + 0.14, 0, 0.42),
      makeAnchor(centerX + 0.55, centerZ + 0.14, 0, 0.42),
    ];
  }

  if (item.type === 'meeting_table') {
    // 6 chairs around the conference table facing inward!
    return [
      makeAnchor(centerX - 1.15, centerZ - 1.18, 0, 0.44),
      makeAnchor(centerX, centerZ - 1.18, 0, 0.44),
      makeAnchor(centerX + 1.15, centerZ - 1.18, 0, 0.44),
      makeAnchor(centerX - 1.15, centerZ + 1.18, Math.PI, 0.44),
      makeAnchor(centerX, centerZ + 1.18, Math.PI, 0.44),
      makeAnchor(centerX + 1.15, centerZ + 1.18, Math.PI, 0.44),
    ];
  }

  return [];
}

function createProceduralFloorTexture(type: FloorType): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  if (type === 'wood') {
    ctx.fillStyle = '#9c6e44';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) {
      const shades = ['#a7784d', '#96683f', '#a17348', '#8f623a'];
      ctx.fillStyle = shades[i];
      ctx.fillRect(0, i * 64, 256, 62);
      ctx.fillStyle = 'rgba(40, 22, 8, 0.35)';
      ctx.fillRect(0, i * 64 + 62, 256, 2);
      // Staggered plank seam
      const seamX = ((i * 97 + 40) % 200) + 24;
      ctx.fillRect(seamX, i * 64, 2, 64);
    }
    ctx.strokeStyle = 'rgba(65, 36, 12, 0.14)';
    ctx.lineWidth = 1.5;
    for (let y = 8; y < 256; y += 14) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(85, y + 3, 175, y - 3, 256, y);
      ctx.stroke();
    }
  } else if (type === 'marble') {
    const g = ctx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, '#eef2f6');
    g.addColorStop(1, '#dde5ee');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, 35);
    ctx.bezierCurveTo(95, 115, 165, 70, 248, 220);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(180, 10);
    ctx.quadraticCurveTo(120, 130, 35, 240);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, 253, 253);
  } else if (type === 'carpet') {
    ctx.fillStyle = '#23294d';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(129, 140, 248, 0.11)';
    for (let y = 0; y < 256; y += 12) {
      for (let x = 0; x < 256; x += 12) {
        ctx.fillRect(x, y, 4, 2);
        ctx.fillRect(x + 6, y + 6, 2, 4);
      }
    }
  } else {
    ctx.fillStyle = '#273142';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(4, 4, 248, 120);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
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
    roughness: type === 'marble' ? 0.18 : type === 'carpet' ? 0.94 : 0.52,
    metalness: type === 'marble' ? 0.14 : 0.05,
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
  ctx.fillStyle = active ? '#0a1426' : '#0f172a';
  ctx.fillRect(0, 0, 256, 144);

  // IDE sidebar
  ctx.fillStyle = '#131f36';
  ctx.fillRect(0, 18, 42, 126);

  // Window bar
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 18);
  const dots = ['#ef4444', '#f59e0b', '#22c55e'];
  dots.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(12 + i * 11, 9, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });

  if (active) {
    const colors = ['#38bdf8', '#c084fc', '#34d399', '#fbbf24', '#fb7185'];
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(52 + (i % 3) * 12, 26 + i * 11, 58 + ((i * 39) % 110), 5);
    }
    // Mini chart widget on right
    ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
    ctx.fillRect(195, 26, 52, 46);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(200, 64);
    ctx.lineTo(212, 52);
    ctx.lineTo(225, 57);
    ctx.lineTo(242, 34);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.fillRect(85, 58, 96, 9);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.fillRect(102, 76, 62, 6);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (active) activeScreenTex = tex;
  else idleScreenTex = tex;
  return tex;
}

function getKpiScreenTexture(): THREE.CanvasTexture {
  if (kpiScreenTex) return kpiScreenTex;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#091122';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 248);

  // Header
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('LIVE AI COMPANY ANALYTICS', 24, 38);

  // Metric cards
  const cards = [
    ['AGENTS', 'ACTIVE', '#34d399'],
    ['TASKS', '99.4%', '#38bdf8'],
    ['REVENUE', '+148%', '#fbbf24'],
  ];
  cards.forEach(([label, val, col], i) => {
    const x = 24 + i * 160;
    ctx.fillStyle = '#111c33';
    ctx.fillRect(x, 54, 146, 64);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(label, x + 12, 76);
    ctx.fillStyle = col;
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(val, x + 12, 106);
  });

  // Bar + Line chart
  ctx.fillStyle = '#111c33';
  ctx.fillRect(24, 132, 464, 102);
  const heights = [30, 48, 42, 65, 58, 78, 72, 88, 84, 92];
  heights.forEach((h, i) => {
    const grad = ctx.createLinearGradient(0, 224 - h, 0, 224);
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(1, '#6366f1');
    ctx.fillStyle = grad;
    ctx.fillRect(42 + i * 44, 224 - h, 26, h);
  });

  kpiScreenTex = new THREE.CanvasTexture(c);
  kpiScreenTex.colorSpace = THREE.SRGBColorSpace;
  return kpiScreenTex;
}

function getSkyscraperTexture(variant: number): THREE.CanvasTexture {
  if (skylineBuildingTexCache[variant]) return skylineBuildingTexCache[variant];

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const baseColors = ['#0c1528', '#111b30', '#0e172a', '#141e35'];
  ctx.fillStyle = baseColors[variant % baseColors.length];
  ctx.fillRect(0, 0, 256, 512);

  // Subtle vertical glass curtain mullions
  ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 2, 512);
  }

  // Lit office skyscraper windows grid!
  const warmPalette = ['#fef08a', '#fde68a', '#bae6fd', '#e0f2fe', '#fed7aa'];
  let seed = (variant + 1) * 137;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let row = 0; row < 24; row++) {
    const y = 14 + row * 20;
    const floorLitChance = rand() > 0.25 ? 0.62 : 0.15;
    for (let col = 0; col < 7; col++) {
      const x = 14 + col * 34;
      if (rand() < floorLitChance) {
        ctx.fillStyle = warmPalette[Math.floor(rand() * warmPalette.length)];
        ctx.globalAlpha = 0.55 + rand() * 0.4;
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.globalAlpha = 0.5;
      }
      ctx.fillRect(x, y, 22, 11);
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  skylineBuildingTexCache[variant] = tex;
  return tex;
}

export function createCompanySignTexture(companyName: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 896;
  c.height = 176;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
  grad.addColorStop(0, '#091121');
  grad.addColorStop(0.5, '#0f1d38');
  grad.addColorStop(1, '#091121');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 7;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);

  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(companyName.slice(0, 26), c.width / 2, c.height / 2 + 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function stdMat(color: string | number, roughness = 0.6, metalness = 0.1) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function buildErgonomicChair(leatherColor: string, isExec = false): THREE.Group {
  const chair = new THREE.Group();
  const chrome = stdMat('#475569', 0.25, 0.85);
  const cushion = stdMat(leatherColor, isExec ? 0.36 : 0.72, 0.1);
  const trim = stdMat(isExec ? '#f59e0b' : '#334155', 0.35, 0.6);

  // Central hydraulic cylinder
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.045, 0.34, 12), chrome);
  stem.position.y = 0.22;
  chair.add(stem);

  // 5-star caster base with real wheels
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, 0.042), chrome);
    spoke.position.set(Math.cos(a) * 0.15, 0.075, Math.sin(a) * 0.15);
    spoke.rotation.y = -a;
    chair.add(spoke);

    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.035, 10), stdMat('#0f172a', 0.8, 0.1));
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(Math.cos(a) * 0.28, 0.032, Math.sin(a) * 0.28);
    chair.add(wheel);
  }

  // Contoured Seat Cushion (top sits right at y = 0.44!)
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.09, 0.56), cushion);
  seat.position.y = 0.405;
  seat.castShadow = true;
  seat.receiveShadow = true;
  chair.add(seat);

  // Backrest support spine
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.45, 0.05), chrome);
  spine.position.set(0, 0.58, 0.28);
  chair.add(spine);

  // Sculpted ergonomic backrest (at +Z behind seated character)
  const backH = isExec ? 0.68 : 0.54;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.54, backH, 0.075), cushion);
  back.position.set(0, 0.44 + backH / 2, 0.24);
  back.rotation.x = 0.08;
  back.castShadow = true;
  chair.add(back);

  // Headrest pillow on Executive chair
  if (isExec) {
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), cushion);
    headrest.position.set(0, 1.18, 0.27);
    chair.add(headrest);
    const goldStrip = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, 0.08), trim);
    goldStrip.position.set(0, 0.41, 0.24);
    chair.add(goldStrip);
  }

  // T-shaped padded armrests
  const armPostGeo = new THREE.BoxGeometry(0.04, 0.22, 0.05);
  const armPadGeo = new THREE.BoxGeometry(0.07, 0.04, 0.34);
  for (const sx of [-0.31, 0.31]) {
    const post = new THREE.Mesh(armPostGeo, chrome);
    post.position.set(sx, 0.52, 0.02);
    const pad = new THREE.Mesh(armPadGeo, cushion);
    pad.position.set(sx, 0.63, 0.02);
    chair.add(post, pad);
  }

  return chair;
}

export interface FurnitureMeshHandle {
  group: THREE.Group;
  screenMeshes: THREE.Mesh[];
  ledMeshes: THREE.Mesh[];
  holoMesh?: THREE.Mesh;
  steamMeshes?: THREE.Mesh[];
}

export function buildFurnitureMesh3D(
  item: FurnitureItem,
  gridWidth: number,
  gridHeight: number
): FurnitureMeshHandle {
  const group = new THREE.Group();
  const screenMeshes: THREE.Mesh[] = [];
  const ledMeshes: THREE.Mesh[] = [];
  const steamMeshes: THREE.Mesh[] = [];
  let holoMesh: THREE.Mesh | undefined;

  const w = item.w * CELL_SIZE;
  const d = item.h * CELL_SIZE;
  const centerX = (item.x + item.w / 2 - gridWidth / 2) * CELL_SIZE;
  const centerZ = (item.y + item.h / 2 - gridHeight / 2) * CELL_SIZE;
  group.position.set(centerX, 0, centerZ);
  group.userData = { furnitureId: item.id, furnitureType: item.type };

  if (item.type === 'desk' || item.type === 'exec_desk') {
    const isExec = item.type === 'exec_desk';
    const topMat = isExec ? stdMat('#5b2c0c', 0.28, 0.16) : stdMat('#f1f5f9', 0.38, 0.06);
    const edgeMat = isExec ? stdMat('#f59e0b', 0.25, 0.8) : stdMat('#cbd5e1', 0.5, 0.1);
    const frameMat = isExec ? stdMat('#3d1c06', 0.4, 0.2) : stdMat('#1e293b', 0.35, 0.72);
    const darkMetal = stdMat('#0f172a', 0.3, 0.75);

    // Executive plush rug under CEO desk
    if (isExec) {
      const rug = new THREE.Mesh(
        new THREE.BoxGeometry(w + 1.1, 0.02, d + 1.4),
        stdMat('#1e293b', 0.92, 0.02)
      );
      rug.position.set(0, 0.01, 0.35);
      rug.receiveShadow = true;
      group.add(rug);
      const rugBorder = new THREE.Mesh(
        new THREE.BoxGeometry(w + 1.16, 0.015, d + 1.46),
        stdMat('#b45309', 0.85, 0.08)
      );
      rugBorder.position.set(0, 0.008, 0.35);
      group.add(rugBorder);
    }

    // Thick modern beveled tabletop
    const tabletop = new THREE.Mesh(new THREE.BoxGeometry(w - 0.14, 0.085, d - 0.26), topMat);
    tabletop.position.y = 0.86;
    tabletop.castShadow = true;
    tabletop.receiveShadow = true;
    group.add(tabletop);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.025, d - 0.24), edgeMat);
    trim.position.y = 0.82;
    group.add(trim);

    // Drawer pedestal on left + steel frame on right
    const leftPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.81, d - 0.38), frameMat);
    leftPedestal.position.set(-w / 2 + 0.36, 0.405, 0);
    leftPedestal.castShadow = true;
    group.add(leftPedestal);

    // Drawer handles
    for (let dr = 0; dr < 3; dr++) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.022, 0.025), edgeMat);
      handle.position.set(-w / 2 + 0.36, 0.22 + dr * 0.24, (d - 0.38) / 2 + 0.015);
      group.add(handle);
    }

    // Gaming / AI PC Tower under the right side of regular workstations!
    if (!isExec) {
      const pcCase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.58, 0.56), darkMetal);
      pcCase.position.set(w / 2 - 0.34, 0.3, -0.05);
      pcCase.castShadow = true;
      group.add(pcCase);
      const rgbStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.48, 0.04),
        new THREE.MeshBasicMaterial({ color: '#38bdf8' })
      );
      rgbStrip.position.set(w / 2 - 0.2, 0.3, 0.23);
      group.add(rgbStrip);
      ledMeshes.push(rgbStrip);
    }

    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.81, d - 0.38), frameMat);
    rightLeg.position.set(w / 2 - 0.16, 0.405, 0);
    rightLeg.castShadow = true;
    group.add(rightLeg);

    // Desk leather blotter / mousepad
    const deskMat = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.012, 0.48),
      stdMat(isExec ? '#1c1917' : '#1e293b', 0.85, 0.05)
    );
    deskMat.position.set(0, 0.908, 0.22);
    group.add(deskMat);

    // Monitors (Dual for devs, Ultrawide + Laptop for CEO!)
    const addMonitor = (mx: number, mw: number, mh: number, rotY: number) => {
      const mGroup = new THREE.Group();
      mGroup.position.set(mx, 0.905, -0.24);
      mGroup.rotation.y = rotY;

      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.26, 10), darkMetal);
      stand.position.y = 0.13;
      mGroup.add(stand);

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.22), darkMetal);
      base.position.y = 0.012;
      mGroup.add(base);

      const bezel = new THREE.Mesh(new THREE.BoxGeometry(mw, mh, 0.04), darkMetal);
      bezel.position.y = 0.22 + mh / 2;
      bezel.castShadow = true;
      mGroup.add(bezel);

      const screenMat = new THREE.MeshStandardMaterial({
        map: getScreenTexture(false),
        emissive: new THREE.Color('#0ea5e9'),
        emissiveIntensity: 0.25,
        roughness: 0.18,
      });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(mw - 0.06, mh - 0.06), screenMat);
      screen.position.set(0, 0.22 + mh / 2, 0.022);
      mGroup.add(screen);
      screenMeshes.push(screen);

      group.add(mGroup);
    };

    if (isExec) {
      addMonitor(-0.1, 1.38, 0.54, 0);
      // Open silver laptop on right side of CEO desk
      const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.32), stdMat('#cbd5e1', 0.25, 0.8));
      laptopBase.position.set(0.95, 0.915, 0.12);
      laptopBase.rotation.y = -0.35;
      group.add(laptopBase);
      const laptopLid = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.018), stdMat('#cbd5e1', 0.25, 0.8));
      laptopLid.position.set(1.01, 1.05, -0.02);
      laptopLid.rotation.y = -0.35;
      laptopLid.rotation.x = -0.22;
      group.add(laptopLid);
    } else {
      addMonitor(-0.46, 0.84, 0.48, 0.16);
      addMonitor(0.46, 0.84, 0.48, -0.16);
    }

    // Mechanical RGB keyboard & wireless mouse
    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.026, 0.2), darkMetal);
    kb.position.set(-0.08, 0.922, 0.24);
    group.add(kb);
    const kbGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.14),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.35 })
    );
    kbGlow.rotation.x = -Math.PI / 2;
    kbGlow.position.set(-0.08, 0.937, 0.24);
    group.add(kbGlow);

    const mouse = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.03, 0.13), darkMetal);
    mouse.position.set(0.35, 0.922, 0.25);
    group.add(mouse);

    // Architectural Desk Lamp on left corner!
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.03, 12), darkMetal);
    lampBase.position.set(-1.18, 0.92, -0.22);
    const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 8), darkMetal);
    lampArm.position.set(-1.18, 1.13, -0.2);
    lampArm.rotation.z = -0.18;
    const lampShade = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.14, 12),
      stdMat(isExec ? '#f59e0b' : '#334155', 0.3, 0.7)
    );
    lampShade.position.set(-1.08, 1.32, -0.18);
    lampShade.rotation.z = -0.5;
    const lampBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 8, 8),
      new THREE.MeshBasicMaterial({ color: '#fef08a' })
    );
    lampBulb.position.set(-1.06, 1.27, -0.18);
    group.add(lampBase, lampArm, lampShade, lampBulb);

    // Desk mug or gold nameplate
    if (isExec) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.08), stdMat('#fbbf24', 0.22, 0.88));
      plate.position.set(-0.92, 0.95, 0.3);
      group.add(plate);
    } else {
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.11, 12), stdMat('#38bdf8', 0.25, 0.1));
      mug.position.set(1.06, 0.96, 0.22);
      group.add(mug);
    }

    // Swivel Office Chair positioned at EXACT seat anchor (localX = 0, localZ = d/2 + 0.36)!
    const chair = buildErgonomicChair(isExec ? '#78350f' : '#1e293b', isExec);
    chair.position.set(0, 0, d / 2 + 0.36);
    group.add(chair);
  } else if (item.type === 'meeting_table') {
    const tableTop = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.5, 0.1, d - 0.72),
      stdMat('#1e293b', 0.24, 0.28)
    );
    tableTop.position.y = 0.86;
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    group.add(tableTop);

    // Frosted center glass inlay
    const glassInlay = new THREE.Mesh(
      new THREE.BoxGeometry(w - 1.5, 0.02, d - 1.55),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', transparent: true, opacity: 0.28, roughness: 0.1 })
    );
    glassInlay.position.y = 0.915;
    group.add(glassInlay);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.46, 0.028, d - 0.68),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    trim.position.y = 0.825;
    group.add(trim);

    for (const px of [-w * 0.26, w * 0.26]) {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 0.82, 16), stdMat('#0f172a', 0.35, 0.7));
      ped.position.set(px, 0.41, 0);
      ped.castShadow = true;
      group.add(ped);
    }

    // Glowing holographic globe/ring above table center
    const holo = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 1),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', wireframe: true, transparent: true, opacity: 0.85 })
    );
    holo.position.y = 1.24;
    group.add(holo);
    holoMesh = holo;

    // 6 Chairs matching getFurnitureSeatAnchors() EXACTLY!
    const chairOffsets = [
      [-1.15, -1.18, Math.PI],
      [0, -1.18, Math.PI],
      [1.15, -1.18, Math.PI],
      [-1.15, 1.18, 0],
      [0, 1.18, 0],
      [1.15, 1.18, 0],
    ];
    for (const [cx, cz, ry] of chairOffsets) {
      const ch = buildErgonomicChair('#334155', false);
      ch.position.set(cx, 0, cz);
      ch.rotation.y = ry;
      group.add(ch);
    }
  } else if (item.type === 'coffee') {
    const counter = new THREE.Mesh(new THREE.BoxGeometry(w - 0.16, 0.92, d - 0.2), stdMat('#6b3410', 0.45, 0.12));
    counter.position.y = 0.46;
    counter.castShadow = true;
    group.add(counter);

    const marbleTop = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.06, d - 0.14), stdMat('#f1f5f9', 0.2, 0.15));
    marbleTop.position.y = 0.94;
    group.add(marbleTop);

    // Stainless dual-group Espresso Machine
    const machine = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.56, 0.48), stdMat('#334155', 0.22, 0.82));
    machine.position.set(-0.2, 1.25, -0.06);
    machine.castShadow = true;
    group.add(machine);

    const led = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), new THREE.MeshBasicMaterial({ color: '#22c55e' }));
    led.position.set(-0.04, 1.38, 0.19);
    group.add(led);
    ledMeshes.push(led);

    // Glass pastry display dome with donuts!
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.32, roughness: 0.08 })
    );
    dome.position.set(0.36, 0.98, 0.04);
    group.add(dome);
    const donut = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.025, 8, 12), stdMat('#f59e0b', 0.7, 0));
    donut.rotation.x = Math.PI / 2;
    donut.position.set(0.36, 1.01, 0.04);
    group.add(donut);

    // Animated rising steam wisps
    for (let s = 0; s < 3; s++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 8),
        new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.38 })
      );
      puff.position.set(-0.2 + (s - 1) * 0.05, 1.56 + s * 0.15, 0.12);
      group.add(puff);
      steamMeshes.push(puff);
    }
  } else if (item.type === 'plant') {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.21, 0.46, 16), stdMat('#e2e8f0', 0.45, 0.08));
    pot.position.y = 0.23;
    pot.castShadow = true;
    group.add(pot);

    const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.03, 8, 16), stdMat('#cbd5e1', 0.4, 0.1));
    potRim.rotation.x = Math.PI / 2;
    potRim.position.y = 0.45;
    group.add(potRim);

    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 12), stdMat('#3f2718', 0.95, 0));
    soil.position.y = 0.44;
    group.add(soil);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.065, 0.72, 8), stdMat('#5c3820', 0.85, 0));
    stem.position.y = 0.78;
    group.add(stem);

    const leafColors = ['#15803d', '#16a34a', '#22c55e', '#4ade80'];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 8, 8),
        stdMat(leafColors[i % leafColors.length], 0.62, 0.04)
      );
      leaf.scale.set(1.2, 0.42, 0.72);
      leaf.position.set(Math.cos(a) * 0.26, 1.05 + (i % 3) * 0.18, Math.sin(a) * 0.26);
      leaf.rotation.y = -a;
      leaf.rotation.z = 0.38;
      leaf.castShadow = true;
      group.add(leaf);
    }
  } else if (item.type === 'sofa') {
    // Area rug under lounge
    const rug = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.018, d + 1.3), stdMat('#1e293b', 0.92, 0));
    rug.position.set(0, 0.01, 0.38);
    rug.receiveShadow = true;
    group.add(rug);

    const fabric = stdMat('#4338ca', 0.85, 0.04);
    const cushionMat = stdMat('#4f46e5', 0.82, 0.04);
    const woodLeg = stdMat('#78350f', 0.55, 0.1);

    // Tapered wooden legs
    for (const lx of [-w / 2 + 0.24, w / 2 - 0.24]) {
      for (const lz of [-d / 2 + 0.28, d / 2 - 0.28]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.022, 0.14, 8), woodLeg);
        leg.position.set(lx, 0.07, lz);
        group.add(leg);
      }
    }

    const base = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.28, d - 0.34), fabric);
    base.position.y = 0.26;
    base.castShadow = true;
    group.add(base);

    // Plush seat cushions (top y = 0.44)
    for (const cx of [-0.62, 0.62]) {
      const seatCush = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, d - 0.48), cushionMat);
      seatCush.position.set(cx, 0.42, 0.08);
      seatCush.castShadow = true;
      group.add(seatCush);
    }

    const back = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.58, 0.26), fabric);
    back.position.set(0, 0.68, -(d - 0.34) / 2 + 0.13);
    back.castShadow = true;
    group.add(back);

    const armGeo = new THREE.BoxGeometry(0.24, 0.5, d - 0.3);
    const lArm = new THREE.Mesh(armGeo, fabric);
    lArm.position.set(-(w - 0.2) / 2 + 0.12, 0.52, 0);
    const rArm = lArm.clone();
    rArm.position.x = (w - 0.2) / 2 - 0.12;
    group.add(lArm, rArm);

    // Accent throw pillows
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.12), stdMat('#fbbf24', 0.8, 0));
    p1.position.set(-0.98, 0.65, -0.16);
    p1.rotation.set(-0.15, 0.35, 0.1);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.12), stdMat('#38bdf8', 0.8, 0));
    p2.position.set(0.98, 0.64, -0.16);
    p2.rotation.set(-0.15, -0.35, -0.1);
    group.add(p1, p2);
  } else if (item.type === 'whiteboard') {
    const frameMat = stdMat('#94a3b8', 0.3, 0.8);
    for (const lx of [-w * 0.38, w * 0.38]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.9, 10), frameMat);
      leg.position.set(lx, 0.95, 0);
      group.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.62), frameMat);
      foot.position.set(lx, 0.03, 0);
      group.add(foot);
    }
    const board = new THREE.Mesh(new THREE.BoxGeometry(w - 0.28, 1.2, 0.07), stdMat('#f8fafc', 0.22, 0.05));
    board.position.y = 1.42;
    board.castShadow = true;
    group.add(board);

    const stickies = [
      [-0.78, 1.62, '#fef08a'],
      [-0.44, 1.62, '#fbcfe8'],
      [-0.08, 1.62, '#bae6fd'],
      [0.28, 1.62, '#bbf7d0'],
      [0.64, 1.62, '#fed7aa'],
    ] as const;
    for (const [sx, sy, col] of stickies) {
      const note = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.02), stdMat(col, 0.8, 0));
      note.position.set(sx, sy, 0.045);
      group.add(note);
    }
  } else if (item.type === 'server') {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 2.1, d - 0.3), stdMat('#0f172a', 0.25, 0.78));
    cab.position.y = 1.05;
    cab.castShadow = true;
    group.add(cab);

    // Smoked glass front door
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 0.44, 1.85),
      new THREE.MeshStandardMaterial({ color: '#0ea5e9', transparent: true, opacity: 0.16, roughness: 0.1 })
    );
    glass.position.set(0, 1.05, (d - 0.3) / 2 + 0.015);
    group.add(glass);

    const ledColors = ['#22c55e', '#38bdf8', '#a855f7', '#22c55e', '#0ea5e9', '#34d399'];
    for (let r = 0; r < 6; r++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(w - 0.56, 0.055, 0.025),
        new THREE.MeshBasicMaterial({ color: ledColors[r] })
      );
      bar.position.set(0, 0.3 + r * 0.29, (d - 0.3) / 2 + 0.008);
      group.add(bar);
      ledMeshes.push(bar);
    }
  } else if (item.type === 'bookshelf') {
    const wood = stdMat('#6b3410', 0.55, 0.08);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w - 0.18, 2.0, 0.52), wood);
    frame.position.set(0, 1.0, -0.2);
    frame.castShadow = true;
    group.add(frame);

    const bookCols = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'];
    for (let shelf = 0; shelf < 3; shelf++) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(w - 0.24, 0.04, 0.48), stdMat('#451a03', 0.6, 0.05));
      board.position.set(0, 0.22 + shelf * 0.58, -0.18);
      group.add(board);

      for (let b = 0; b < 10; b++) {
        const bh = 0.32 + ((b + shelf) % 3) * 0.055;
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.17, bh, 0.34),
          stdMat(bookCols[(b + shelf * 2) % bookCols.length], 0.65, 0.05)
        );
        book.position.set(-w / 2 + 0.32 + b * 0.26, 0.24 + shelf * 0.58 + bh / 2, -0.05);
        group.add(book);
      }
    }
  }

  return { group, screenMeshes, ledMeshes, holoMesh, steamMeshes };
}

export function setDeskMonitorsActive(handle: FurnitureMeshHandle, active: boolean) {
  const tex = getScreenTexture(active);
  for (const mesh of handle.screenMeshes) {
    const m = mesh.material as THREE.MeshStandardMaterial;
    if (m.map !== tex) {
      m.map = tex;
      m.emissiveIntensity = active ? 0.92 : 0.24;
      m.needsUpdate = true;
    }
  }
}

function createSkyDome(): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#040814');
  grad.addColorStop(0.45, '#0b1733');
  grad.addColorStop(0.72, '#17284f');
  grad.addColorStop(0.88, '#2b3a67');
  grad.addColorStop(1, '#090e1a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(85, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
  );
}

export function buildOfficeEnvironment3D(
  gridWidth: number,
  gridHeight: number,
  companyName: string
): { group: THREE.Group; signMesh: THREE.Mesh; beacons: THREE.Mesh[] } {
  const group = new THREE.Group();
  const beacons: THREE.Mesh[] = [];
  const totalW = gridWidth * CELL_SIZE;
  const totalD = gridHeight * CELL_SIZE;
  const wallH = 4.3;

  // Twilight Sky Dome
  group.add(createSkyDome());

  // Architectural Base Foundation Slab with sleek chamfered trim
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(totalW + 0.9, 0.5, totalD + 0.9),
    stdMat('#0f172a', 0.72, 0.15)
  );
  slab.position.y = -0.27;
  slab.receiveShadow = true;
  group.add(slab);

  const slabTrim = new THREE.Mesh(
    new THREE.BoxGeometry(totalW + 0.98, 0.08, totalD + 0.98),
    stdMat('#334155', 0.4, 0.5)
  );
  slabTrim.position.y = -0.05;
  group.add(slabTrim);

  // === BACK ARCHITECTURAL CURTAIN WALL WITH REAL TRANSPARENT GLASS WINDOWS! ===
  const wallMat = stdMat('#1e293b', 0.72, 0.08);
  const mullionMat = stdMat('#0f172a', 0.35, 0.75);
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.16,
    roughness: 0.05,
    metalness: 0.25,
  });

  // Lower wall knee-wall along back (-Z)
  const backKnee = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.4, 1.05, 0.26), wallMat);
  backKnee.position.set(0, 0.525, -totalD / 2 - 0.13);
  backKnee.receiveShadow = true;
  group.add(backKnee);

  // Top lintel header beam along back
  const backHeader = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.4, 0.55, 0.3), wallMat);
  backHeader.position.set(0, wallH - 0.275, -totalD / 2 - 0.13);
  group.add(backHeader);

  // Center feature solid wall behind the Company Sign + Wooden Acoustic Slats!
  const centerWallW = 7.4;
  const centerWall = new THREE.Mesh(new THREE.BoxGeometry(centerWallW, wallH, 0.32), wallMat);
  centerWall.position.set(0, wallH / 2, -totalD / 2 - 0.14);
  centerWall.receiveShadow = true;
  group.add(centerWall);

  // Warm Walnut Vertical Acoustic Wood Slats behind the company logo!
  const slatMat = stdMat('#78350f', 0.55, 0.08);
  for (let sx = -centerWallW / 2 + 0.25; sx <= centerWallW / 2 - 0.25; sx += 0.28) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.11, wallH - 0.4, 0.08), slatMat);
    slat.position.set(sx, wallH / 2, -totalD / 2 + 0.04);
    group.add(slat);
  }

  // Real TRANSPARENT Glass Curtain Windows on left & right of center wall so the 3D City shines right through!
  const sideWinW = (totalW - centerWallW) / 2;
  for (const side of [-1, 1]) {
    const cx = side * (centerWallW / 2 + sideWinW / 2);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(sideWinW, wallH - 1.6, 0.06), glassMat);
    pane.position.set(cx, 1.05 + (wallH - 1.6) / 2, -totalD / 2 - 0.12);
    group.add(pane);

    // Sleek vertical mullions dividing window bays
    const bays = 4;
    for (let i = 0; i <= bays; i++) {
      const mx = cx - sideWinW / 2 + (i / bays) * sideWinW;
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.12, wallH, 0.22), mullionMat);
      mullion.position.set(mx, wallH / 2, -totalD / 2 - 0.12);
      group.add(mullion);
    }
  }

  // Left Architectural Glass Curtain Wall (-X)
  const leftKnee = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, totalD + 0.2), wallMat);
  leftKnee.position.set(-totalW / 2 - 0.12, 0.475, 0);
  group.add(leftKnee);
  const leftGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, wallH - 1.45, totalD), glassMat);
  leftGlass.position.set(-totalW / 2 - 0.12, 0.95 + (wallH - 1.45) / 2, 0);
  group.add(leftGlass);
  const leftHeader = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.5, totalD + 0.2), wallMat);
  leftHeader.position.set(-totalW / 2 - 0.12, wallH - 0.25, 0);
  group.add(leftHeader);
  for (let i = 0; i <= 4; i++) {
    const mz = -totalD / 2 + (i / 4) * totalD;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, wallH, 0.16), mullionMat);
    post.position.set(-totalW / 2 - 0.12, wallH / 2, mz);
    group.add(post);
  }

  // === INTERIOR ARCHITECTURAL GLASS PARTITIONS ===
  // 1) Sleek partial glass divider framing the CEO Executive Corner (between x=5 and x=6, top rows y=0..2)
  const ceoDividerX = (6 - gridWidth / 2) * CELL_SIZE;
  const ceoDividerZ = (1.6 - gridHeight / 2) * CELL_SIZE;
  const ceoGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.3, 3.2 * CELL_SIZE), glassMat);
  ceoGlass.position.set(ceoDividerX, 1.15, ceoDividerZ);
  group.add(ceoGlass);
  const ceoFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 3.2 * CELL_SIZE), mullionMat);
  ceoFrameTop.position.set(ceoDividerX, 2.32, ceoDividerZ);
  group.add(ceoFrameTop);

  // 2) Sleek glass divider framing the Conference Room (between x=11 and x=12, rows y=0..3)
  const meetDividerX = (12 - gridWidth / 2) * CELL_SIZE;
  const meetDividerZ = (2.0 - gridHeight / 2) * CELL_SIZE;
  const meetGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.3, 4.0 * CELL_SIZE), glassMat);
  meetGlass.position.set(meetDividerX, 1.15, meetDividerZ);
  group.add(meetGlass);
  const meetFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 4.0 * CELL_SIZE), mullionMat);
  meetFrameTop.position.set(meetDividerX, 2.32, meetDividerZ);
  group.add(meetFrameTop);

  // === WALL-MOUNTED LIVE KPI DASHBOARD TV ===
  const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 0.08), mullionMat);
  tvFrame.position.set(0, 1.5, -totalD / 2 + 0.12);
  group.add(tvFrame);
  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.46, 1.22),
    new THREE.MeshStandardMaterial({
      map: getKpiScreenTexture(),
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 0.28,
      roughness: 0.2,
    })
  );
  tvScreen.position.set(0, 1.5, -totalD / 2 + 0.165);
  group.add(tvScreen);

  // === GLOWING 3D COMPANY LOGO SIGN ===
  const signTex = createCompanySignTexture(companyName);
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.12, 0.16),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 0.35,
      roughness: 0.25,
    })
  );
  signMesh.position.set(0, 3.05, -totalD / 2 + 0.14);
  group.add(signMesh);

  // Suspended Modern Linear LED Ceiling Light Bars over left & right wings (keeps center company sign 100% clear)
  for (const lx of [-9.5, 9.5]) {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.08, 0.18),
      new THREE.MeshBasicMaterial({ color: '#e0f2fe' })
    );
    bar.position.set(lx, wallH - 0.1, -totalD / 2 + 2.6);
    group.add(bar);
  }

  // === RICH 3D METROPOLIS CITY SKYLINE OUTSIDE THE WINDOWS! ===
  const skylineData = [
    // Near & mid skyscrapers behind the back windows
    { x: -25, z: -22, w: 4.5, d: 4.5, h: 17, v: 0, spire: true },
    { x: -19, z: -26, w: 5.2, d: 5.0, h: 25, v: 1, spire: true },
    { x: -12.5, z: -20, w: 4.2, d: 4.2, h: 14, v: 2, spire: false },
    { x: -6.5, z: -28, w: 5.8, d: 5.4, h: 29, v: 3, spire: true },
    { x: 0.5, z: -24, w: 4.8, d: 4.5, h: 21, v: 0, spire: false },
    { x: 7.5, z: -29, w: 5.5, d: 5.2, h: 31, v: 1, spire: true },
    { x: 14, z: -21, w: 4.4, d: 4.4, h: 16, v: 2, spire: false },
    { x: 20.5, z: -26, w: 5.4, d: 5.0, h: 24, v: 3, spire: true },
    { x: 27, z: -22, w: 4.6, d: 4.6, h: 18, v: 0, spire: false },
    // Side skyscrapers outside the left panoramic glass wall!
    { x: -24, z: -12, w: 4.6, d: 4.6, h: 19, v: 1, spire: false },
    { x: -28, z: -4, w: 5.4, d: 5.2, h: 26, v: 2, spire: true },
    { x: -23, z: 4, w: 4.5, d: 4.8, h: 15, v: 3, spire: false },
    { x: -27, z: 12, w: 5.0, d: 5.0, h: 22, v: 0, spire: true },
    // Far background silhouette skyscrapers
    { x: -30, z: -38, w: 6.5, d: 6.0, h: 34, v: 2, spire: true },
    { x: -15, z: -40, w: 7.0, d: 6.0, h: 38, v: 0, spire: true },
    { x: 2, z: -42, w: 6.8, d: 6.2, h: 36, v: 3, spire: false },
    { x: 18, z: -39, w: 6.5, d: 6.0, h: 35, v: 1, spire: true },
    { x: 33, z: -36, w: 6.2, d: 5.8, h: 28, v: 2, spire: false },
  ];

  for (const b of skylineData) {
    const tex = getSkyscraperTexture(b.v);
    const bMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: tex,
      emissiveIntensity: 0.42,
      roughness: 0.35,
      metalness: 0.45,
    });
    const baseY = -8;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), bMat);
    tower.position.set(b.x, baseY + b.h / 2, b.z);
    group.add(tower);

    // Stepped penthouse crown + glowing cyan/amber architectural accent ring
    const crownH = 1.6;
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(b.w * 0.72, crownH, b.d * 0.72),
      stdMat('#0f172a', 0.4, 0.6)
    );
    crown.position.set(b.x, baseY + b.h + crownH / 2, b.z);
    group.add(crown);

    const accentRing = new THREE.Mesh(
      new THREE.BoxGeometry(b.w * 0.76, 0.16, b.d * 0.76),
      new THREE.MeshBasicMaterial({ color: b.v % 2 === 0 ? '#38bdf8' : '#fbbf24' })
    );
    accentRing.position.set(b.x, baseY + b.h + 0.12, b.z);
    group.add(accentRing);

    if (b.spire) {
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.14, 3.6, 6),
        stdMat('#64748b', 0.4, 0.8)
      );
      spire.position.set(b.x, baseY + b.h + crownH + 1.8, b.z);
      group.add(spire);

      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 8, 8),
        new THREE.MeshBasicMaterial({ color: '#ef4444' })
      );
      beacon.position.set(b.x, baseY + b.h + crownH + 3.65, b.z);
      group.add(beacon);
      beacons.push(beacon);
    }
  }

  // Distant glowing city ground plane below the skyscraper floor
  const cityGround = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    stdMat('#050914', 0.95, 0.1)
  );
  cityGround.rotation.x = -Math.PI / 2;
  cityGround.position.y = -8;
  group.add(cityGround);

  return { group, signMesh, beacons };
}
