import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { CharacterAppearance } from '../types/game';
import {
  animateCharacterRig3D,
  buildCharacterRig3D,
  disposeObject3D,
  type CharacterRig3D,
} from '../engine3d/character3d';

interface CharacterPreview3DProps {
  appearance: CharacterAppearance;
  isFounder?: boolean;
  size?: number;
  interactive?: boolean;
  walkPreview?: boolean;
}

export const CharacterPreview3D: React.FC<CharacterPreview3DProps> = ({
  appearance,
  isFounder = false,
  size = 210,
  interactive = true,
  walkPreview = false,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<CharacterRig3D | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rotYRef = useRef(0.35);
  const dragRef = useRef({ active: false, lastX: 0 });
  const walkPreviewRef = useRef(walkPreview);
  walkPreviewRef.current = walkPreview;

  // Init lightweight Three.js studio preview
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    camera.position.set(0, 1.25, 3.1);
    camera.lookAt(0, 0.92, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight('#f0f9ff', '#1e293b', 1.0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff7ed', 1.45);
    keyLight.position.set(2.5, 4, 3.5);
    scene.add(keyLight);

    const rim = new THREE.DirectionalLight('#38bdf8', 0.8);
    rim.position.set(-3, 2.5, -2.5);
    scene.add(rim);

    // Sleek studio turntable pedestal
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.7, 0.1, 28),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.45 })
    );
    pedestal.position.y = -0.05;
    scene.add(pedestal);

    const glowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.67, 32),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide })
    );
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.y = 0.005;
    scene.add(glowRing);

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const rig = rigRef.current;
      if (rig) {
        if (!dragRef.current.active) {
          rotYRef.current += dt * (interactive ? 0.45 : 0.6);
        }
        rig.root.rotation.y = rotYRef.current;
        animateCharacterRig3D(
          rig,
          walkPreviewRef.current ? 'walking' : 'idle',
          walkPreviewRef.current,
          false,
          now * 0.001,
          dt
        );
      }
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      if (rigRef.current) {
        scene.remove(rigRef.current.root);
        disposeObject3D(rigRef.current.root);
        rigRef.current = null;
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [size, interactive]);

  // Rebuild 3D rig whenever appearance changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (rigRef.current) {
      scene.remove(rigRef.current.root);
      disposeObject3D(rigRef.current.root);
    }
    const rig = buildCharacterRig3D(appearance, isFounder);
    rig.root.rotation.y = rotYRef.current;
    scene.add(rig.root);
    rigRef.current = rig;
  }, [appearance, isFounder]);

  return (
    <div
      ref={hostRef}
      style={{ width: size, height: size }}
      onPointerDown={(e) => {
        if (!interactive) return;
        dragRef.current = { active: true, lastX: e.clientX };
      }}
      onPointerMove={(e) => {
        if (!interactive || !dragRef.current.active) return;
        const dx = e.clientX - dragRef.current.lastX;
        dragRef.current.lastX = e.clientX;
        rotYRef.current += dx * 0.015;
      }}
      onPointerUp={() => {
        dragRef.current.active = false;
      }}
      onPointerLeave={() => {
        dragRef.current.active = false;
      }}
      className={`select-none ${interactive ? 'cursor-grab active:cursor-grabbing' : ''}`}
    />
  );
};
