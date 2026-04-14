import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const BASE_Y = -1.18;
const USE_EMBEDDED_ANIMATIONS = false;
const FOOT_GROUND_OFFSET = 0.012;

const viewport = document.querySelector("#viewport");
const loading = document.querySelector("#loading");
const statusEl = document.querySelector("#status");

const controlIds = [
  "showCoreOutfit",
  "showShirt",
  "showJacket",
  "showJacketAddons",
  "showBottom",
  "showHat",
  "showShoes",
  "showBra",
  "showUnderwear",
];
const controls = Object.fromEntries(controlIds.map((id) => [id, document.querySelector(`#${id}`)]));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d1730);
scene.fog = new THREE.Fog(0x0d1730, 18, 60);

const camera = new THREE.PerspectiveCamera(55, viewport.clientWidth / viewport.clientHeight, 0.1, 120);
camera.position.set(0, 2.2, 6.2);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(viewport.clientWidth, viewport.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
viewport.appendChild(renderer.domElement);

const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.dampingFactor = 0.075;
orbit.target.set(0, 1.2, 0);
orbit.enablePan = false;
orbit.minDistance = 2.2;
orbit.maxDistance = 13;
orbit.minPolarAngle = 0.05;
orbit.maxPolarAngle = Math.PI - 0.05;
orbit.rotateSpeed = 0.9;

scene.add(new THREE.AmbientLight(0xc9d8ff, 0.6));
const keyLight = new THREE.DirectionalLight(0xffe1bf, 2.5);
keyLight.position.set(5, 8, 4);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0xa6c8ff, 1.25);
fillLight.position.set(-4, 4, -3);
scene.add(fillLight);

createBlockoutScene(scene);

const avatar = await loadAvatar(scene);
const movement = createMovementController();
for (const input of Object.values(controls)) {
  input.addEventListener("input", syncAvatarVisibility);
  input.addEventListener("change", syncAvatarVisibility);
}
syncAvatarVisibility();

statusEl.textContent = "Move: WASD / Arrows. Sprint: Shift. Camera: right mouse drag.";
loading.textContent = "Scene ready";
window.setTimeout(() => {
  loading.style.opacity = "0";
  loading.style.transform = "translateX(-50%) translateY(10px)";
}, 700);

const clock = new THREE.Clock();
let walkCycle = 0;
animate();

window.addEventListener("resize", () => {
  camera.aspect = viewport.clientWidth / viewport.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(viewport.clientWidth, viewport.clientHeight);
});

function animate() {
  const dt = Math.min(clock.getDelta(), 0.033);
  const move = movement.update(dt, camera);

  // Genshin-like movement relative to camera forward vector.
  if (move.speed > 0.01) {
    avatar.root.position.add(move.delta);
    avatar.root.position.x = THREE.MathUtils.clamp(avatar.root.position.x, -24, 24);
    avatar.root.position.z = THREE.MathUtils.clamp(avatar.root.position.z, -24, 24);
    if (move.hasInput) {
      avatar.root.rotation.y = dampAngle(avatar.root.rotation.y, move.yaw + Math.PI, 14, dt);
    }
  }

  avatar.snapToGround(BASE_Y);

  // Smooth follow camera target.
  const desiredTarget = new THREE.Vector3(
    avatar.root.position.x,
    avatar.root.position.y + 1.15,
    avatar.root.position.z,
  );
  orbit.target.lerp(desiredTarget, 0.18);

  walkCycle += dt * THREE.MathUtils.lerp(7.5, 13.5, move.normalizedSpeed) * Math.min(1, move.normalizedSpeed + 0.1);
  avatar.update(dt, move.speed, move.normalizedSpeed, walkCycle);

  orbit.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

function syncAvatarVisibility() {
  const showCoreOutfit = controls.showCoreOutfit.checked;
  avatar.setVisibility({
    showShirt: showCoreOutfit && controls.showShirt.checked,
    showJacket: controls.showJacket.checked,
    showJacketAddons: controls.showJacketAddons.checked,
    showBottom: showCoreOutfit && controls.showBottom.checked,
    showHat: showCoreOutfit && controls.showHat.checked,
    showShoes: controls.showShoes.checked,
    showBra: controls.showBra.checked,
    showUnderwear: controls.showUnderwear.checked,
  });
}

function createBlockoutScene(parent) {
  const checkerTex = createCheckerTexture();
  checkerTex.wrapS = THREE.RepeatWrapping;
  checkerTex.wrapT = THREE.RepeatWrapping;
  checkerTex.repeat.set(24, 24);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(64, 64),
    new THREE.MeshStandardMaterial({
      map: checkerTex,
      color: 0x8ea0c0,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = BASE_Y;
  parent.add(ground);

  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 50),
    new THREE.MeshStandardMaterial({ color: 0x66789a, roughness: 0.78 }),
  );
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, BASE_Y + 0.005, 0);
  parent.add(path);

  const boxGeo = new THREE.BoxGeometry(1.6, 2.2, 1.6);
  for (let i = 0; i < 14; i += 1) {
    const box = new THREE.Mesh(
      boxGeo,
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x2b3f67 : 0x3e567c, roughness: 0.8 }),
    );
    const side = i % 2 === 0 ? -1 : 1;
    const z = -22 + i * 3.4;
    box.position.set(side * (6.2 + (i % 3) * 1.3), BASE_Y + 1.1, z);
    parent.add(box);
  }
}

function createCheckerTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const cell = 32;
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      const odd = (x + y) % 2 === 1;
      ctx.fillStyle = odd ? "#6d7e9a" : "#7f90aa";
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

async function loadAvatar(parent) {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync("./assets/rapi/rapi.glb");

  const root = new THREE.Group();
  root.position.set(0, BASE_Y, 0);
  root.add(gltf.scene);
  parent.add(root);

  gltf.scene.rotation.y = Math.PI;
  gltf.scene.scale.setScalar(1.9);
  const baseY = calibrateAvatarToGround(gltf.scene, BASE_Y, root);

  const clothing = {
    shirt: [],
    jacket: [],
    jacketAddons: [],
    bottom: [],
    hat: [],
    shoes: [],
    bra: [],
    underwear: [],
  };

  gltf.scene.traverse((node) => {
    if (!node.isMesh) return;
    const lowerName = (node.name ?? "").toLowerCase();
    const materialNames = Array.isArray(node.material)
      ? node.material.map((mat) => (mat?.name ?? "").toLowerCase()).join(" ")
      : (node.material?.name ?? "").toLowerCase();
    const tagSource = `${lowerName} ${materialNames}`;

    if (Array.isArray(node.material)) {
      node.material = node.material.map((mat) => (mat ? mat.clone() : mat));
    } else if (node.material) {
      node.material = node.material.clone();
    }

    if (hasAnyTag(materialNames, ["shirt_bc"])) clothing.shirt.push(node);
    if (hasAnyTag(materialNames, ["coat_bc"])) clothing.jacket.push(node);
    if (hasAnyTag(materialNames, ["coat_addon_bc"])) clothing.jacketAddons.push(node);

    // Model-specific split: Bottom_BC contains both thong and leggings as separate meshes.
    if (hasAnyTag(materialNames, ["bottom_bc"])) {
      if (isPelvisOnlyMesh(node)) clothing.underwear.push(node);
      else clothing.bottom.push(node);
    } else if (hasAnyTag(tagSource, ["skirt", "dress", "fdress", "bdress", "short", "legging", "stocking", "tight", "pantyhose"])) {
      clothing.bottom.push(node);
    }
    if (hasAnyTag(materialNames, ["tops_addon_bc"]) || hasAnyTag(tagSource, ["hat", "cap", "beret"])) clothing.hat.push(node);
    if (hasAnyTag(tagSource, ["shoe", "boot", "heel", "foot"])) clothing.shoes.push(node);
    if (hasAnyTag(tagSource, ["bra", "bikini", "brac", "bra3"])) clothing.bra.push(node);
    if (!hasAnyTag(materialNames, ["bottom_bc"]) && hasAnyTag(tagSource, ["under", "panty", "thong", "brief", "bikini"])) {
      clothing.underwear.push(node);
    }
  });

  // Safety fallbacks for sparse naming.
  if (clothing.shirt.length === 0) clothing.shirt.push(...findMeshesByTag(gltf.scene, ["shirt"]));
  if (clothing.jacket.length === 0) clothing.jacket.push(...findMeshesByTag(gltf.scene, ["coat", "jacket"]));
  if (clothing.bottom.length === 0) {
    clothing.bottom.push(...findMeshesByTag(gltf.scene, ["skirt", "bottom", "dress", "legging", "stocking", "tight", "pantyhose"]));
  }
  if (clothing.shoes.length === 0) clothing.shoes.push(...findMeshesByTag(gltf.scene, ["shoe", "boot", "heel"]));
  if (clothing.bra.length === 0) clothing.bra.push(...clothing.shirt);
  if (clothing.underwear.length === 0) clothing.underwear.push(...filterPelvisGarments(clothing.bottom));
  const underwearCandidates = selectUnderwearMeshes(clothing.underwear, clothing.bottom);
  const underwearNonOverlapping = underwearCandidates.filter(
    (mesh) => !clothing.bottom.some((bottomMesh) => bottomMesh?.uuid === mesh?.uuid),
  );
  // Prefer strict non-overlap, but keep candidates if strict filtering would disable the toggle entirely.
  clothing.underwear = underwearNonOverlapping.length > 0 ? underwearNonOverlapping : underwearCandidates;

  for (const key of Object.keys(clothing)) {
    dedupeObjectArray(clothing[key]);
  }

  const visibilityState = {
    showShirt: true,
    showJacket: true,
    showJacketAddons: true,
    showBottom: true,
    showHat: true,
    showShoes: true,
    showBra: true,
    showUnderwear: true,
  };

  const meshFlags = new Map();
  addFlags(clothing.shirt, "showShirt");
  addFlags(clothing.jacket, "showJacket");
  addFlags(clothing.jacketAddons, "showJacketAddons");
  addFlags(clothing.bottom, "showBottom");
  addFlags(clothing.hat, "showHat");
  addFlags(clothing.shoes, "showShoes");
  addFlags(clothing.bra, "showBra");
  addFlags(clothing.underwear, "showUnderwear");

  function addFlags(meshes, flag) {
    for (const mesh of meshes) {
      if (!mesh) continue;
      if (!meshFlags.has(mesh.uuid)) {
        meshFlags.set(mesh.uuid, { mesh, flags: new Set() });
      }
      meshFlags.get(mesh.uuid).flags.add(flag);
    }
  }

  function applyVisibility() {
    for (const item of meshFlags.values()) {
      let visible = true;
      for (const flag of item.flags) visible = visible && visibilityState[flag];
      item.mesh.visible = visible;
    }
  }

  const rig = {
    spine: findBone(gltf.scene, ["spine"]),
    chest: findBoneAny(gltf.scene, [["chest"], ["spine2"], ["upperchest"]]),
    leftUpperArm: findBoneAny(gltf.scene, [["left", "upperarm"], ["l", "upperarm"], ["left", "arm"]]),
    rightUpperArm: findBoneAny(gltf.scene, [["right", "upperarm"], ["r", "upperarm"], ["right", "arm"]]),
    leftThigh: findBoneAny(gltf.scene, [["left", "upleg"], ["left", "thigh"], ["l", "thigh"]]),
    rightThigh: findBoneAny(gltf.scene, [["right", "upleg"], ["right", "thigh"], ["r", "thigh"]]),
    leftShin: findBoneAny(gltf.scene, [["left", "leg"], ["left", "calf"], ["l", "calf"]]),
    rightShin: findBoneAny(gltf.scene, [["right", "leg"], ["right", "calf"], ["r", "calf"]]),
    leftFoot: findBoneAny(gltf.scene, [["left", "foot"], ["l", "foot"], ["ankle", "l"]]),
    rightFoot: findBoneAny(gltf.scene, [["right", "foot"], ["r", "foot"], ["ankle", "r"]]),
    leftToe: findBoneAny(gltf.scene, [["left", "toe"], ["l", "toe"]]),
    rightToe: findBoneAny(gltf.scene, [["right", "toe"], ["r", "toe"]]),
  };
  const spineBase = rig.spine
    ? { y: rig.spine.position.y, z: rig.spine.rotation.z }
    : { y: 0, z: 0 };
  const chestBaseY = rig.chest ? rig.chest.rotation.y : 0;
  const baseRot = {
    leftUpperArm: cloneEuler(rig.leftUpperArm?.rotation),
    rightUpperArm: cloneEuler(rig.rightUpperArm?.rotation),
    leftThigh: cloneEuler(rig.leftThigh?.rotation),
    rightThigh: cloneEuler(rig.rightThigh?.rotation),
    leftShin: cloneEuler(rig.leftShin?.rotation),
    rightShin: cloneEuler(rig.rightShin?.rotation),
  };

  const mixer = USE_EMBEDDED_ANIMATIONS && gltf.animations.length > 0
    ? new THREE.AnimationMixer(gltf.scene)
    : null;
  const clips = Object.fromEntries(gltf.animations.map((clip) => [clip.name.toLowerCase(), clip]));
  const idleClip = clipByNames(clips, ["idle", "stand", "breath"]);
  const walkClip = clipByNames(clips, ["walk", "jog", "locomotion"]) ?? null;
  const runClip = clipByNames(clips, ["run", "sprint"]) ?? walkClip;
  const idleAction = idleClip && mixer ? mixer.clipAction(idleClip) : null;
  const walkAction = walkClip && mixer ? mixer.clipAction(walkClip) : null;
  const runAction = runClip && mixer ? mixer.clipAction(runClip) : null;
  if (idleAction) {
    idleAction.enabled = true;
    idleAction.setEffectiveWeight(1);
    idleAction.play();
  }
  if (walkAction) {
    walkAction.enabled = true;
    walkAction.setEffectiveWeight(0);
    walkAction.play();
  }
  if (runAction && runAction !== walkAction) {
    runAction.enabled = true;
    runAction.setEffectiveWeight(0);
    runAction.play();
  }

  // Procedural fallback if the asset has no dedicated walk clip.
  let walkBlend = 0;
  function updateProceduralWalk(normalizedSpeed, cycle, dt) {
    const targetBlend = normalizedSpeed > 0.04 ? normalizedSpeed : 0;
    walkBlend = THREE.MathUtils.damp(walkBlend, targetBlend, 7.5, dt);
    if (walkBlend < 0.001) return;

    const strideScale = THREE.MathUtils.lerp(0.55, 1.0, normalizedSpeed);
    const legSwing = Math.sin(cycle) * 0.8 * walkBlend * strideScale;
    const shinSwingL = Math.max(0, Math.sin(cycle + Math.PI * 0.42)) * 0.5 * walkBlend * strideScale;
    const shinSwingR = Math.max(0, Math.sin(cycle + Math.PI * 1.42)) * 0.5 * walkBlend * strideScale;
    const armSwing = Math.sin(cycle + Math.PI) * 0.42 * walkBlend * strideScale;
    const chestSway = Math.sin(cycle * 0.5) * 0.08 * walkBlend;
    const pelvisBob = Math.sin(cycle * 2.0) * 0.02 * walkBlend;
    const hipSway = Math.sin(cycle) * 0.07 * walkBlend;

    if (rig.leftThigh) rig.leftThigh.rotation.x = baseRot.leftThigh.x + legSwing;
    if (rig.rightThigh) rig.rightThigh.rotation.x = baseRot.rightThigh.x - legSwing;
    if (rig.leftShin) rig.leftShin.rotation.x = baseRot.leftShin.x + shinSwingL;
    if (rig.rightShin) rig.rightShin.rotation.x = baseRot.rightShin.x + shinSwingR;
    if (rig.leftUpperArm) rig.leftUpperArm.rotation.x = baseRot.leftUpperArm.x + armSwing;
    if (rig.rightUpperArm) rig.rightUpperArm.rotation.x = baseRot.rightUpperArm.x - armSwing;
    if (rig.chest) rig.chest.rotation.y = chestBaseY + chestSway;
    if (rig.spine) {
      rig.spine.position.y = spineBase.y + pelvisBob;
      rig.spine.rotation.z = spineBase.z + hipSway;
    }
  }

  let locomotionWeight = 0;
  const worldBounds = new THREE.Box3();
  const allBones = [];
  const tempVec = new THREE.Vector3();
  gltf.scene.traverse((node) => {
    if (node.isBone) allBones.push(node);
  });

  return {
    root,
    baseY,
    update(dt, speed, normalizedSpeed, cycle) {
      mixer?.update(dt);

      if (idleAction && walkAction) {
        locomotionWeight = THREE.MathUtils.damp(locomotionWeight, normalizedSpeed, 8.5, dt);
        const runWeight = runAction && runAction !== walkAction
          ? THREE.MathUtils.smoothstep(locomotionWeight, 0.52, 1.0)
          : 0;
        const walkWeight = runAction && runAction !== walkAction
          ? Math.max(0, locomotionWeight - runWeight)
          : locomotionWeight;
        const idleWeight = 1 - Math.min(1, locomotionWeight);

        idleAction.setEffectiveWeight(idleWeight);
        walkAction.setEffectiveWeight(walkWeight);
        idleAction.setEffectiveTimeScale(THREE.MathUtils.lerp(0.9, 1.02, idleWeight));
        walkAction.setEffectiveTimeScale(THREE.MathUtils.lerp(0.9, 1.12, normalizedSpeed));
        if (runAction && runAction !== walkAction) {
          runAction.setEffectiveWeight(runWeight);
          runAction.setEffectiveTimeScale(THREE.MathUtils.lerp(0.92, 1.25, normalizedSpeed));
        }
      } else if (walkAction && !idleAction) {
        locomotionWeight = THREE.MathUtils.damp(locomotionWeight, normalizedSpeed, 8.5, dt);
        walkAction.setEffectiveWeight(locomotionWeight);
        walkAction.setEffectiveTimeScale(THREE.MathUtils.lerp(0.9, 1.12, normalizedSpeed));
      }

      updateProceduralWalk(normalizedSpeed, cycle, dt);
    },
    playIdle() {
      if (walkAction) walkAction.fadeOut(0.18);
      if (idleAction) idleAction.fadeIn(0.18).play();
    },
    playWalk() {
      if (walkAction) {
        if (idleAction) idleAction.fadeOut(0.18);
        walkAction.fadeIn(0.18).play();
      }
    },
    setVisibility(nextState) {
      Object.assign(visibilityState, nextState);
      applyVisibility();
    },
    snapToGround(groundY) {
      // Skinned mesh bounds can be inaccurate; prefer live bone positions for grounding.
      let minBoneY = Number.POSITIVE_INFINITY;
      for (const bone of allBones) {
        const n = bone.name.toLowerCase();
        if (!(n.includes("foot") || n.includes("toe") || n.includes("ankle") || n.includes("leg") || n.includes("calf"))) {
          continue;
        }
        bone.getWorldPosition(tempVec);
        if (tempVec.y < minBoneY) minBoneY = tempVec.y;
      }

      let anchorY = minBoneY;
      if (!Number.isFinite(anchorY)) {
        worldBounds.setFromObject(gltf.scene);
        if (worldBounds.isEmpty()) return;
        anchorY = worldBounds.min.y;
      }

      const dy = (groundY + FOOT_GROUND_OFFSET) - anchorY;
      root.position.y += dy;
    },
  };
}

