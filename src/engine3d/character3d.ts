import * as THREE from 'three';
import type { CharacterAppearance, CharacterState } from '../types/game';

export interface CharacterRig3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  selectionRing: THREE.Mesh;
  workingRing: THREE.Mesh;
  appearanceKey: string;
  walkPhase: number;
  blinkOffset: number;
}

function mat(color: string | number, roughness = 0.65, metalness = 0.05) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function createCapsuleLimb(radius: number, length: number, material: THREE.Material) {
  const geo = new THREE.CapsuleGeometry(radius, Math.max(0.02, length - radius * 2), 6, 12);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function getAppearanceKey(app: CharacterAppearance, isFounder: boolean): string {
  return JSON.stringify({ ...app, isFounder });
}

export function buildCharacterRig3D(
  appearance: CharacterAppearance,
  isFounder: boolean
): CharacterRig3D {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = mat(appearance.skinColor, 0.55, 0.02);
  const outfitMat = mat(appearance.outfitColor, 0.72, 0.06);
  const pantsMat = mat(appearance.pantsColor || '#1e293b', 0.8, 0.04);
  const shoeMat = mat('#111827', 0.5, 0.15);
  const hairMat = mat(appearance.hairColor, 0.68, 0.08);
  const accentMat = mat(appearance.accentColor || '#38bdf8', 0.45, 0.2);
  const whiteMat = mat('#f8fafc', 0.6, 0.02);
  const eyeColorMat = mat(appearance.eyeColor || '#111827', 0.15, 0.2);

  // Subtle grounded contact shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 20),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.24 })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.012;
  root.add(shadowDisc);

  // Selection Ring on ground
  const selGeo = new THREE.RingGeometry(0.42, 0.52, 32);
  selGeo.rotateX(-Math.PI / 2);
  const selMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
  });
  const selectionRing = new THREE.Mesh(selGeo, selMat);
  selectionRing.position.y = 0.03;
  selectionRing.visible = false;
  root.add(selectionRing);

  // Working Pulse Ring on ground
  const workGeo = new THREE.RingGeometry(0.5, 0.58, 32);
  workGeo.rotateX(-Math.PI / 2);
  const workMat = new THREE.MeshBasicMaterial({
    color: '#34d399',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.75,
  });
  const workingRing = new THREE.Mesh(workGeo, workMat);
  workingRing.position.y = 0.035;
  workingRing.visible = false;
  root.add(workingRing);

  // === LEGS (hip height y = 0.68) ===
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.125, 0.68, 0);

    const thigh = createCapsuleLimb(0.082, 0.36, pantsMat);
    thigh.position.y = -0.17;
    hip.add(thigh);

    const shinPivot = new THREE.Group();
    shinPivot.position.y = -0.34;
    hip.add(shinPivot);

    const shin = createCapsuleLimb(0.072, 0.34, pantsMat);
    shin.position.y = -0.16;
    shinPivot.add(shin);

    // Stylish sneaker / dress shoe
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.1, 0.26), shoeMat);
    shoe.position.set(0, -0.31, 0.045);
    shoe.castShadow = true;
    shinPivot.add(shoe);

    // White sole trim
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.028, 0.265), whiteMat);
    sole.position.set(0, -0.348, 0.045);
    shinPivot.add(sole);

    return { hip, shinPivot };
  };

  const leftLegBuild = buildLeg(-1);
  const rightLegBuild = buildLeg(1);
  bodyPivot.add(leftLegBuild.hip, rightLegBuild.hip);

  // === PELVIS / BELT (smooth rounded hip block) ===
  const pelvisMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.195, 0.16, 16), pantsMat);
  pelvisMesh.scale.set(1.05, 1, 0.68);
  pelvisMesh.position.y = 0.72;
  pelvisMesh.castShadow = true;
  bodyPivot.add(pelvisMesh);

  const beltMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.045, 16), mat('#0f172a', 0.4, 0.3));
  beltMesh.scale.set(1.05, 1, 0.69);
  beltMesh.position.y = 0.785;
  bodyPivot.add(beltMesh);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.048, 0.022), mat('#fbbf24', 0.28, 0.85));
  buckle.position.set(0, 0.785, 0.145);
  bodyPivot.add(buckle);

  // === TORSO (sculpted tapered rounded torso instead of square box!) ===
  const torso = new THREE.Group();
  torso.position.y = 0.8;
  bodyPivot.add(torso);

  const chestMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.195, 0.48, 18), outfitMat);
  chestMesh.scale.set(1.06, 1, 0.68);
  chestMesh.position.y = 0.24;
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torso.add(chestMesh);

  // Rounded shoulders cap
  const shoulderBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.118, 0.28, 8, 14), outfitMat);
  shoulderBar.rotation.z = Math.PI / 2;
  shoulderBar.position.y = 0.43;
  shoulderBar.castShadow = true;
  torso.add(shoulderBar);

  // Outfit Style Details
  if (appearance.outfitStyle === 'suit') {
    // Crisp white shirt V front
    const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.025), whiteMat);
    shirt.position.set(0, 0.31, 0.122);
    torso.add(shirt);
    // Necktie
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.3, 0.032), accentMat);
    tie.position.set(0, 0.29, 0.13);
    torso.add(tie);
    // Suit lapels
    const lapelGeo = new THREE.BoxGeometry(0.06, 0.3, 0.03);
    const lLapel = new THREE.Mesh(lapelGeo, outfitMat);
    lLapel.position.set(-0.08, 0.33, 0.128);
    lLapel.rotation.z = -0.18;
    const rLapel = new THREE.Mesh(lapelGeo, outfitMat);
    rLapel.position.set(0.08, 0.33, 0.128);
    rLapel.rotation.z = 0.18;
    torso.add(lLapel, rLapel);
  } else if (appearance.outfitStyle === 'hoodie') {
    // Hood resting on back of neck
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.055, 8, 16), outfitMat);
    hood.rotation.x = Math.PI / 2 + 0.25;
    hood.position.set(0, 0.48, -0.04);
    torso.add(hood);
    // Front kangaroo pocket
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.03), outfitMat);
    pocket.position.set(0, 0.11, 0.128);
    torso.add(pocket);
    // Drawstrings
    const stringGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.18, 6);
    const ls = new THREE.Mesh(stringGeo, whiteMat);
    ls.position.set(-0.055, 0.37, 0.135);
    const rs = new THREE.Mesh(stringGeo, whiteMat);
    rs.position.set(0.055, 0.37, 0.135);
    torso.add(ls, rs);
  } else if (appearance.outfitStyle === 'blazer') {
    const innerTop = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.45, 0.025), whiteMat);
    innerTop.position.set(0, 0.24, 0.122);
    torso.add(innerTop);
  } else if (appearance.outfitStyle === 'casual') {
    // Shirt collar & subtle button placket
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.022), mat('#ffffff', 0.8, 0));
    placket.position.set(0, 0.24, 0.123);
    (placket.material as THREE.MeshStandardMaterial).transparent = true;
    (placket.material as THREE.MeshStandardMaterial).opacity = 0.22;
    torso.add(placket);
  }

  // === ARMS (attached to torso at shoulders) ===
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.295, 0.42, 0);

    const upperArm = createCapsuleLimb(0.068, 0.28, outfitMat);
    upperArm.position.y = -0.12;
    shoulder.add(upperArm);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.y = -0.25;
    shoulder.add(forearmPivot);

    const sleeveMat = appearance.outfitStyle === 'tshirt' ? skinMat : outfitMat;
    const forearm = createCapsuleLimb(0.058, 0.25, sleeveMat);
    forearm.position.y = -0.11;
    forearmPivot.add(forearm);

    // Hand
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.064, 12, 10), skinMat);
    hand.position.y = -0.24;
    hand.castShadow = true;
    forearmPivot.add(hand);

    // Optional coffee mug in right hand
    if (side === 1 && appearance.accessory === 'mug') {
      const mugGroup = new THREE.Group();
      mugGroup.position.set(0, -0.27, 0.08);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.11, 14), whiteMat);
      cup.castShadow = true;
      mugGroup.add(cup);
      const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.01, 12), mat('#451a03', 0.2, 0.1));
      coffee.position.y = 0.048;
      mugGroup.add(coffee);
      forearmPivot.add(mugGroup);
    }

    return { shoulder, forearmPivot };
  };

  const leftArmBuild = buildArm(-1);
  const rightArmBuild = buildArm(1);
  torso.add(leftArmBuild.shoulder, rightArmBuild.shoulder);

  // === HEAD & NECK ===
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.52;
  torso.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.12, 12), skinMat);
  neck.position.y = 0.04;
  headGroup.add(neck);

  // Sculpted stylized human head (slightly taller oval)
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.225, 22, 18), skinMat);
  headMesh.scale.set(0.95, 1.07, 0.96);
  headMesh.position.y = 0.28;
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.048, 10, 8);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.scale.set(0.6, 1.1, 0.8);
  leftEar.position.set(-0.215, 0.27, -0.01);
  const rightEar = leftEar.clone();
  rightEar.position.x = 0.215;
  headGroup.add(leftEar, rightEar);

  // Nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.065, 8), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.26, 0.225);
  headGroup.add(nose);

  // Eyes (sclera + colored iris + specular sparkle)
  const buildEye = (x: number) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), whiteMat);
    sclera.scale.set(1.0, 1.12, 0.55);
    sclera.position.set(x, 0.305, 0.198);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.023, 10, 10), eyeColorMat);
    iris.position.set(0, 0, 0.024);
    sclera.add(iris);

    const sparkle = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), whiteMat);
    sparkle.position.set(0.008, 0.008, 0.04);
    sclera.add(sparkle);

    headGroup.add(sclera);
    return sclera;
  };
  const leftEye = buildEye(-0.078);
  const rightEye = buildEye(0.078);

  // Eyebrows
  const browGeo = new THREE.BoxGeometry(0.075, 0.018, 0.02);
  const lBrow = new THREE.Mesh(browGeo, hairMat);
  lBrow.position.set(-0.078, 0.365, 0.205);
  lBrow.rotation.z = 0.06;
  const rBrow = new THREE.Mesh(browGeo, hairMat);
  rBrow.position.set(0.078, 0.365, 0.205);
  rBrow.rotation.z = -0.06;
  headGroup.add(lBrow, rBrow);

  // Friendly Smile
  const smileGeo = new THREE.TorusGeometry(0.048, 0.01, 6, 14, Math.PI);
  const smile = new THREE.Mesh(smileGeo, mat('#9a3412', 0.5, 0));
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.205, 0.205);
  headGroup.add(smile);

  // === BEARD STYLES ===
  const beard = appearance.beardStyle || 'none';
  if (beard === 'stubble') {
    const stubMat = new THREE.MeshStandardMaterial({
      color: appearance.hairColor,
      transparent: true,
      opacity: 0.32,
      roughness: 0.9,
    });
    const jaw = new THREE.Mesh(
      new THREE.SphereGeometry(0.228, 18, 12, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44),
      stubMat
    );
    jaw.scale.set(0.95, 1.07, 0.97);
    jaw.position.y = 0.28;
    headGroup.add(jaw);
  } else if (beard === 'short' || beard === 'full') {
    const scaleY = beard === 'full' ? 1.18 : 1.05;
    const jawBeard = new THREE.Mesh(
      new THREE.SphereGeometry(0.233, 18, 14, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45),
      hairMat
    );
    jawBeard.scale.set(0.96, scaleY, 0.98);
    jawBeard.position.set(0, beard === 'full' ? 0.255 : 0.272, 0.006);
    headGroup.add(jawBeard);

    // Mustache
    const stache = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.028, 0.04), hairMat);
    stache.position.set(0, 0.225, 0.212);
    headGroup.add(stache);
  }

  // === 3D HAIR STYLES ===
  const hs = appearance.hairStyle;
  if (hs === 'short') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.238, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    dome.scale.set(0.98, 1.06, 1.0);
    dome.position.set(0, 0.295, -0.01);
    dome.castShadow = true;
    headGroup.add(dome);
    // Styled side-swept fringe
    const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.075, 0.14), hairMat);
    fringe.position.set(0.02, 0.46, 0.12);
    fringe.rotation.z = -0.14;
    fringe.rotation.x = 0.2;
    headGroup.add(fringe);
  } else if (hs === 'spiky') {
    const baseCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.235, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      hairMat
    );
    baseCap.position.set(0, 0.3, -0.01);
    headGroup.add(baseCap);
    const spikeOffsets = [
      [0, 0.56, 0.06, 0.2, 0],
      [-0.09, 0.54, 0.05, 0.15, 0.3],
      [0.09, 0.54, 0.05, 0.15, -0.3],
      [-0.14, 0.49, -0.02, -0.1, 0.55],
      [0.14, 0.49, -0.02, -0.1, -0.55],
      [0, 0.55, -0.06, -0.25, 0],
    ];
    for (const [sx, sy, sz, rx, rz] of spikeOffsets) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 7), hairMat);
      spike.position.set(sx, sy, sz);
      spike.rotation.set(rx, 0, rz);
      spike.castShadow = true;
      headGroup.add(spike);
    }
  } else if (hs === 'curly') {
    const curls = [
      [0, 0.51, 0.02, 0.11],
      [-0.12, 0.48, 0.05, 0.095],
      [0.12, 0.48, 0.05, 0.095],
      [-0.18, 0.39, -0.02, 0.09],
      [0.18, 0.39, -0.02, 0.09],
      [-0.11, 0.47, -0.12, 0.1],
      [0.11, 0.47, -0.12, 0.1],
      [0, 0.44, -0.18, 0.105],
      [0, 0.5, 0.12, 0.085],
    ];
    for (const [cx, cy, cz, r] of curls) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), hairMat);
      puff.position.set(cx, cy, cz);
      puff.castShadow = true;
      headGroup.add(puff);
    }
  } else if (hs === 'long' || hs === 'bob') {
    const topDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.242, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    topDome.position.set(0, 0.295, -0.01);
    headGroup.add(topDome);

    const dropLen = hs === 'long' ? 0.44 : 0.24;
    const backCurtain = new THREE.Mesh(new THREE.BoxGeometry(0.44, dropLen, 0.2), hairMat);
    backCurtain.position.set(0, 0.32 - dropLen / 2, -0.13);
    backCurtain.castShadow = true;
    headGroup.add(backCurtain);

    // Side locks framing face
    const lockGeo = new THREE.CapsuleGeometry(0.055, dropLen * 0.72, 6, 10);
    const lLock = new THREE.Mesh(lockGeo, hairMat);
    lLock.position.set(-0.21, 0.3 - dropLen * 0.36, 0.04);
    const rLock = lLock.clone();
    rLock.position.x = 0.21;
    headGroup.add(lLock, rLock);
  } else if (hs === 'bun') {
    const topDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.238, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    topDome.position.set(0, 0.295, -0.01);
    headGroup.add(topDome);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), hairMat);
    bun.position.set(0, 0.57, -0.06);
    bun.castShadow = true;
    headGroup.add(bun);
    const hairTie = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 14), accentMat);
    hairTie.rotation.x = Math.PI / 2;
    hairTie.position.set(0, 0.5, -0.05);
    headGroup.add(hairTie);
  } else if (hs === 'hijab') {
    // Draped hijab around head leaving face oval clear
    const wrap = new THREE.Mesh(new THREE.SphereGeometry(0.252, 22, 18), hairMat);
    wrap.scale.set(1.02, 1.09, 1.02);
    wrap.position.set(0, 0.285, -0.035);
    wrap.castShadow = true;
    headGroup.add(wrap);

    // Soft drape over neck & shoulders
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.27, 0.24, 18), hairMat);
    drape.position.set(0, 0.06, -0.02);
    drape.castShadow = true;
    headGroup.add(drape);
  } else if (hs === 'cap') {
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.242, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      hairMat
    );
    capDome.position.set(0, 0.305, 0);
    capDome.castShadow = true;
    headGroup.add(capDome);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.22), accentMat);
    visor.position.set(0, 0.38, 0.22);
    visor.rotation.x = 0.14;
    headGroup.add(visor);
  }

  // === HEAD ACCESSORIES ===
  if (appearance.accessory === 'glasses' || appearance.accessory === 'sunglasses') {
    const isSun = appearance.accessory === 'sunglasses';
    const frameMat = mat('#0f172a', 0.3, 0.7);
    const lensMat = isSun
      ? mat('#090d16', 0.1, 0.85)
      : new THREE.MeshStandardMaterial({
          color: '#e0f2fe',
          transparent: true,
          opacity: 0.3,
          roughness: 0.05,
        });

    const lLens = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.02), lensMat);
    lLens.position.set(-0.078, 0.305, 0.232);
    const rLens = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.02), lensMat);
    rLens.position.set(0.078, 0.305, 0.232);

    const frameRimGeo = new THREE.BoxGeometry(0.125, 0.088, 0.012);
    const lRim = new THREE.Mesh(frameRimGeo, frameMat);
    lRim.position.set(-0.078, 0.305, 0.224);
    const rRim = new THREE.Mesh(frameRimGeo, frameMat);
    rRim.position.set(0.078, 0.305, 0.224);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.018, 0.018), frameMat);
    bridge.position.set(0, 0.315, 0.23);

    headGroup.add(lRim, rRim, lLens, rLens, bridge);
  } else if (appearance.accessory === 'headphones') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.255, 0.026, 8, 20, Math.PI),
      mat('#1e293b', 0.4, 0.5)
    );
    band.position.set(0, 0.31, 0);
    headGroup.add(band);

    const cupGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.06, 14);
    cupGeo.rotateZ(Math.PI / 2);
    const cupMat = mat('#0f172a', 0.3, 0.6);
    const lCup = new THREE.Mesh(cupGeo, cupMat);
    lCup.position.set(-0.245, 0.28, 0);
    const rCup = lCup.clone();
    rCup.position.x = 0.245;

    const ledGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.066, 12);
    ledGeo.rotateZ(Math.PI / 2);
    const ledMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    const lLed = new THREE.Mesh(ledGeo, ledMat);
    lLed.position.set(-0.248, 0.28, 0);
    const rLed = lLed.clone();
    rLed.position.x = 0.248;

    headGroup.add(lCup, rCup, lLed, rLed);
  } else if (appearance.accessory === 'crown') {
    const goldMat = mat('#fbbf24', 0.25, 0.85);
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.135, 0.07, 12), goldMat);
    crownBase.position.set(0, 0.56, 0);
    headGroup.add(crownBase);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const point = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.09, 5), goldMat);
      point.position.set(Math.cos(a) * 0.13, 0.63, Math.sin(a) * 0.13);
      headGroup.add(point);
    }
  }

  return {
    root,
    bodyPivot,
    torso,
    headGroup,
    leftArm: leftArmBuild.shoulder,
    rightArm: rightArmBuild.shoulder,
    leftForearm: leftArmBuild.forearmPivot,
    rightForearm: rightArmBuild.forearmPivot,
    leftLeg: leftLegBuild.hip,
    rightLeg: rightLegBuild.hip,
    leftShin: leftLegBuild.shinPivot,
    rightShin: rightLegBuild.shinPivot,
    leftEye,
    rightEye,
    selectionRing,
    workingRing,
    appearanceKey: getAppearanceKey(appearance, isFounder),
    walkPhase: Math.random() * Math.PI * 2,
    blinkOffset: Math.random() * 5,
  };
}

