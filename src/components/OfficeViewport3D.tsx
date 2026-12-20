import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Compass, Eye, Gamepad2, Maximize2, Video, ZoomIn, ZoomOut } from 'lucide-react';
import type {
  FloatingParticle,
  FloorType,
  FurnitureType,
  OfficeState,
  ToolMode,
} from '../types/game';
import { FURNITURE_CATALOG } from '../data/presets';
import { buildBlockedGrid, canPlaceFurniture } from '../engine/pathfinding';
import {
  animateCharacterRig3D,
  buildCharacterRig3D,
  disposeObject3D,
  getAppearanceKey,
  type CharacterRig3D,
} from '../engine3d/character3d';
import {
  buildFurnitureMesh3D,
  buildOfficeEnvironment3D,
  CELL_SIZE,
  createCompanySignTexture,
  getFloorMaterial,
  getFurnitureSeatAnchors,
  setDeskMonitorsActive,
  tileToWorld,
  worldToTile,
  type FurnitureMeshHandle,
} from '../engine3d/office3d';
import { t } from '../i18n/translations';

interface OfficeViewport3DProps {
  stateRef: React.MutableRefObject<OfficeState>;
  particlesRef: React.MutableRefObject<FloatingParticle[]>;
  selectedCharacterId: string | null;
  toolMode: ToolMode;
  selectedFurniture: FurnitureType;
  selectedFloor: FloorType;
  onSelectCharacter: (id: string | null) => void;
  onCommandMoveToTile: (charId: string, tx: number, ty: number) => void;
  onCommandInteractFurniture: (charId: string, furnitureId: string) => void;
  onPlaceFurniture: (tx: number, ty: number) => void;
  onPaintFloor: (tx: number, ty: number) => void;
  onDeleteFurnitureAt: (tx: number, ty: number) => void;
}

interface ScreenLabel {
  id: string;
  name: string;
  isFounder: boolean;
  isSelected: boolean;
  isWorking: boolean;
  speech?: string;
  x: number;
  y: number;
  visible: boolean;
}

interface ScreenParticle {
  id: string;
  text: string;
  color: string;
  x: number;
  y: number;
  opacity: number;
}