function createMovementController() {
  const pressed = new Set();
  const cameraForward = new THREE.Vector3();
  const cameraRight = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const delta = new THREE.Vector3();
  let currentSpeed = 0;
  let lastYaw = Math.PI;

  window.addEventListener("keydown", (event) => pressed.add(event.code));
  window.addEventListener("keyup", (event) => pressed.delete(event.code));
  window.addEventListener("blur", () => pressed.clear());

  return {
    update(dt, activeCamera) {
      let inputX = 0;
      let inputZ = 0;
      if (pressed.has("KeyW") || pressed.has("ArrowUp")) inputZ += 1;
      if (pressed.has("KeyS") || pressed.has("ArrowDown")) inputZ -= 1;
      if (pressed.has("KeyD") || pressed.has("ArrowRight")) inputX += 1;
      if (pressed.has("KeyA") || pressed.has("ArrowLeft")) inputX -= 1;

      cameraForward.set(0, 0, -1).applyQuaternion(activeCamera.quaternion);
      cameraForward.y = 0;
      cameraForward.normalize();
      cameraRight.copy(cameraForward).cross(new THREE.Vector3(0, 1, 0)).normalize();

      direction.set(0, 0, 0)
        .addScaledVector(cameraRight, inputX)
        .addScaledVector(cameraForward, inputZ);
      if (direction.lengthSq() > 0) direction.normalize();
      const hasInput = direction.lengthSq() > 0.0001;

      const sprint = pressed.has("ShiftLeft") || pressed.has("ShiftRight");
      const walkSpeed = 3.2;
      const runSpeed = 6.1;
      const maxSpeed = runSpeed;
      const moveSpeed = sprint ? runSpeed : walkSpeed;
      const targetSpeed = moveSpeed * direction.length();
      const accel = targetSpeed > currentSpeed ? 14 : 10;
      currentSpeed = THREE.MathUtils.damp(currentSpeed, targetSpeed, accel, dt);
      const speed = currentSpeed;
      delta.copy(direction).multiplyScalar(currentSpeed * dt);

      return {
        direction: direction.clone(),
        delta: delta.clone(),
        speed,
        normalizedSpeed: THREE.MathUtils.clamp(speed / maxSpeed, 0, 1),
        sprint,
        hasInput,
        yaw: hasInput ? (lastYaw = Math.atan2(direction.x, direction.z)) : lastYaw,
      };
    },
  };
}

