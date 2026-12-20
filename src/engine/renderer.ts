import type {
  Character,
  CharacterAppearance,
  FloatingParticle,
  FloorType,
  FurnitureItem,
  FurnitureType,
  OfficeState,
  ToolMode,
} from '../types/game';
import { FURNITURE_CATALOG } from '../data/presets';
import { canPlaceFurniture } from './pathfinding';

export const TILE_SIZE = 56;
export const WALL_HEIGHT = 44;

const imageCache = new Map<string, HTMLImageElement>();

function getCachedImage(dataUrl: string): HTMLImageElement | null {
  if (!dataUrl) return null;
  const existing = imageCache.get(dataUrl);
  if (existing) return existing.complete ? existing : null;
  const img = new Image();
  img.src = dataUrl;
  imageCache.set(dataUrl, img);
  return null;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawFloorTile(ctx: CanvasRenderingContext2D, x: number, y: number, type: FloorType, tx: number, ty: number) {
  const s = TILE_SIZE;
  if (type === 'wood') {
    const shade = (tx + ty) % 2 === 0 ? '#a87c4f' : '#9e7348';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, s, s);
    // Plank lines
    ctx.strokeStyle = 'rgba(62, 39, 18, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.33);
    ctx.lineTo(x + s, y + s * 0.33);
    ctx.moveTo(x, y + s * 0.66);
    ctx.lineTo(x + s, y + s * 0.66);
    ctx.stroke();
    // Wood highlight
    ctx.fillStyle = 'rgba(255, 240, 210, 0.06)';
    ctx.fillRect(x + 2, y + 2, s - 4, 6);
  } else if (type === 'marble') {
    const shade = (tx + ty) % 2 === 0 ? '#dbe4ee' : '#cfdbe8';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, s, s);
    // Subtle marble vein
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 6, y + ((tx * 13) % 20) + 10);
    ctx.quadraticCurveTo(x + s * 0.5, y + s * 0.5, x + s - 8, y + s - 12);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
  } else if (type === 'carpet') {
    const shade = (tx + ty) % 2 === 0 ? '#2e3366' : '#292e5e';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, s, s);
    // Woven dots
    ctx.fillStyle = 'rgba(129, 140, 248, 0.12)';
    for (let dy = 8; dy < s; dy += 14) {
      for (let dx = 8; dx < s; dx += 14) {
        ctx.fillRect(x + dx, y + dy, 2, 2);
      }
    }
  } else {
    // slate
    const shade = (tx + ty) % 2 === 0 ? '#334155' : '#2b3648';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
  }
}

function drawOfficeWalls(ctx: CanvasRenderingContext2D, gridWidth: number, gridHeight: number, companyName: string) {
  const totalW = gridWidth * TILE_SIZE;
  const totalH = gridHeight * TILE_SIZE;

  // Outer drop shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 32;
  ctx.fillStyle = '#0f172a';
  roundRect(ctx, -10, -WALL_HEIGHT - 8, totalW + 20, totalH + WALL_HEIGHT + 18, 14);
  ctx.fill();
  ctx.restore();

  // Back wall gradient
  const wallGrad = ctx.createLinearGradient(0, -WALL_HEIGHT, 0, 0);
  wallGrad.addColorStop(0, '#1e293b');
  wallGrad.addColorStop(1, '#334155');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, -WALL_HEIGHT, totalW, WALL_HEIGHT);

  // Baseboard trim
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, -5, totalW, 5);

  // Scenic panoramic office windows along back wall
  const windowPositions = [1.5, 5.2, 12.2, 15.2];
  for (const wx of windowPositions) {
    if (wx + 2.2 > gridWidth) continue;
    const px = wx * TILE_SIZE;
    const pw = 2.2 * TILE_SIZE;
    const py = -WALL_HEIGHT + 7;
    const ph = WALL_HEIGHT - 16;

    const skyGrad = ctx.createLinearGradient(px, py, px, py + ph);
    skyGrad.addColorStop(0, '#0ea5e9');
    skyGrad.addColorStop(0.65, '#38bdf8');
    skyGrad.addColorStop(1, '#bae6fd');
    ctx.fillStyle = skyGrad;
    roundRect(ctx, px, py, pw, ph, 4);
    ctx.fill();

    // Distant skyline silhouettes inside window
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.fillRect(px + 8, py + ph - 10, 14, 10);
    ctx.fillRect(px + 26, py + ph - 15, 16, 15);
    ctx.fillRect(px + 50, py + ph - 12, 18, 12);
    ctx.fillRect(px + 78, py + ph - 17, 14, 17);

    // Window glare & frame
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + 12, py + 4);
    ctx.lineTo(px + 4, py + 14);
    ctx.stroke();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    roundRect(ctx, px, py, pw, ph, 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px + pw / 2, py);
    ctx.lineTo(px + pw / 2, py + ph);
    ctx.stroke();
  }

  // Company wall sign in center
  const signW = 210;
  const signH = 26;
  const signX = totalW / 2 - signW / 2;
  const signY = -WALL_HEIGHT + 9;
  ctx.fillStyle = '#0f172a';
  roundRect(ctx, signX, signY, signW, signH, 6);
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  roundRect(ctx, signX, signY, signW, signH, 6);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 12px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(companyName.slice(0, 26), totalW / 2, signY + signH / 2 + 1);

  // Subtle glass border around entire room
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 3;
  ctx.strokeRect(-1.5, -WALL_HEIGHT - 1.5, totalW + 3, totalH + WALL_HEIGHT + 3);
}

