import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import type {
  FloatingParticle,
  FloorType,
  FurnitureType,
  OfficeState,
  ToolMode,
} from '../types/game';
import { renderOfficeScene, TILE_SIZE, WALL_HEIGHT } from '../engine/renderer';
import { t } from '../i18n/translations';

interface OfficeCanvasProps {
  stateRef: React.MutableRefObject<OfficeState>;
  particlesRef: React.MutableRefObject<FloatingParticle[]>;
  selectedCharacterId: string | null;
  toolMode: ToolMode;
  selectedFurniture: FurnitureType;
  selectedFloor: FloorType;
  onSelectCharacter: (id: string | null) => void;
  onPlaceFurniture: (tx: number, ty: number) => void;
  onPaintFloor: (tx: number, ty: number) => void;
  onDeleteFurnitureAt: (tx: number, ty: number) => void;
}

export const OfficeCanvas: React.FC<OfficeCanvasProps> = ({
  stateRef,
  particlesRef,
  selectedCharacterId,
  toolMode,
  selectedFurniture,
  onSelectCharacter,
  onPlaceFurniture,
  onPaintFloor,
  onDeleteFurnitureAt,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraRef = useRef({ x: 0, y: 8, zoom: 0.92 });
  const hoverTileRef = useRef<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{
    active: boolean;
    painting: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    camStartX: number;
    camStartY: number;
  }>({
    active: false,
    painting: false,
    moved: false,
    startX: 0,
    startY: 0,
    camStartX: 0,
    camStartY: 0,
  });

  const [zoomDisplay, setZoomDisplay] = useState(92);

  // Latest props in refs for rAF loop
  const propsRef = useRef({
    selectedCharacterId,
    toolMode,
    selectedFurniture,
  });
  propsRef.current = { selectedCharacterId, toolMode, selectedFurniture };

  // Convert client pointer to tile coordinate
  const screenToTile = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const cam = cameraRef.current;
    const st = stateRef.current;
    const worldW = st.gridWidth * TILE_SIZE;
    const worldH = st.gridHeight * TILE_SIZE;

    const wx = (sx - rect.width / 2 - cam.x) / cam.zoom + worldW / 2;
    const wy = (sy - rect.height / 2 - cam.y) / cam.zoom + worldH / 2 - WALL_HEIGHT / 2;

    return {
      tx: Math.floor(wx / TILE_SIZE),
      ty: Math.floor(wy / TILE_SIZE),
      fx: wx / TILE_SIZE,
      fy: wy / TILE_SIZE,
    };
  };

  // Auto-fit zoom on initial mount
  useEffect(() => {
    const fitCamera = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const st = stateRef.current;
      const worldW = st.gridWidth * TILE_SIZE + 80;
      const worldH = st.gridHeight * TILE_SIZE + WALL_HEIGHT + 130;
      const zoomX = canvas.clientWidth / worldW;
      const zoomY = canvas.clientHeight / worldH;
      const best = Math.max(0.5, Math.min(1.15, Math.min(zoomX, zoomY)));
      cameraRef.current = { x: 0, y: 12, zoom: best };
      setZoomDisplay(Math.round(best * 100));
    };
    fitCamera();
    window.addEventListener('resize', fitCamera);
    return () => window.removeEventListener('resize', fitCamera);
  }, [stateRef]);

  // 60fps canvas render loop
  useEffect(() => {
    let rafId = 0;
    const render = (time: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = window.devicePixelRatio || 1;
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          renderOfficeScene(ctx, w, h, {
            state: stateRef.current,
            time,
            camera: cameraRef.current,
            selectedCharacterId: propsRef.current.selectedCharacterId,
            toolMode: propsRef.current.toolMode,
            selectedFurniture: propsRef.current.selectedFurniture,
            hoverTile: hoverTileRef.current,
            particles: particlesRef.current,
          });
        }
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [stateRef, particlesRef]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.button !== 1) return;
    const pos = screenToTile(e.clientX, e.clientY);
    if (toolMode === 'floor' && e.button === 0 && pos) {
      dragRef.current = {
        active: true,
        painting: true,
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
        camStartX: cameraRef.current.x,
        camStartY: cameraRef.current.y,
      };
      onPaintFloor(pos.tx, pos.ty);
      return;
    }

    dragRef.current = {
      active: true,
      painting: false,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      camStartX: cameraRef.current.x,
      camStartY: cameraRef.current.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pos = screenToTile(e.clientX, e.clientY);
    hoverTileRef.current = pos ? { x: pos.tx, y: pos.ty } : null;

    if (!dragRef.current.active) return;

    if (dragRef.current.painting && pos) {
      onPaintFloor(pos.tx, pos.ty);
      return;
    }

    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 5) {
      dragRef.current.moved = true;
    }
    if (dragRef.current.moved) {
      cameraRef.current.x = dragRef.current.camStartX + dx;
      cameraRef.current.y = dragRef.current.camStartY + dy;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasMoved = dragRef.current.moved;
    const wasPainting = dragRef.current.painting;
    dragRef.current.active = false;
    dragRef.current.painting = false;

    if (wasMoved || wasPainting) return;
    const pos = screenToTile(e.clientX, e.clientY);
    if (!pos) return;

    if (toolMode === 'build') {
      onPlaceFurniture(pos.tx, pos.ty);
    } else if (toolMode === 'delete') {
      onDeleteFurnitureAt(pos.tx, pos.ty);
    } else if (toolMode === 'select') {
      // Hit test characters (closest within 0.85 tiles)
      const chars = stateRef.current.characters;
      let hitId: string | null = null;
      let bestDist = 0.88;
      for (const ch of chars) {
        const dist = Math.hypot(ch.x + 0.5 - pos.fx, ch.y + 0.45 - pos.fy);
        if (dist < bestDist) {
          bestDist = dist;
          hitId = ch.id;
        }
      }
      onSelectCharacter(hitId);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.09 : 0.92;
    const nextZoom = Math.max(0.45, Math.min(1.85, cameraRef.current.zoom * factor));
    cameraRef.current.zoom = nextZoom;
    setZoomDisplay(Math.round(nextZoom * 100));
  };

  const adjustZoom = (delta: number) => {
    const nextZoom = Math.max(0.45, Math.min(1.85, cameraRef.current.zoom + delta));
    cameraRef.current.zoom = nextZoom;
    setZoomDisplay(Math.round(nextZoom * 100));
  };

  const resetCamera = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const st = stateRef.current;
    const worldW = st.gridWidth * TILE_SIZE + 80;
    const worldH = st.gridHeight * TILE_SIZE + WALL_HEIGHT + 130;
    const best = Math.max(0.5, Math.min(1.15, Math.min(canvas.clientWidth / worldW, canvas.clientHeight / worldH)));
    cameraRef.current = { x: 0, y: 12, zoom: best };
    setZoomDisplay(Math.round(best * 100));
  };

  const lang = stateRef.current.language;
  const hintKey =
    toolMode === 'build'
      ? 'buildHint'
      : toolMode === 'floor'
        ? 'floorHint'
        : toolMode === 'delete'
          ? 'deleteHint'
          : 'selectHint';

  return (
    <div className="relative w-full h-full select-none overflow-hidden">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          hoverTileRef.current = null;
          dragRef.current.active = false;
        }}
        onWheel={handleWheel}
        className={`w-full h-full block touch-none ${
          toolMode === 'select'
            ? 'cursor-grab active:cursor-grabbing'
            : toolMode === 'delete'
              ? 'cursor-crosshair'
              : 'cursor-cell'
        }`}
      />

      {/* Zoom Controls */}
      <div className="absolute bottom-4 start-4 flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md border border-slate-700/70 rounded-xl p-1.5 shadow-xl z-20">
        <button
          onClick={() => adjustZoom(-0.12)}
          title={t(lang, 'zoomOut')}
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="text-xs font-mono-code text-slate-300 w-10 text-center">{zoomDisplay}%</span>
        <button
          onClick={() => adjustZoom(0.12)}
          title={t(lang, 'zoomIn')}
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <div className="w-px h-4 bg-slate-700 mx-0.5" />
        <button
          onClick={resetCamera}
          title={t(lang, 'resetView')}
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* Mode Hint Pill */}
      <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-10 hidden md:block">
        <div className="bg-slate-900/75 backdrop-blur-md border border-slate-700/60 text-slate-300 text-xs px-3.5 py-1.5 rounded-full shadow-lg">
          {t(lang, hintKey)}
        </div>
      </div>
    </div>
  );
};
