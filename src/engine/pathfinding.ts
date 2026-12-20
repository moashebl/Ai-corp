import type { FurnitureItem, GridPoint } from '../types/game';

export function buildBlockedGrid(
  gridWidth: number,
  gridHeight: number,
  furniture: FurnitureItem[],
  ignoreFurnitureId?: string
): boolean[][] {
  const blocked: boolean[][] = Array.from({ length: gridHeight }, () =>
    Array.from({ length: gridWidth }, () => false)
  );
  for (const item of furniture) {
    if (item.id === ignoreFurnitureId) continue;
    for (let dy = 0; dy < item.h; dy++) {
      for (let dx = 0; dx < item.w; dx++) {
        const tx = item.x + dx;
        const ty = item.y + dy;
        if (tx >= 0 && tx < gridWidth && ty >= 0 && ty < gridHeight) {
          blocked[ty][tx] = true;
        }
      }
    }
  }
  return blocked;
}

export function canPlaceFurniture(
  x: number,
  y: number,
  w: number,
  h: number,
  gridWidth: number,
  gridHeight: number,
  furniture: FurnitureItem[]
): boolean {
  if (x < 0 || y < 0 || x + w > gridWidth || y + h > gridHeight) return false;
  const blocked = buildBlockedGrid(gridWidth, gridHeight, furniture);
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      if (blocked[y + dy][x + dx]) return false;
    }
  }
  return true;
}

export function getDeskSeatTile(
  desk: FurnitureItem,
  gridWidth: number,
  gridHeight: number,
  furniture: FurnitureItem[]
): GridPoint {
  const blocked = buildBlockedGrid(gridWidth, gridHeight, furniture);
  const candidates: GridPoint[] = [
    { x: desk.x, y: desk.y + desk.h },
    { x: desk.x + Math.min(1, desk.w - 1), y: desk.y + desk.h },
    { x: desk.x, y: desk.y - 1 },
    { x: desk.x - 1, y: desk.y },
    { x: desk.x + desk.w, y: desk.y },
  ];
  for (const c of candidates) {
    if (c.x >= 0 && c.x < gridWidth && c.y >= 0 && c.y < gridHeight && !blocked[c.y][c.x]) {
      return c;
    }
  }
  return {
    x: Math.max(0, Math.min(gridWidth - 1, desk.x)),
    y: Math.max(0, Math.min(gridHeight - 1, desk.y + desk.h)),
  };
}

export function getAdjacentWalkableTiles(
  item: FurnitureItem,
  gridWidth: number,
  gridHeight: number,
  furniture: FurnitureItem[]
): GridPoint[] {
  const blocked = buildBlockedGrid(gridWidth, gridHeight, furniture);
  const points: GridPoint[] = [];
  const seen = new Set<string>();

  const tryAdd = (x: number, y: number) => {
    const key = `${x},${y}`;
    if (seen.has(key)) return;
    seen.add(key);
    if (x >= 0 && x < gridWidth && y >= 0 && y < gridHeight && !blocked[y][x]) {
      points.push({ x, y });
    }
  };

  for (let dx = 0; dx < item.w; dx++) {
    tryAdd(item.x + dx, item.y - 1);
    tryAdd(item.x + dx, item.y + item.h);
  }
  for (let dy = 0; dy < item.h; dy++) {
    tryAdd(item.x - 1, item.y + dy);
    tryAdd(item.x + item.w, item.y + dy);
  }
  return points;
}

export function findRandomWalkableTile(
  gridWidth: number,
  gridHeight: number,
  furniture: FurnitureItem[]
): GridPoint {
  const blocked = buildBlockedGrid(gridWidth, gridHeight, furniture);
  const open: GridPoint[] = [];
  for (let y = 1; y < gridHeight - 1; y++) {
    for (let x = 1; x < gridWidth - 1; x++) {
      if (!blocked[y][x]) open.push({ x, y });
    }
  }
  if (open.length === 0) return { x: 1, y: 1 };
  return open[Math.floor(Math.random() * open.length)];
}

export function findPath(
  start: GridPoint,
  goal: GridPoint,
  gridWidth: number,
  gridHeight: number,
  furniture: FurnitureItem[]
): GridPoint[] {
  const sx = Math.max(0, Math.min(gridWidth - 1, Math.round(start.x)));
  const sy = Math.max(0, Math.min(gridHeight - 1, Math.round(start.y)));
  const gx = Math.max(0, Math.min(gridWidth - 1, Math.round(goal.x)));
  const gy = Math.max(0, Math.min(gridHeight - 1, Math.round(goal.y)));

  if (sx === gx && sy === gy) return [];

  const blocked = buildBlockedGrid(gridWidth, gridHeight, furniture);
  // Allow starting from or stepping into goal even if slightly overlapping
  blocked[sy][sx] = false;
  blocked[gy][gx] = false;

  const key = (x: number, y: number) => `${x},${y}`;
  const openSet: GridPoint[] = [{ x: sx, y: sy }];
  const cameFrom = new Map<string, GridPoint>();
  const gScore = new Map<string, number>([[key(sx, sy), 0]]);
  const fScore = new Map<string, number>([[key(sx, sy), Math.abs(gx - sx) + Math.abs(gy - sy)]]);
  const closed = new Set<string>();

  const dirs = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];

  let iterations = 0;
  while (openSet.length > 0 && iterations < 600) {
    iterations++;
    let bestIdx = 0;
    let bestF = fScore.get(key(openSet[0].x, openSet[0].y)) ?? Infinity;
    for (let i = 1; i < openSet.length; i++) {
      const f = fScore.get(key(openSet[i].x, openSet[i].y)) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        bestIdx = i;
      }
    }

    const current = openSet.splice(bestIdx, 1)[0];
    const cKey = key(current.x, current.y);
    if (current.x === gx && current.y === gy) {
      const path: GridPoint[] = [];
      let cur: GridPoint | undefined = current;
      while (cur && !(cur.x === sx && cur.y === sy)) {
        path.unshift(cur);
        cur = cameFrom.get(key(cur.x, cur.y));
      }
      return path;
    }

    closed.add(cKey);
    const curG = gScore.get(cKey) ?? Infinity;

    for (const d of dirs) {
      const nx = current.x + d.x;
      const ny = current.y + d.y;
      if (nx < 0 || nx >= gridWidth || ny < 0 || ny >= gridHeight) continue;
      if (blocked[ny][nx]) continue;
      const nKey = key(nx, ny);
      if (closed.has(nKey)) continue;

      const tentativeG = curG + 1;
      if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, current);
        gScore.set(nKey, tentativeG);
        fScore.set(nKey, tentativeG + Math.abs(gx - nx) + Math.abs(gy - ny));
        if (!openSet.some((p) => p.x === nx && p.y === ny)) {
          openSet.push({ x: nx, y: ny });
        }
      }
    }
  }

  return [{ x: gx, y: gy }];
}