export const OfficeViewport3D: React.FC<OfficeViewport3DProps> = ({
  stateRef,
  particlesRef,
  selectedCharacterId,
  toolMode,
  selectedFurniture,
  onSelectCharacter,
  onCommandMoveToTile,
  onCommandInteractFurniture,
  onPlaceFurniture,
  onPaintFloor,
  onDeleteFurnitureAt,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const keysPressedRef = useRef<Set<string>>(new Set());

  const [followCam, setFollowCam] = useState(false);
  const followCamRef = useRef(false);
  followCamRef.current = followCam;

  const [labels, setLabels] = useState<ScreenLabel[]>([]);
  const [screenParticles, setScreenParticles] = useState<ScreenParticle[]>([]);

  // Latest props & callbacks in refs for animation loop
  const propsRef = useRef({
    selectedCharacterId,
    toolMode,
    selectedFurniture,
    onSelectCharacter,
    onCommandMoveToTile,
    onCommandInteractFurniture,
    onPlaceFurniture,
    onPaintFloor,
    onDeleteFurnitureAt,
  });
  propsRef.current = {
    selectedCharacterId,
    toolMode,
    selectedFurniture,
    onSelectCharacter,
    onCommandMoveToTile,
    onCommandInteractFurniture,
    onPlaceFurniture,
    onPaintFloor,
    onDeleteFurnitureAt,
  };

  // Click destination ring state
  const moveMarkerRef = useRef<{ mesh: THREE.Mesh; expiresAt: number } | null>(null);

  // WASD / Arrow Keys listener for direct character control!
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        keysPressedRef.current.add(k);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.key.toLowerCase());
    };
    const onBlur = () => keysPressedRef.current.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Main Three.js Scene lifecycle
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const st = stateRef.current;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#080f22');
    scene.fog = new THREE.Fog('#0a1329', 46, 98);

    const camera = new THREE.PerspectiveCamera(
      44,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      140
    );
    camera.position.set(0, 19.5, 24.5);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.45;
    controls.minPolarAngle = 0.22;
    controls.minDistance = 7;
    controls.maxDistance = 42;
    controls.target.set(0, 0.5, 0.5);
    controls.update();
    controlsRef.current = controls;

    // === LIGHTING ===
    const hemi = new THREE.HemisphereLight('#e0f2fe', '#1e293b', 0.9);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff8eb', 1.38);
    sun.position.set(14, 24, 16);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 65;
    const d = 22;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 0.48);
    rimLight.position.set(-14, 12, -16);
    scene.add(rimLight);

    // Subtle interior office ceiling warmth
    const point1 = new THREE.PointLight('#fef3c7', 0.55, 22);
    point1.position.set(-6, 4.5, 1);
    const point2 = new THREE.PointLight('#e0f2fe', 0.5, 22);
    point2.position.set(7, 4.5, -2);
    scene.add(point1, point2);

    // === ENVIRONMENT (Walls, Windows, Skyline, Sign) ===
    const env = buildOfficeEnvironment3D(st.gridWidth, st.gridHeight, st.companyName);
    scene.add(env.group);
    let lastCompanyName = st.companyName;

    // === FLOOR TILES ===
    const floorGroup = new THREE.Group();
    scene.add(floorGroup);
    const tileGeo = new THREE.BoxGeometry(CELL_SIZE - 0.015, 0.08, CELL_SIZE - 0.015);
    const floorMeshes: THREE.Mesh[][] = [];
    const floorTypeCache: FloorType[][] = [];

    for (let ty = 0; ty < st.gridHeight; ty++) {
      floorMeshes[ty] = [];
      floorTypeCache[ty] = [];
      for (let tx = 0; tx < st.gridWidth; tx++) {
        const ft = st.floors[ty]?.[tx] ?? 'wood';
        const mesh = new THREE.Mesh(tileGeo, getFloorMaterial(ft));
        const wp = tileToWorld(tx, ty, st.gridWidth, st.gridHeight);
        mesh.position.set(wp.x, -0.04, wp.z);
        mesh.receiveShadow = true;
        mesh.userData = { isFloor: true, tx, ty };
        floorGroup.add(mesh);
        floorMeshes[ty][tx] = mesh;
        floorTypeCache[ty][tx] = ft;
      }
    }

    // Build mode grid helper
    const gridHelper = new THREE.GridHelper(
      Math.max(st.gridWidth, st.gridHeight) * CELL_SIZE,
      Math.max(st.gridWidth, st.gridHeight),
      '#38bdf8',
      '#334155'
    );
    gridHelper.position.y = 0.015;
    gridHelper.visible = false;
    scene.add(gridHelper);

    // Build mode ghost preview mesh
    const ghostMat = new THREE.MeshBasicMaterial({
      color: '#4ade80',
      transparent: true,
      opacity: 0.35,
    });
    const ghostMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.9, 1), ghostMat);
    ghostMesh.visible = false;
    scene.add(ghostMesh);

    // Click-to-Move glowing floor destination ring
    const markerGeo = new THREE.RingGeometry(0.25, 0.44, 28);
    markerGeo.rotateX(-Math.PI / 2);
    const markerMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const markerMesh = new THREE.Mesh(markerGeo, markerMat);
    markerMesh.position.y = 0.04;
    markerMesh.visible = false;
    scene.add(markerMesh);
    moveMarkerRef.current = { mesh: markerMesh, expiresAt: 0 };

    // Invisible ground plane for clean raycasting
    const rayPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    // Dynamic registries
    const furnitureGroup = new THREE.Group();
    scene.add(furnitureGroup);
    const furnitureHandles = new Map<string, FurnitureMeshHandle>();

    const charactersGroup = new THREE.Group();
    scene.add(charactersGroup);
    const charRigs = new Map<string, CharacterRig3D>();

    // Pointer interaction state
    let pointerDownPos = { x: 0, y: 0 };
    let isPaintingFloor = false;

    const getRayHitTile = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hitPt = new THREE.Vector3();
      if (!raycaster.ray.intersectPlane(rayPlane, hitPt)) return null;
      const cur = stateRef.current;
      return {
        ...worldToTile(hitPt.x, hitPt.z, cur.gridWidth, cur.gridHeight),
        wx: hitPt.x,
        wz: hitPt.z,
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      if (propsRef.current.toolMode === 'floor') {
        isPaintingFloor = true;
        controls.enabled = false;
        const hit = getRayHitTile(e.clientX, e.clientY);
        if (hit) propsRef.current.onPaintFloor(hit.tx, hit.ty);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = getRayHitTile(e.clientX, e.clientY);
      const mode = propsRef.current.toolMode;
      const cur = stateRef.current;

      if (isPaintingFloor && mode === 'floor' && hit) {
        propsRef.current.onPaintFloor(hit.tx, hit.ty);
      }

      if (hit && hit.tx >= 0 && hit.tx < cur.gridWidth && hit.ty >= 0 && hit.ty < cur.gridHeight) {
        if (mode === 'build') {
          const cat = FURNITURE_CATALOG.find((f) => f.type === propsRef.current.selectedFurniture);
          if (cat) {
            const valid = canPlaceFurniture(
              hit.tx,
              hit.ty,
              cat.w,
              cat.h,
              cur.gridWidth,
              cur.gridHeight,
              cur.furniture
            );
            ghostMesh.visible = true;
            ghostMesh.scale.set(cat.w * CELL_SIZE - 0.1, 0.9, cat.h * CELL_SIZE - 0.1);
            const cx = (hit.tx + cat.w / 2 - cur.gridWidth / 2) * CELL_SIZE;
            const cz = (hit.ty + cat.h / 2 - cur.gridHeight / 2) * CELL_SIZE;
            ghostMesh.position.set(cx, 0.45, cz);
            ghostMat.color.set(valid ? '#4ade80' : '#f87171');
          }
        } else if (mode === 'floor' || mode === 'delete') {
          ghostMesh.visible = true;
          ghostMesh.scale.set(CELL_SIZE - 0.08, 0.12, CELL_SIZE - 0.08);
          const wp = tileToWorld(hit.tx, hit.ty, cur.gridWidth, cur.gridHeight);
          ghostMesh.position.set(wp.x, 0.08, wp.z);
          ghostMat.color.set(mode === 'delete' ? '#f87171' : '#a78bfa');
        } else {
          ghostMesh.visible = false;
        }
      } else {
        ghostMesh.visible = false;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (isPaintingFloor) {
        isPaintingFloor = false;
        controls.enabled = true;
        return;
      }
      if (e.button !== 0) return;

      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 6) return; // User orbited/dragged camera

      const mode = propsRef.current.toolMode;
      const cur = stateRef.current;
      const hit = getRayHitTile(e.clientX, e.clientY);

      if (mode === 'build' && hit) {
        propsRef.current.onPlaceFurniture(hit.tx, hit.ty);
        return;
      }
      if (mode === 'delete' && hit) {
        propsRef.current.onDeleteFurnitureAt(hit.tx, hit.ty);
        return;
      }
      if (mode !== 'select') return;

      // Raycast characters first!
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const charIntersects = raycaster.intersectObjects(charactersGroup.children, true);
      if (charIntersects.length > 0) {
        let obj: THREE.Object3D | null = charIntersects[0].object;
        while (obj && !obj.userData.characterId) {
          obj = obj.parent;
        }
        if (obj?.userData.characterId) {
          propsRef.current.onSelectCharacter(obj.userData.characterId);
          return;
        }
      }

      // If a character is currently selected:
      // 1) Clicking a furniture item makes them walk & interact (sit at desk, coffee, sofa, meeting)
      const selId = propsRef.current.selectedCharacterId;
      if (selId) {
        const furnIntersects = raycaster.intersectObjects(furnitureGroup.children, true);
        if (furnIntersects.length > 0) {
          let fObj: THREE.Object3D | null = furnIntersects[0].object;
          while (fObj && !fObj.userData.furnitureId) {
            fObj = fObj.parent;
          }
          if (fObj?.userData.furnitureId) {
            propsRef.current.onCommandInteractFurniture(selId, fObj.userData.furnitureId);
            if (hit && moveMarkerRef.current) {
              moveMarkerRef.current.mesh.position.set(hit.wx, 0.04, hit.wz);
              moveMarkerRef.current.mesh.visible = true;
              moveMarkerRef.current.expiresAt = Date.now() + 900;
            }
            return;
          }
        }

        // 2) Clicking open floor walks the selected character directly there!
        if (hit && hit.tx >= 0 && hit.tx < cur.gridWidth && hit.ty >= 0 && hit.ty < cur.gridHeight) {
          propsRef.current.onCommandMoveToTile(selId, hit.tx, hit.ty);
          if (moveMarkerRef.current) {
            const wp = tileToWorld(hit.tx, hit.ty, cur.gridWidth, cur.gridHeight);
            moveMarkerRef.current.mesh.position.set(wp.x, 0.04, wp.z);
            moveMarkerRef.current.mesh.visible = true;
            moveMarkerRef.current.expiresAt = Date.now() + 950;
          }
          return;
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    // === 60FPS ANIMATION & SYNC LOOP ===
    let rafId = 0;
    let lastNow = performance.now();
    let labelTick = 0;
    const tempVec = new THREE.Vector3();

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      const timeSec = now * 0.001;
      const cur = stateRef.current;

      // Update grid helper visibility
      gridHelper.visible = propsRef.current.toolMode !== 'select';

      // Sync company sign text if renamed
      if (cur.companyName !== lastCompanyName) {
        lastCompanyName = cur.companyName;
        const m = env.signMesh.material as THREE.MeshStandardMaterial;
        m.map?.dispose();
        m.map = createCompanySignTexture(cur.companyName);
        m.needsUpdate = true;
      }

      // Sync floor tiles
      for (let ty = 0; ty < cur.gridHeight; ty++) {
        for (let tx = 0; tx < cur.gridWidth; tx++) {
          const ft = cur.floors[ty]?.[tx] ?? 'wood';
          if (floorTypeCache[ty]?.[tx] !== ft) {
            floorTypeCache[ty][tx] = ft;
            floorMeshes[ty][tx].material = getFloorMaterial(ft);
          }
        }
      }

      // Sync furniture meshes
      const existingFurnIds = new Set(cur.furniture.map((f) => f.id));
      for (const [fid, handle] of furnitureHandles.entries()) {
        if (!existingFurnIds.has(fid)) {
          furnitureGroup.remove(handle.group);
          disposeObject3D(handle.group);
          furnitureHandles.delete(fid);
        }
      }
      const workingDeskIds = new Set(
        cur.characters.filter((c) => c.state === 'working' && c.deskId).map((c) => c.deskId!)
      );
      for (const item of cur.furniture) {
        let handle = furnitureHandles.get(item.id);
        if (!handle) {
          handle = buildFurnitureMesh3D(item, cur.gridWidth, cur.gridHeight);
          furnitureGroup.add(handle.group);
          furnitureHandles.set(item.id, handle);
        }
        if (item.type === 'desk' || item.type === 'exec_desk') {
          setDeskMonitorsActive(handle, workingDeskIds.has(item.id));
        }
        if (handle.holoMesh) {
          handle.holoMesh.rotation.y = timeSec * 1.1;
          handle.holoMesh.rotation.x = Math.sin(timeSec * 0.8) * 0.25;
          handle.holoMesh.position.y = 1.24 + Math.sin(timeSec * 2.5) * 0.05;
        }
        if (handle.steamMeshes && handle.steamMeshes.length > 0) {
          handle.steamMeshes.forEach((puff, idx) => {
            const cycle = (timeSec * 0.75 + idx * 0.33) % 1;
            puff.position.y = 1.54 + cycle * 0.48;
            puff.position.x = -0.2 + Math.sin(timeSec * 2 + idx) * 0.06;
            const s = 0.65 + cycle * 0.85;
            puff.scale.set(s, s, s);
            (puff.material as THREE.MeshBasicMaterial).opacity = (1 - cycle) * 0.4;
          });
        }
        if (handle.ledMeshes.length > 0) {
          handle.ledMeshes.forEach((led, idx) => {
            const on = Math.floor(timeSec * 3.5 + idx) % 2 === 0;
            led.visible = on;
          });
        }
      }

      // Blink skyscraper rooftop aviation beacons!
      if (env.beacons.length > 0) {
        const beaconOn = Math.sin(timeSec * 2.8) > 0;
        env.beacons.forEach((b, i) => {
          b.visible = i % 2 === 0 ? beaconOn : !beaconOn;
        });
      }

      // === DIRECT WASD / ARROW KEYS MOVEMENT ===
      const keys = keysPressedRef.current;
      let moveX = 0;
      let moveZ = 0;
      if (keys.has('w') || keys.has('arrowup')) moveZ -= 1;
      if (keys.has('s') || keys.has('arrowdown')) moveZ += 1;
      if (keys.has('a') || keys.has('arrowleft')) moveX -= 1;
      if (keys.has('d') || keys.has('arrowright')) moveX += 1;

      if (moveX !== 0 || moveZ !== 0) {
        const targetCharId = propsRef.current.selectedCharacterId || cur.characters[0]?.id;
        const ctrlChar = cur.characters.find((c) => c.id === targetCharId);
        if (ctrlChar && ctrlChar.state !== 'working') {
          // Move relative to current camera horizontal facing!
          const forward = new THREE.Vector3();
          camera.getWorldDirection(forward);
          forward.y = 0;
          forward.normalize();
          const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

          const dir = new THREE.Vector3()
            .addScaledVector(forward, -moveZ)
            .addScaledVector(right, moveX);
          if (dir.lengthSq() > 0.001) {
            dir.normalize();
            const speedTiles = 4.2;
            const nextX = Math.max(0.2, Math.min(cur.gridWidth - 1.2, ctrlChar.x + dir.x * speedTiles * dt));
            const nextY = Math.max(0.2, Math.min(cur.gridHeight - 1.2, ctrlChar.y + dir.z * speedTiles * dt));

            const blocked = buildBlockedGrid(cur.gridWidth, cur.gridHeight, cur.furniture);
            const rtx = Math.round(nextX);
            const rty = Math.round(nextY);
            if (!blocked[rty]?.[rtx]) {
              ctrlChar.x = nextX;
              ctrlChar.y = nextY;
            } else if (!blocked[Math.round(ctrlChar.y)]?.[rtx]) {
              ctrlChar.x = nextX;
            } else if (!blocked[rty]?.[Math.round(ctrlChar.x)]) {
              ctrlChar.y = nextY;
            }
            ctrlChar.path = [];
            ctrlChar.seatFurnitureId = null;
            ctrlChar.yaw = Math.atan2(dir.x, dir.z);
            ctrlChar.state = 'walking';
            ctrlChar.manualControl = true;
            ctrlChar.idleUntil = Date.now() + 9000;
          }
        }
      } else {
        // Release manualControl flag when keys stop
        for (const ch of cur.characters) {
          if (ch.manualControl) {
            ch.manualControl = false;
            if (ch.state === 'walking' && ch.path.length === 0) {
              ch.state = 'idle';
            }
          }
        }
      }

      // Sync & animate 3D characters
      const existingCharIds = new Set(cur.characters.map((c) => c.id));
      for (const [cid, rig] of charRigs.entries()) {
        if (!existingCharIds.has(cid)) {
          charactersGroup.remove(rig.root);
          disposeObject3D(rig.root);
          charRigs.delete(cid);
        }
      }

      for (const ch of cur.characters) {
        const appKey = getAppearanceKey(ch.appearance, ch.isFounder);
        let rig = charRigs.get(ch.id);
        if (!rig || rig.appearanceKey !== appKey) {
          if (rig) {
            charactersGroup.remove(rig.root);
            disposeObject3D(rig.root);
          }
          rig = buildCharacterRig3D(ch.appearance, ch.isFounder);
          rig.root.userData = { characterId: ch.id };
          charactersGroup.add(rig.root);
          charRigs.set(ch.id, rig);
        }

        const isMoving = ch.path.length > 0 || Boolean(ch.manualControl);
        let wp = tileToWorld(ch.x, ch.y, cur.gridWidth, cur.gridHeight);
        let targetYaw = ch.yaw ?? 0;

        // === EXACT CHAIR / SOFA / MEETING SEAT ANCHOR SNAPPING ===
        // Guarantees characters NEVER sit in mid-air or beside a chair!
        if (!isMoving && (ch.state === 'sitting' || ch.state === 'working' || ch.state === 'meeting')) {
          const furnId =
            ch.state === 'meeting'
              ? cur.furniture.find((f) => f.type === 'meeting_table')?.id
              : ch.seatFurnitureId || ch.deskId;
          const seatFurn = furnId ? cur.furniture.find((f) => f.id === furnId) : null;
          if (seatFurn) {
            const anchors = getFurnitureSeatAnchors(seatFurn, cur.gridWidth, cur.gridHeight);
            const anchor = anchors[(ch.seatIndex ?? 0) % Math.max(1, anchors.length)];
            if (anchor) {
              wp = { x: anchor.worldX, z: anchor.worldZ };
              targetYaw = anchor.yaw;
              // Keep tile coordinates smoothly synced with exact chair seat!
              ch.x = anchor.tileX;
              ch.y = anchor.tileY;
              ch.yaw = anchor.yaw;
            }
          }
        }

        // Smooth position lerp so sitting onto a chair looks crisp and natural
        rig.root.position.x += (wp.x - rig.root.position.x) * Math.min(1, dt * 16);
        rig.root.position.z += (wp.z - rig.root.position.z) * Math.min(1, dt * 16);
        rig.root.position.y = 0;

        // Shortest angular interpolation
        let diff = targetYaw - rig.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        rig.root.rotation.y += diff * Math.min(1, dt * 12);

        animateCharacterRig3D(
          rig,
          ch.state,
          isMoving,
          ch.id === propsRef.current.selectedCharacterId,
          timeSec,
          dt
        );
      }

      // Animate click-to-move destination marker
      if (moveMarkerRef.current && moveMarkerRef.current.mesh.visible) {
        const rem = moveMarkerRef.current.expiresAt - Date.now();
        if (rem <= 0) {
          moveMarkerRef.current.mesh.visible = false;
        } else {
          const p = 1 - rem / 950;
          const s = 0.7 + p * 0.9;
          moveMarkerRef.current.mesh.scale.set(s, s, 1);
          (moveMarkerRef.current.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - p;
        }
      }

      // Follow camera smoothly if enabled
      if (followCamRef.current && propsRef.current.selectedCharacterId) {
        const sel = cur.characters.find((c) => c.id === propsRef.current.selectedCharacterId);
        if (sel) {
          const wp = tileToWorld(sel.x, sel.y, cur.gridWidth, cur.gridHeight);
          controls.target.lerp(new THREE.Vector3(wp.x, 0.9, wp.z), Math.min(1, dt * 6));
        }
      }

      controls.update();
      renderer.render(scene, camera);

      // Update projected 2D HTML name tags & speech bubbles ~20fps for crisp text with minimal React churn
      labelTick++;
      if (labelTick % 3 === 0) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        const nowMs = Date.now();

        const nextLabels: ScreenLabel[] = cur.characters.map((ch) => {
          const wp = tileToWorld(ch.x, ch.y, cur.gridWidth, cur.gridHeight);
          tempVec.set(wp.x, 1.92, wp.z);
          tempVec.project(camera);
          const visible = tempVec.z < 1 && tempVec.z > -1;
          const speechActive =
            ch.speechBubble && (!ch.speechExpiresAt || ch.speechExpiresAt > nowMs)
              ? ch.speechBubble
              : undefined;
          return {
            id: ch.id,
            name: ch.name,
            isFounder: ch.isFounder,
            isSelected: ch.id === propsRef.current.selectedCharacterId,
            isWorking: ch.state === 'working',
            speech: speechActive,
            x: (tempVec.x * 0.5 + 0.5) * w,
            y: (-tempVec.y * 0.5 + 0.5) * h,
            visible,
          };
        });
        setLabels(nextLabels);

        const nextParticles: ScreenParticle[] = [];
        for (const p of particlesRef.current) {
          const progress = (nowMs - p.createdAt) / p.duration;
          if (progress < 0 || progress > 1) continue;
          const wp = tileToWorld(p.x, p.y, cur.gridWidth, cur.gridHeight);
          tempVec.set(wp.x, 1.8 + progress * 1.4, wp.z);
          tempVec.project(camera);
          nextParticles.push({
            id: p.id,
            text: p.text,
            color: p.color,
            x: (tempVec.x * 0.5 + 0.5) * w,
            y: (-tempVec.y * 0.5 + 0.5) * h,
            opacity: 1 - progress,
          });
        }
        setScreenParticles(nextParticles);
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [stateRef, particlesRef]);

  const setCameraPreset = (preset: 'iso' | 'top' | 'reset') => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    setFollowCam(false);
    if (preset === 'top') {
      cam.position.set(0, 30, 5);
      ctrl.target.set(0, 0, 0);
    } else {
      cam.position.set(0, 19.5, 24.5);
      ctrl.target.set(0, 0.5, 0.5);
    }
    ctrl.update();
  };

  const zoomCamera = (factor: number) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const dir = new THREE.Vector3().subVectors(cam.position, ctrl.target);
    const nextLen = Math.max(7, Math.min(42, dir.length() * factor));
    dir.setLength(nextLen);
    cam.position.copy(ctrl.target).add(dir);
    ctrl.update();
  };

  const lang = stateRef.current.language;
  const hintKey =
    toolMode === 'build'
      ? 'buildHint'
      : toolMode === 'floor'
        ? 'floorHint'
        : toolMode === 'delete'
          ? 'deleteHint'
          : selectedCharacterId
            ? 'wasdHint'
            : 'selectHint';

  return (
    <div className="relative w-full h-full select-none overflow-hidden bg-[#080d1a]">
      {/* WebGL 3D Canvas Host */}
      <div
        ref={containerRef}
        className={`w-full h-full ${
          toolMode === 'select' ? 'cursor-pointer' : toolMode === 'delete' ? 'cursor-crosshair' : 'cursor-cell'
        }`}
      />

      {/* Projected 3D Character Name Pills & Speech Bubbles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {labels.map(
          (lb) =>
            lb.visible && (
              <div
                key={lb.id}
                style={{
                  transform: `translate(-50%, -100%) translate(${lb.x}px, ${lb.y}px)`,
                }}
                className="absolute top-0 left-0 flex flex-col items-center gap-1"
              >
                {/* Speech / Working Bubble */}
                {(lb.isWorking || lb.speech) && (
                  <div className="bg-white text-slate-950 text-[11px] font-bold px-2.5 py-1 rounded-xl shadow-xl border border-slate-200 whitespace-nowrap max-w-[200px] truncate">
                    {lb.isWorking ? '💻 AI...' : lb.speech}
                  </div>
                )}

                {/* Name Pill */}
                <div
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold shadow-lg border backdrop-blur-md whitespace-nowrap ${
                    lb.isSelected
                      ? 'bg-sky-500 text-slate-950 border-sky-200 scale-105'
                      : 'bg-slate-950/80 text-white border-slate-700/80'
                  }`}
                >
                  {lb.isFounder ? '👑 ' : ''}
                  {lb.name}
                </div>
              </div>
            )
        )}

        {/* Floating XP / Coin Particles */}
        {screenParticles.map((sp) => (
          <div
            key={sp.id}
            style={{
              transform: `translate(-50%, -50%) translate(${sp.x}px, ${sp.y}px)`,
              opacity: sp.opacity,
              color: sp.color,
            }}
            className="absolute top-0 left-0 text-xs font-extrabold drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] whitespace-nowrap"
          >
            {sp.text}
          </div>
        ))}
      </div>

      {/* Top Mode / Controls Hint Pill */}
      <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 hidden md:block max-w-[90vw]">
        <div className="bg-slate-900/80 backdrop-blur-md border border-slate-700/70 text-slate-200 text-xs px-3.5 py-1.5 rounded-full shadow-lg flex items-center gap-2 whitespace-nowrap">
          {selectedCharacterId && toolMode === 'select' && (
            <Gamepad2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          )}
          <span>{t(lang, hintKey)}</span>
        </div>
      </div>

      {/* 3D Camera Controls Dock (Bottom Start) */}
      <div className="absolute bottom-4 start-4 flex items-center gap-1 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-1.5 shadow-xl z-20">
        <button
          onClick={() => setCameraPreset('iso')}
          title={t(lang, 'camIso')}
          className="px-2 py-1.5 rounded-lg text-[11px] font-bold text-slate-200 hover:bg-slate-800 flex items-center gap-1 transition cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5 text-sky-400" />
          <span className="hidden sm:inline">{t(lang, 'camIso')}</span>
        </button>

        <button
          onClick={() => setCameraPreset('top')}
          title={t(lang, 'camTop')}
          className="px-2 py-1.5 rounded-lg text-[11px] font-bold text-slate-200 hover:bg-slate-800 flex items-center gap-1 transition cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-purple-400" />
          <span className="hidden sm:inline">{t(lang, 'camTop')}</span>
        </button>

        {selectedCharacterId && (
          <button
            onClick={() => setFollowCam((f) => !f)}
            className={`px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition cursor-pointer ${
              followCam
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {followCam ? t(lang, 'followingCam') : t(lang, 'followCam')}
            </span>
          </button>
        )}

        <div className="w-px h-4 bg-slate-700 mx-0.5" />

        <button
          onClick={() => zoomCamera(1.18)}
          title={t(lang, 'zoomOut')}
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={() => zoomCamera(0.84)}
          title={t(lang, 'zoomIn')}
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={() => setCameraPreset('reset')}
          title={t(lang, 'resetView')}
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