export function animateCharacterRig3D(
  rig: CharacterRig3D,
  state: CharacterState,
  isMoving: boolean,
  isSelected: boolean,
  timeSec: number,
  dt: number
) {
  rig.selectionRing.visible = isSelected;
  if (isSelected) {
    const s = 1 + Math.sin(timeSec * 5) * 0.07;
    rig.selectionRing.scale.set(s, s, 1);
  }

  const isWorking = state === 'working';
  rig.workingRing.visible = isWorking;
  if (isWorking) {
    const s = 1 + Math.sin(timeSec * 4) * 0.12;
    rig.workingRing.scale.set(s, s, 1);
  }

  // Periodic natural eye blink
  const blinkCycle = (timeSec + rig.blinkOffset) % 3.8;
  const blinkScaleY = blinkCycle > 3.66 ? 0.12 : 1.12;
  rig.leftEye.scale.y = blinkScaleY;
  rig.rightEye.scale.y = blinkScaleY;

  const lerp = (cur: number, target: number, factor = Math.min(1, dt * 12)) =>
    cur + (target - cur) * factor;

  if (isMoving) {
    rig.walkPhase += dt * 10.5;
    const swing = Math.sin(rig.walkPhase);
    const bounce = Math.abs(Math.cos(rig.walkPhase)) * 0.06;

    rig.bodyPivot.position.y = lerp(rig.bodyPivot.position.y, bounce);
    rig.bodyPivot.position.z = lerp(rig.bodyPivot.position.z, 0);
    rig.torso.rotation.x = lerp(rig.torso.rotation.x, 0.08);
    rig.torso.rotation.y = lerp(rig.torso.rotation.y, swing * 0.08);

    // Opposite arms & legs stride
    rig.leftLeg.rotation.x = swing * 0.72;
    rig.rightLeg.rotation.x = -swing * 0.72;
    rig.leftShin.rotation.x = Math.max(0, -swing * 0.55);
    rig.rightShin.rotation.x = Math.max(0, swing * 0.55);

    rig.leftArm.rotation.x = -swing * 0.58;
    rig.rightArm.rotation.x = swing * 0.58;
    rig.leftArm.rotation.z = lerp(rig.leftArm.rotation.z, 0.08);
    rig.rightArm.rotation.z = lerp(rig.rightArm.rotation.z, -0.08);
    rig.leftForearm.rotation.x = lerp(rig.leftForearm.rotation.x, -0.35);
    rig.rightForearm.rotation.x = lerp(rig.rightForearm.rotation.x, -0.35);

    rig.headGroup.rotation.y = lerp(rig.headGroup.rotation.y, 0);
    rig.headGroup.rotation.x = lerp(rig.headGroup.rotation.x, 0);
  } else if (state === 'working' || state === 'sitting' || state === 'meeting') {
    // Exact seated posture resting flush on top of chair seat cushion (y = 0.45)!
    rig.bodyPivot.position.y = lerp(rig.bodyPivot.position.y, -0.19);
    rig.bodyPivot.position.z = lerp(rig.bodyPivot.position.z, -0.04);
    rig.torso.rotation.x = lerp(rig.torso.rotation.x, state === 'working' ? 0.1 : 0.02);
    rig.torso.rotation.y = lerp(rig.torso.rotation.y, 0);

    // Thighs flat on seat cushion, shins hanging cleanly down to floor
    rig.leftLeg.rotation.x = lerp(rig.leftLeg.rotation.x, -1.48);
    rig.rightLeg.rotation.x = lerp(rig.rightLeg.rotation.x, -1.48);
    rig.leftShin.rotation.x = lerp(rig.leftShin.rotation.x, 1.48);
    rig.rightShin.rotation.x = lerp(rig.rightShin.rotation.x, 1.48);

    if (state === 'working') {
      // Active keyboard typing animation reaching right onto the desk!
      const typeL = Math.sin(timeSec * 16) * 0.13;
      const typeR = Math.cos(timeSec * 16 + 0.8) * 0.13;
      rig.leftArm.rotation.x = lerp(rig.leftArm.rotation.x, -0.75 + typeL);
      rig.rightArm.rotation.x = lerp(rig.rightArm.rotation.x, -0.75 + typeR);
      rig.leftArm.rotation.z = lerp(rig.leftArm.rotation.z, -0.14);
      rig.rightArm.rotation.z = lerp(rig.rightArm.rotation.z, 0.14);
      rig.leftForearm.rotation.x = lerp(rig.leftForearm.rotation.x, -0.85 - typeL * 0.7);
      rig.rightForearm.rotation.x = lerp(rig.rightForearm.rotation.x, -0.85 - typeR * 0.7);
      rig.headGroup.rotation.y = lerp(rig.headGroup.rotation.y, Math.sin(timeSec * 1.4) * 0.22);
      rig.headGroup.rotation.x = lerp(rig.headGroup.rotation.x, 0.08);
    } else if (state === 'meeting') {
      const gesture = Math.sin(timeSec * 4.5) * 0.22;
      rig.leftArm.rotation.x = lerp(rig.leftArm.rotation.x, -0.58 + gesture);
      rig.rightArm.rotation.x = lerp(rig.rightArm.rotation.x, -0.62 - gesture);
      rig.leftArm.rotation.z = lerp(rig.leftArm.rotation.z, 0.12);
      rig.rightArm.rotation.z = lerp(rig.rightArm.rotation.z, -0.12);
      rig.leftForearm.rotation.x = lerp(rig.leftForearm.rotation.x, -0.7);
      rig.rightForearm.rotation.x = lerp(rig.rightForearm.rotation.x, -0.7);
      rig.headGroup.rotation.y = lerp(rig.headGroup.rotation.y, Math.sin(timeSec * 1.5) * 0.25);
    } else {
      // Relaxed seated posture with hands resting near keyboard / armrests
      rig.leftArm.rotation.x = lerp(rig.leftArm.rotation.x, -0.48);
      rig.rightArm.rotation.x = lerp(rig.rightArm.rotation.x, -0.48);
      rig.leftArm.rotation.z = lerp(rig.leftArm.rotation.z, 0.06);
      rig.rightArm.rotation.z = lerp(rig.rightArm.rotation.z, -0.06);
      rig.leftForearm.rotation.x = lerp(rig.leftForearm.rotation.x, -0.68);
      rig.rightForearm.rotation.x = lerp(rig.rightForearm.rotation.x, -0.68);
      rig.headGroup.rotation.y = lerp(rig.headGroup.rotation.y, Math.sin(timeSec * 0.8 + rig.blinkOffset) * 0.16);
      rig.headGroup.rotation.x = lerp(rig.headGroup.rotation.x, 0.04);
    }
  } else if (state === 'celebrating') {
    const jump = Math.abs(Math.sin(timeSec * 7.5)) * 0.24;
    rig.bodyPivot.position.y = lerp(rig.bodyPivot.position.y, jump);
    rig.bodyPivot.position.z = lerp(rig.bodyPivot.position.z, 0);
    rig.torso.rotation.x = lerp(rig.torso.rotation.x, -0.06);
    rig.leftLeg.rotation.x = lerp(rig.leftLeg.rotation.x, 0);
    rig.rightLeg.rotation.x = lerp(rig.rightLeg.rotation.x, 0);
    rig.leftShin.rotation.x = lerp(rig.leftShin.rotation.x, 0);
    rig.rightShin.rotation.x = lerp(rig.rightShin.rotation.x, 0);
    rig.leftArm.rotation.x = lerp(rig.leftArm.rotation.x, -2.5);
    rig.rightArm.rotation.x = lerp(rig.rightArm.rotation.x, -2.5);
    rig.leftArm.rotation.z = 0.35 + Math.sin(timeSec * 12) * 0.25;
    rig.rightArm.rotation.z = -0.35 - Math.sin(timeSec * 12) * 0.25;
    rig.leftForearm.rotation.x = lerp(rig.leftForearm.rotation.x, -0.2);
    rig.rightForearm.rotation.x = lerp(rig.rightForearm.rotation.x, -0.2);
  } else {
    // Natural relaxed breathing idle
    const breath = Math.sin(timeSec * 2.4 + rig.blinkOffset) * 0.015;
    rig.bodyPivot.position.y = lerp(rig.bodyPivot.position.y, breath);
    rig.bodyPivot.position.z = lerp(rig.bodyPivot.position.z, 0);
    rig.torso.rotation.x = lerp(rig.torso.rotation.x, 0);
    rig.torso.rotation.y = lerp(rig.torso.rotation.y, 0);
    rig.leftLeg.rotation.x = lerp(rig.leftLeg.rotation.x, 0);
    rig.rightLeg.rotation.x = lerp(rig.rightLeg.rotation.x, 0);
    rig.leftShin.rotation.x = lerp(rig.leftShin.rotation.x, 0);
    rig.rightShin.rotation.x = lerp(rig.rightShin.rotation.x, 0);
    rig.leftArm.rotation.x = lerp(rig.leftArm.rotation.x, 0.04);
    rig.rightArm.rotation.x = lerp(rig.rightArm.rotation.x, 0.04);
    rig.leftArm.rotation.z = lerp(rig.leftArm.rotation.z, 0.09);
    rig.rightArm.rotation.z = lerp(rig.rightArm.rotation.z, -0.09);
    rig.leftForearm.rotation.x = lerp(rig.leftForearm.rotation.x, -0.15);
    rig.rightForearm.rotation.x = lerp(rig.rightForearm.rotation.x, -0.15);
    rig.headGroup.rotation.y = lerp(rig.headGroup.rotation.y, Math.sin(timeSec * 0.7 + rig.blinkOffset) * 0.18);
    rig.headGroup.rotation.x = lerp(rig.headGroup.rotation.x, 0);
  }
}

export function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => m.dispose());
      } else {
        child.material.dispose();
      }
    }
  });
}