function dampAngle(current, target, lambda, dt) {
  let d = (target - current) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return current + d * (1 - Math.exp(-lambda * dt));
}

function cloneEuler(euler) {
  if (!euler) return new THREE.Euler();
  return new THREE.Euler(euler.x, euler.y, euler.z, euler.order);
}

function findBone(root, terms) {
  let found = null;
  root.traverse((node) => {
    if (!node.isBone || found) return;
    const name = node.name.toLowerCase().replaceAll("_", "");
    if (terms.every((term) => name.includes(term.replaceAll("_", "")))) found = node;
  });
  return found;
}

function findBoneAny(root, candidateTerms) {
  for (const terms of candidateTerms) {
    const bone = findBone(root, terms);
    if (bone) return bone;
  }
  return null;
}

function clipByNames(clips, names) {
  for (const probe of names) {
    for (const key of Object.keys(clips)) {
      if (key.includes(probe)) return clips[key];
    }
  }
  return null;
}

function hasAnyTag(text, tags) {
  return tags.some((tag) => text.includes(tag));
}

function findMeshesByTag(root, tags) {
  const out = [];
  root.traverse((node) => {
    if (!node.isMesh) return;
    const materialNames = Array.isArray(node.material)
      ? node.material.map((mat) => (mat?.name ?? "").toLowerCase()).join(" ")
      : (node.material?.name ?? "").toLowerCase();
    const text = `${(node.name ?? "").toLowerCase()} ${materialNames}`;
    if (hasAnyTag(text, tags)) out.push(node);
  });
  return out;
}