function drawFurnitureItem(
  ctx: CanvasRenderingContext2D,
  item: FurnitureItem,
  time: number,
  isActiveDesk: boolean
) {
  const x = item.x * TILE_SIZE;
  const y = item.y * TILE_SIZE;
  const w = item.w * TILE_SIZE;
  const h = item.h * TILE_SIZE;

  // Soft shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  roundRect(ctx, x + 4, y + 6, w - 4, h - 2, 8);
  ctx.fill();

  if (item.type === 'desk' || item.type === 'exec_desk') {
    const isExec = item.type === 'exec_desk';
    // Office chair tucked in front (bottom edge)
    const chairX = x + w * 0.5 - 14;
    const chairY = y + h - 4;
    ctx.fillStyle = isExec ? '#78350f' : '#334155';
    roundRect(ctx, chairX, chairY, 28, 16, 6);
    ctx.fill();
    ctx.strokeStyle = isExec ? '#f59e0b' : '#475569';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Desk tabletop
    const deskGrad = ctx.createLinearGradient(x, y, x, y + h);
    if (isExec) {
      deskGrad.addColorStop(0, '#582f0e');
      deskGrad.addColorStop(1, '#3d1e07');
    } else {
      deskGrad.addColorStop(0, '#e2e8f0');
      deskGrad.addColorStop(1, '#cbd5e1');
    }
    ctx.fillStyle = deskGrad;
    roundRect(ctx, x + 3, y + 4, w - 6, h - 10, 6);
    ctx.fill();

    ctx.strokeStyle = isExec ? '#fbbf24' : '#64748b';
    ctx.lineWidth = isExec ? 2 : 1.5;
    roundRect(ctx, x + 3, y + 4, w - 6, h - 10, 6);
    ctx.stroke();

    // Monitors
    const glowColor = isActiveDesk
      ? `hsl(${(time * 0.08) % 360}, 85%, 65%)`
      : isExec
        ? '#f59e0b'
        : '#38bdf8';

    // Left monitor
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, x + 14, y + 8, 34, 16, 3);
    ctx.fill();
    ctx.fillStyle = isActiveDesk ? '#0ea5e9' : '#1e293b';
    ctx.fillRect(x + 17, y + 10, 28, 11);

    // Right monitor
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, x + w - 48, y + 8, 34, 16, 3);
    ctx.fill();
    ctx.fillStyle = isActiveDesk ? '#8b5cf6' : '#1e293b';
    ctx.fillRect(x + w - 45, y + 10, 28, 11);

    // Animated code / screen lines when active
    if (isActiveDesk) {
      ctx.save();
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#e0f2fe';
      const offset = Math.floor(time / 180) % 4;
      for (let i = 0; i < 3; i++) {
        const lineW = 8 + ((i * 7 + offset * 5) % 16);
        ctx.fillRect(x + 19, y + 12 + i * 3, lineW, 1.5);
        ctx.fillRect(x + w - 43, y + 12 + i * 3, 22 - lineW / 2, 1.5);
      }
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.fillRect(x + 20, y + 14, 14, 2);
      ctx.fillRect(x + w - 42, y + 14, 16, 2);
    }

    // Keyboard
    ctx.fillStyle = '#1e293b';
    roundRect(ctx, x + w / 2 - 18, y + 29, 36, 9, 2);
    ctx.fill();
    ctx.fillStyle = isActiveDesk ? '#38bdf8' : '#64748b';
    ctx.fillRect(x + w / 2 - 15, y + 32, 30, 3);

    // Small mouse & gold nameplate on exec desk
    ctx.fillStyle = '#334155';
    roundRect(ctx, x + w / 2 + 23, y + 30, 7, 9, 3);
    ctx.fill();

    if (isExec) {
      ctx.fillStyle = '#fbbf24';
      roundRect(ctx, x + 10, y + 31, 22, 6, 2);
      ctx.fill();
    }
  } else if (item.type === 'meeting_table') {
    // Chairs around table
    const chairs = [
      [x + 24, y + 2],
      [x + w / 2 - 10, y + 2],
      [x + w - 44, y + 2],
      [x + 24, y + h - 14],
      [x + w / 2 - 10, y + h - 14],
      [x + w - 44, y + h - 14],
    ];
    for (const [cx, cy] of chairs) {
      ctx.fillStyle = '#475569';
      roundRect(ctx, cx, cy, 20, 12, 4);
      ctx.fill();
    }
    // Conference table
    const tGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    tGrad.addColorStop(0, '#475569');
    tGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = tGrad;
    roundRect(ctx, x + 10, y + 14, w - 20, h - 28, 20);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    roundRect(ctx, x + 10, y + 14, w - 20, h - 28, 20);
    ctx.stroke();

    // Center holo-screen / conference hub
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, x + w / 2 - 22, y + h / 2 - 10, 44, 20, 6);
    ctx.fill();
    ctx.fillStyle = `rgba(56, 189, 248, ${0.45 + Math.sin(time * 0.004) * 0.25})`;
    roundRect(ctx, x + w / 2 - 16, y + h / 2 - 5, 32, 10, 3);
    ctx.fill();
  } else if (item.type === 'coffee') {
    // Counter
    ctx.fillStyle = '#78350f';
    roundRect(ctx, x + 5, y + 6, w - 10, h - 10, 8);
    ctx.fill();
    ctx.fillStyle = '#d6d3d1';
    roundRect(ctx, x + 8, y + 9, w - 16, h - 16, 5);
    ctx.fill();
    // Espresso machine
    ctx.fillStyle = '#1e293b';
    roundRect(ctx, x + 13, y + 12, 22, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(x + 19, y + 17, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(x + 26, y + 17, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Animated coffee steam
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.5;
    const wave = Math.sin(time * 0.006) * 2.5;
    ctx.beginPath();
    ctx.moveTo(x + 38, y + 26);
    ctx.quadraticCurveTo(x + 38 + wave, y + 18, x + 38 - wave, y + 10);
    ctx.stroke();
    // Cup
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(x + 38, y + 33, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.arc(x + 38, y + 33, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.type === 'plant') {
    // Terracotta pot
    ctx.fillStyle = '#c2410c';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2 + 4, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2 + 2, 11, 0, Math.PI * 2);
    ctx.fill();
    // Leaves
    const leaves = [
      [-10, -8, '#16a34a'],
      [10, -7, '#15803d'],
      [-8, 9, '#22c55e'],
      [9, 8, '#16a34a'],
      [0, -12, '#4ade80'],
      [0, 1, '#22c55e'],
    ] as const;
    for (const [lx, ly, col] of leaves) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(x + w / 2 + lx, y + h / 2 + ly, 8, 5, lx * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (item.type === 'sofa') {
    // Cozy velvet sofa
    ctx.fillStyle = '#4f46e5';
    roundRect(ctx, x + 4, y + 8, w - 8, h - 12, 10);
    ctx.fill();
    // Backrest
    ctx.fillStyle = '#3730a3';
    roundRect(ctx, x + 4, y + 6, w - 8, 16, 7);
    ctx.fill();
    // Cushions
    ctx.fillStyle = '#6366f1';
    roundRect(ctx, x + 12, y + 22, (w - 28) / 2, h - 30, 5);
    ctx.fill();
    roundRect(ctx, x + 16 + (w - 28) / 2, y + 22, (w - 28) / 2, h - 30, 5);
    ctx.fill();
    // Throw pillow
    ctx.fillStyle = '#fbbf24';
    roundRect(ctx, x + 14, y + 18, 14, 12, 4);
    ctx.fill();
  } else if (item.type === 'whiteboard') {
    ctx.fillStyle = '#e2e8f0';
    roundRect(ctx, x + 4, y + 6, w - 8, h - 14, 5);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.5;
    roundRect(ctx, x + 4, y + 6, w - 8, h - 14, 5);
    ctx.stroke();
    // Sticky notes & flow diagram
    const stickies = [
      [12, 14, '#fef08a'],
      [28, 14, '#fbcfe8'],
      [44, 14, '#bae6fd'],
      [66, 14, '#bbf7d0'],
    ] as const;
    for (const [sx, sy, col] of stickies) {
      ctx.fillStyle = col;
      ctx.fillRect(x + sx, y + sy, 11, 11);
    }
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 34);
    ctx.lineTo(x + 38, y + 34);
    ctx.lineTo(x + 56, y + 29);
    ctx.lineTo(x + w - 16, y + 34);
    ctx.stroke();
  } else if (item.type === 'server') {
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, x + 8, y + 5, w - 16, h - 10, 6);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Blinking LED rows
    for (let row = 0; row < 4; row++) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 13, y + 11 + row * 9, w - 26, 6);
      const blink = Math.floor(time / 250 + row * 2) % 2 === 0;
      ctx.fillStyle = blink ? '#22c55e' : '#0ea5e9';
      ctx.fillRect(x + 16, y + 13 + row * 9, 4, 2);
      ctx.fillStyle = !blink ? '#a855f7' : '#38bdf8';
      ctx.fillRect(x + 23, y + 13 + row * 9, 4, 2);
    }
  } else if (item.type === 'bookshelf') {
    ctx.fillStyle = '#78350f';
    roundRect(ctx, x + 4, y + 6, w - 8, h - 12, 5);
    ctx.fill();
    const bookColors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = bookColors[i % bookColors.length];
      ctx.fillRect(x + 10 + i * 11, y + 12, 8, h - 24);
    }
  }
}