function dedupeObjectArray(items) {
  const seen = new Set();
  let write = 0;
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (!item || seen.has(item.uuid)) continue;
    seen.add(item.uuid);
    items[write] = item;
    write += 1;
  }
  items.length = write;
}

function filterPelvisGarments(meshes) {
  const filtered = [];
  for (const mesh of meshes) {
    const geometry = mesh?.geometry;
    if (!geometry) continue;
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    if (!box) continue;
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    if (size.y < 0.42 && center.y > 0.55 && center.y < 1.15) filtered.push(mesh);
  }
  return filtered;
}

function selectUnderwearMeshes(seedMeshes, bottomMeshes) {
  const candidates = dedupeToNew([...seedMeshes, ...filterPelvisGarments(bottomMeshes)]);
  const selected = [];

  for (const mesh of candidates) {
    const materialNames = Array.isArray(mesh.material)
      ? mesh.material.map((mat) => (mat?.name ?? "").toLowerCase()).join(" ")
      : (mesh.material?.name ?? "").toLowerCase();
    const text = `${(mesh.name ?? "").toLowerCase()} ${materialNames}`;

    const likelyUnderwear = hasAnyTag(text, [
      "underwear", "under", "panty", "thong", "brief", "bikini", "bottom_bc", "inner",
    ]);
    const likelyLegwear = hasAnyTag(text, [
      "legging", "stocking", "tight", "pantyhose", "thigh", "sock", "shoe", "boot",
    ]);

    if (likelyLegwear) continue;
    if (likelyUnderwear || isPelvisOnlyMesh(mesh)) selected.push(mesh);
  }

  return dedupeToNew(selected);
}

function isPelvisOnlyMesh(mesh) {
  const geometry = mesh?.geometry;
  if (!geometry) return false;
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (!box) return false;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  return size.y < 0.26 && size.x < 0.5 && center.y > 0.45 && center.y < 1.22;
}

function dedupeToNew(items) {
  const out = [];
  const seen = new Set();
  for (const item of items) {
    if (!item || seen.has(item.uuid)) continue;
    seen.add(item.uuid);
    out.push(item);
  }
  return out;
}

function calibrateAvatarToGround(sceneRoot, targetGroundY, avatarRoot) {
  sceneRoot.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(sceneRoot);
  if (box.isEmpty()) return avatarRoot.position.y;
  const minY = box.min.y;
  const delta = targetGroundY - minY;
  avatarRoot.position.y += delta;
  return avatarRoot.position.y;
}