export function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  appearance: CharacterAppearance,
  opts: {
    scale?: number;
    bob?: number;
    isSelected?: boolean;
    isWorking?: boolean;
    isFounder?: boolean;
    time?: number;
  } = {}
) {
  const scale = opts.scale ?? 1;
  const bob = opts.bob ?? 0;
  const time = opts.time ?? 0;

  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 17 - bob, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Selection aura
  if (opts.isSelected) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 16 - bob, 20, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Working pulse ring
  if (opts.isWorking) {
    const pulse = (Math.sin(time * 0.008) + 1) * 0.5;
    ctx.strokeStyle = `rgba(52, 211, 153, ${0.4 + pulse * 0.5})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 16 - bob, 18 + pulse * 4, 8 + pulse * 2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Legs / shoes
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, -8, 9, 6, 8, 2);
  ctx.fill();
  roundRect(ctx, 2, 9, 6, 8, 2);
  ctx.fill();

  // Torso / Outfit
  ctx.fillStyle = appearance.outfitColor;
  roundRect(ctx, -12, -4, 24, 16, 6);
  ctx.fill();

  // Outfit style details
  if (appearance.outfitStyle === 'suit') {
    // White shirt V + tie
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-4, -4);
    ctx.lineTo(4, -4);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = appearance.accentColor || '#f59e0b';
    ctx.fillRect(-1.5, -2, 3, 9);
  } else if (appearance.outfitStyle === 'hoodie') {
    // Hoodie strings & front pocket
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-3, -3);
    ctx.lineTo(-3, 4);
    ctx.moveTo(3, -3);
    ctx.lineTo(3, 4);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    roundRect(ctx, -7, 5, 14, 5, 2);
    ctx.fill();
  } else if (appearance.outfitStyle === 'blazer') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(-3.5, -4, 7, 15);
  } else if (appearance.outfitStyle === 'casual') {
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(-1.5, -4, 3, 15);
  }

  // Arms
  ctx.fillStyle = appearance.outfitColor;
  roundRect(ctx, -15, -2, 5, 12, 2.5);
  ctx.fill();
  roundRect(ctx, 10, -2, 5, 12, 2.5);
  ctx.fill();
  // Hands
  ctx.fillStyle = appearance.skinColor;
  ctx.beginPath();
  ctx.arc(-12.5, 9, 2.7, 0, Math.PI * 2);
  ctx.arc(12.5, 9, 2.7, 0, Math.PI * 2);
  ctx.fill();

  // Coffee mug in hand accessory
  if (appearance.accessory === 'mug') {
    ctx.fillStyle = '#f8fafc';
    roundRect(ctx, 11, 4, 6, 7, 1.5);
    ctx.fill();
    ctx.fillStyle = '#92400e';
    ctx.fillRect(12, 5, 4, 2);
  }

  // Head
  const photoImg = appearance.photoDataUrl ? getCachedImage(appearance.photoDataUrl) : null;
  if (photoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, -14, 13, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(photoImg, -13, -27, 26, 26);
    ctx.restore();
    ctx.strokeStyle = opts.isFounder ? '#fbbf24' : '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -14, 13, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Back hair for long/bob/hijab
    if (appearance.hairStyle === 'long') {
      ctx.fillStyle = appearance.hairColor;
      roundRect(ctx, -13, -21, 26, 22, 9);
      ctx.fill();
    } else if (appearance.hairStyle === 'bob') {
      ctx.fillStyle = appearance.hairColor;
      roundRect(ctx, -13, -22, 26, 17, 9);
      ctx.fill();
    } else if (appearance.hairStyle === 'hijab') {
      ctx.fillStyle = appearance.hairColor;
      ctx.beginPath();
      ctx.arc(0, -14, 13.5, 0, Math.PI * 2);
      ctx.fill();
      roundRect(ctx, -13, -12, 26, 13, 6);
      ctx.fill();
    }

    // Face circle
    ctx.fillStyle = appearance.skinColor;
    ctx.beginPath();
    ctx.arc(0, -14, appearance.hairStyle === 'hijab' ? 9.5 : 11.5, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-4, -14, 1.7, 0, Math.PI * 2);
    ctx.arc(4, -14, 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Cute smile
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -11.5, 3.2, 0.2, Math.PI - 0.2);
    ctx.stroke();

    // Front Hair Styles
    ctx.fillStyle = appearance.hairColor;
    if (appearance.hairStyle === 'short') {
      ctx.beginPath();
      ctx.arc(0, -17, 11.6, Math.PI, Math.PI * 2);
      ctx.fill();
      roundRect(ctx, -11.5, -21, 23, 5, 3);
      ctx.fill();
    } else if (appearance.hairStyle === 'spiky') {
      ctx.beginPath();
      ctx.moveTo(-11, -17);
      ctx.lineTo(-9, -27);
      ctx.lineTo(-4, -22);
      ctx.lineTo(0, -29);
      ctx.lineTo(5, -22);
      ctx.lineTo(10, -26);
      ctx.lineTo(11, -17);
      ctx.closePath();
      ctx.fill();
    } else if (appearance.hairStyle === 'curly') {
      const puffs = [
        [-9, -20],
        [-4, -24],
        [3, -24],
        [9, -20],
        [0, -25],
      ];
      for (const [px, py] of puffs) {
        ctx.beginPath();
        ctx.arc(px, py, 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (appearance.hairStyle === 'long' || appearance.hairStyle === 'bob') {
      ctx.beginPath();
      ctx.arc(0, -17, 11.8, Math.PI, Math.PI * 2);
      ctx.fill();
    } else if (appearance.hairStyle === 'bun') {
      ctx.beginPath();
      ctx.arc(0, -17, 11.5, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -27, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (appearance.hairStyle === 'cap') {
      ctx.beginPath();
      ctx.arc(0, -18, 12, Math.PI, Math.PI * 2);
      ctx.fill();
      // Cap visor
      ctx.fillStyle = appearance.accentColor || '#0ea5e9';
      roundRect(ctx, -10, -20, 22, 4, 2);
      ctx.fill();
    }

    // Accessories on head
    if (appearance.accessory === 'glasses') {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-8, -16.5, 6, 4.5);
      ctx.strokeRect(2, -16.5, 6, 4.5);
      ctx.beginPath();
      ctx.moveTo(-2, -14.5);
      ctx.lineTo(2, -14.5);
      ctx.stroke();
    } else if (appearance.accessory === 'sunglasses') {
      ctx.fillStyle = '#0f172a';
      roundRect(ctx, -9, -16.8, 7.5, 4.8, 1.5);
      ctx.fill();
      roundRect(ctx, 1.5, -16.8, 7.5, 4.8, 1.5);
      ctx.fill();
      ctx.fillRect(-1.5, -15, 3, 1.5);
    } else if (appearance.accessory === 'headphones') {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -16, 13, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      roundRect(ctx, -15, -18, 4, 8, 2);
      ctx.fill();
      roundRect(ctx, 11, -18, 4, 8, 2);
      ctx.fill();
    }
  }

  // Crown accessory or founder crown
  if (appearance.accessory === 'crown') {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(-7, -25);
    ctx.lineTo(-8, -32);
    ctx.lineTo(-3, -28);
    ctx.lineTo(0, -34);
    ctx.lineTo(3, -28);
    ctx.lineTo(8, -32);
    ctx.lineTo(7, -25);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.restore();
}

function drawSpeechBubble(ctx: CanvasRenderingContext2D, x: number, y: number, text: string) {
  const maxChars = 28;
  const display = text.length > maxChars ? text.slice(0, maxChars - 1) + '…' : text;
  ctx.save();
  ctx.font = '600 11px Cairo, sans-serif';
  const metrics = ctx.measureText(display);
  const padX = 10;
  const bw = Math.max(44, metrics.width + padX * 2);
  const bh = 24;
  const bx = x - bw / 2;
  const by = y - bh;

  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, bx, by, bw, bh, 9);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Tail
  ctx.beginPath();
  ctx.moveTo(x - 5, by + bh - 1);
  ctx.lineTo(x + 5, by + bh - 1);
  ctx.lineTo(x, by + bh + 6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(display, x, by + bh / 2 + 0.5);
  ctx.restore();
}

export interface RenderOptions {
  state: OfficeState;
  time: number;
  camera: { x: number; y: number; zoom: number };
  selectedCharacterId: string | null;
  toolMode: ToolMode;
  selectedFurniture: FurnitureType;
  hoverTile: { x: number; y: number } | null;
  particles: FloatingParticle[];
}

export function renderOfficeScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts: RenderOptions
) {
  const { state, time, camera, selectedCharacterId, toolMode, selectedFurniture, hoverTile, particles } = opts;

  // Background ambient gradient
  const bg = ctx.createRadialGradient(width / 2, height / 2, 60, width / 2, height / 2, Math.max(width, height) * 0.75);
  bg.addColorStop(0, '#131d33');
  bg.addColorStop(1, '#070b14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(width / 2 + camera.x, height / 2 + camera.y);
  ctx.scale(camera.zoom, camera.zoom);

  const worldW = state.gridWidth * TILE_SIZE;
  const worldH = state.gridHeight * TILE_SIZE;
  ctx.translate(-worldW / 2, -worldH / 2 + WALL_HEIGHT / 2);

  // 1. Walls
  drawOfficeWalls(ctx, state.gridWidth, state.gridHeight, state.companyName);

  // 2. Floor tiles
  for (let ty = 0; ty < state.gridHeight; ty++) {
    for (let tx = 0; tx < state.gridWidth; tx++) {
      const fType = state.floors[ty]?.[tx] ?? 'wood';
      drawFloorTile(ctx, tx * TILE_SIZE, ty * TILE_SIZE, fType, tx, ty);
    }
  }

  // Subtle grid lines in build/floor/delete modes
  if (toolMode !== 'select') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= state.gridWidth; x++) {
      ctx.beginPath();
      ctx.moveTo(x * TILE_SIZE, 0);
      ctx.lineTo(x * TILE_SIZE, worldH);
      ctx.stroke();
    }
    for (let y = 0; y <= state.gridHeight; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * TILE_SIZE);
      ctx.lineTo(worldW, y * TILE_SIZE);
      ctx.stroke();
    }
  }

  // Track which desks currently have an actively working character
  const workingDeskIds = new Set<string>();
  for (const ch of state.characters) {
    if (ch.state === 'working' && ch.deskId) {
      workingDeskIds.add(ch.deskId);
    }
  }

  // 3. Depth-sorted rendering of furniture + characters (painter's algorithm by Y)
  type Drawable =
    | { kind: 'furniture'; sortY: number; item: FurnitureItem }
    | { kind: 'character'; sortY: number; char: Character };

  const drawables: Drawable[] = [
    ...state.furniture.map((item) => ({
      kind: 'furniture' as const,
      sortY: (item.y + item.h - 0.15) * TILE_SIZE,
      item,
    })),
    ...state.characters.map((char) => ({
      kind: 'character' as const,
      sortY: (char.y + 0.55) * TILE_SIZE,
      char,
    })),
  ];

  drawables.sort((a, b) => a.sortY - b.sortY);

  for (const d of drawables) {
    if (d.kind === 'furniture') {
      drawFurnitureItem(ctx, d.item, time, workingDeskIds.has(d.item.id));
    } else {
      const ch = d.char;
      const px = (ch.x + 0.5) * TILE_SIZE;
      const py = (ch.y + 0.45) * TILE_SIZE;
      const isMoving = ch.path.length > 0;
      const bob = isMoving
        ? Math.abs(Math.sin(time * 0.016)) * -4.5
        : ch.state === 'working'
          ? Math.sin(time * 0.012) * -1.2
          : ch.state === 'celebrating'
            ? Math.abs(Math.sin(time * 0.02)) * -7
            : 0;

      drawCharacterSprite(ctx, px, py, ch.appearance, {
        bob,
        isSelected: ch.id === selectedCharacterId,
        isWorking: ch.state === 'working',
        isFounder: ch.isFounder,
        time,
      });

      // Name pill below character
      ctx.save();
      ctx.font = '700 10.5px Cairo, sans-serif';
      const label = ch.isFounder ? `★ ${ch.name}` : ch.name;
      const tw = ctx.measureText(label).width + 14;
      ctx.fillStyle = ch.id === selectedCharacterId ? 'rgba(14, 165, 233, 0.92)' : 'rgba(15, 23, 42, 0.84)';
      roundRect(ctx, px - tw / 2, py + 19, tw, 17, 6);
      ctx.fill();
      ctx.strokeStyle = ch.isFounder ? 'rgba(251, 191, 36, 0.8)' : 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, px, py + 28);
      ctx.restore();

      // Working typing indicator dots above head
      if (ch.state === 'working') {
        const dotCount = (Math.floor(time / 350) % 3) + 1;
        drawSpeechBubble(ctx, px, py - 35, `💻 ${'.'.repeat(dotCount)} AI`);
      } else if (ch.speechBubble && (!ch.speechExpiresAt || ch.speechExpiresAt > Date.now())) {
        drawSpeechBubble(ctx, px, py - 35, ch.speechBubble);
      }
    }
  }

  // 4. Build / Floor / Delete hover ghost
  if (hoverTile && hoverTile.x >= 0 && hoverTile.x < state.gridWidth && hoverTile.y >= 0 && hoverTile.y < state.gridHeight) {
    if (toolMode === 'build') {
      const cat = FURNITURE_CATALOG.find((f) => f.type === selectedFurniture);
      if (cat) {
        const valid = canPlaceFurniture(
          hoverTile.x,
          hoverTile.y,
          cat.w,
          cat.h,
          state.gridWidth,
          state.gridHeight,
          state.furniture
        );
        ctx.save();
        ctx.fillStyle = valid ? 'rgba(34, 197, 94, 0.28)' : 'rgba(239, 68, 68, 0.32)';
        ctx.strokeStyle = valid ? '#4ade80' : '#f87171';
        ctx.lineWidth = 2.5;
        roundRect(ctx, hoverTile.x * TILE_SIZE + 2, hoverTile.y * TILE_SIZE + 2, cat.w * TILE_SIZE - 4, cat.h * TILE_SIZE - 4, 6);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (toolMode === 'floor') {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(hoverTile.x * TILE_SIZE + 2, hoverTile.y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    } else if (toolMode === 'delete') {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2;
      ctx.fillRect(hoverTile.x * TILE_SIZE + 2, hoverTile.y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.strokeRect(hoverTile.x * TILE_SIZE + 2, hoverTile.y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    }
  }

  // 5. Floating particles
  const now = Date.now();
  for (const p of particles) {
    const progress = (now - p.createdAt) / p.duration;
    if (progress < 0 || progress > 1) continue;
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.font = 'bold 13px Cairo, sans-serif';
    ctx.fillStyle = p.color;
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 4;
    ctx.fillText(p.text, (p.x + 0.5) * TILE_SIZE, (p.y + 0.2) * TILE_SIZE - progress * 44);
    ctx.restore();
  }

  ctx.restore();
}
