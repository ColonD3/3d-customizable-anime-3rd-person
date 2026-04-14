import * as THREE from "three";

const CHUNK_SIZE = 16;
const WORLD_HEIGHT = 48;
const RENDER_RADIUS = 3;
const UNLOAD_RADIUS = RENDER_RADIUS + 1;
const MAX_INTERACT_DISTANCE = 8;
const PLAYER_WIDTH = 0.7;
const PLAYER_HEIGHT = 1.8;
const PLAYER_EYE_HEIGHT = 1.62;
const PLAYER_SPEED = 7.2;
const PLAYER_FLY_SPEED = 11.5;
const PLAYER_JUMP_SPEED = 8.8;
const PLAYER_GRAVITY = 24;
const PLAYER_GROUND_ACCEL = 54;
const PLAYER_AIR_ACCEL = 20;
const PLAYER_GROUND_DECEL = 44;
const PLAYER_COYOTE_TIME = 0.11;
const PLAYER_JUMP_BUFFER_TIME = 0.12;
const BLOCK_COUNT = CHUNK_SIZE * WORLD_HEIGHT * CHUNK_SIZE;
const SAVE_KEY = "minecraft-ripoff-v01";

export const BLOCK_TYPES = {
  AIR: 0,
  GRASS: 1,
  DIRT: 2,
  STONE: 3,
  WOOD: 4,
  GLOW: 5,
  LEVER_OFF: 6,
  LEVER_ON: 7,
  STICKY_PISTON_DOWN: 8,
  STICKY_PISTON_UP: 9,
  STICKY_PISTON_NORTH: 10,
  STICKY_PISTON_SOUTH: 11,
  STICKY_PISTON_WEST: 12,
  STICKY_PISTON_EAST: 13,
  STICKY_PISTON_EXT_DOWN: 14,
  STICKY_PISTON_EXT_UP: 15,
  STICKY_PISTON_EXT_NORTH: 16,
  STICKY_PISTON_EXT_SOUTH: 17,
  STICKY_PISTON_EXT_WEST: 18,
  STICKY_PISTON_EXT_EAST: 19,
  PISTON_HEAD_DOWN: 20,
  PISTON_HEAD_UP: 21,
  PISTON_HEAD_NORTH: 22,
  PISTON_HEAD_SOUTH: 23,
  PISTON_HEAD_WEST: 24,
  PISTON_HEAD_EAST: 25,
  REDSTONE_BLOCK: 26,
  REDSTONE_DUST_OFF: 27,
  REDSTONE_DUST_ON: 28,
  REPEATER_NORTH_OFF: 29,
  REPEATER_NORTH_ON: 30,
  REPEATER_SOUTH_OFF: 31,
  REPEATER_SOUTH_ON: 32,
  REPEATER_WEST_OFF: 33,
  REPEATER_WEST_ON: 34,
  REPEATER_EAST_OFF: 35,
  REPEATER_EAST_ON: 36,
  REDSTONE_DUST_OFF_NS: 37,
  REDSTONE_DUST_ON_NS: 38,
  REDSTONE_DUST_OFF_EW: 39,
  REDSTONE_DUST_ON_EW: 40,
  REDSTONE_DUST_OFF_CROSS: 41,
  REDSTONE_DUST_ON_CROSS: 42,
  SAND: 43,
  GRAVEL: 44,
  LOG: 45,
  LEAVES: 46,
  WATER: 47,
};

export const HOTBAR_BLOCKS = [
  BLOCK_TYPES.GRASS,
  BLOCK_TYPES.DIRT,
  BLOCK_TYPES.STONE,
  BLOCK_TYPES.WOOD,
  BLOCK_TYPES.GLOW,
  BLOCK_TYPES.LEVER_OFF,
  BLOCK_TYPES.STICKY_PISTON_NORTH,
  BLOCK_TYPES.REDSTONE_DUST_OFF,
  BLOCK_TYPES.REPEATER_NORTH_OFF,
  BLOCK_TYPES.REDSTONE_BLOCK,
];

const BLOCK_META = {
  [BLOCK_TYPES.GRASS]: { kind: "grass" },
  [BLOCK_TYPES.DIRT]: { kind: "dirt" },
  [BLOCK_TYPES.STONE]: { kind: "stone" },
  [BLOCK_TYPES.WOOD]: { kind: "wood" },
  [BLOCK_TYPES.GLOW]: { kind: "glow" },
  [BLOCK_TYPES.SAND]: { kind: "sand" },
  [BLOCK_TYPES.GRAVEL]: { kind: "gravel" },
  [BLOCK_TYPES.LOG]: { kind: "log" },
  [BLOCK_TYPES.LEAVES]: { kind: "leaves" },
  [BLOCK_TYPES.WATER]: { kind: "water" },
  [BLOCK_TYPES.LEVER_OFF]: { kind: "lever_off" },
  [BLOCK_TYPES.LEVER_ON]: { kind: "lever_on" },
  [BLOCK_TYPES.STICKY_PISTON_DOWN]: { kind: "sticky_piston_down" },
  [BLOCK_TYPES.STICKY_PISTON_UP]: { kind: "sticky_piston_up" },
  [BLOCK_TYPES.STICKY_PISTON_NORTH]: { kind: "sticky_piston_north" },
  [BLOCK_TYPES.STICKY_PISTON_SOUTH]: { kind: "sticky_piston_south" },
  [BLOCK_TYPES.STICKY_PISTON_WEST]: { kind: "sticky_piston_west" },
  [BLOCK_TYPES.STICKY_PISTON_EAST]: { kind: "sticky_piston_east" },
  [BLOCK_TYPES.STICKY_PISTON_EXT_DOWN]: { kind: "sticky_piston_ext_down" },
  [BLOCK_TYPES.STICKY_PISTON_EXT_UP]: { kind: "sticky_piston_ext_up" },
  [BLOCK_TYPES.STICKY_PISTON_EXT_NORTH]: { kind: "sticky_piston_ext_north" },
  [BLOCK_TYPES.STICKY_PISTON_EXT_SOUTH]: { kind: "sticky_piston_ext_south" },
  [BLOCK_TYPES.STICKY_PISTON_EXT_WEST]: { kind: "sticky_piston_ext_west" },
  [BLOCK_TYPES.STICKY_PISTON_EXT_EAST]: { kind: "sticky_piston_ext_east" },
  [BLOCK_TYPES.PISTON_HEAD_DOWN]: { kind: "piston_head_down" },
  [BLOCK_TYPES.PISTON_HEAD_UP]: { kind: "piston_head_up" },
  [BLOCK_TYPES.PISTON_HEAD_NORTH]: { kind: "piston_head_north" },
  [BLOCK_TYPES.PISTON_HEAD_SOUTH]: { kind: "piston_head_south" },
  [BLOCK_TYPES.PISTON_HEAD_WEST]: { kind: "piston_head_west" },
  [BLOCK_TYPES.PISTON_HEAD_EAST]: { kind: "piston_head_east" },
  [BLOCK_TYPES.REDSTONE_BLOCK]: { kind: "redstone_block" },
  [BLOCK_TYPES.REDSTONE_DUST_OFF]: { kind: "redstone_dust_off" },
  [BLOCK_TYPES.REDSTONE_DUST_ON]: { kind: "redstone_dust_on" },
  [BLOCK_TYPES.REPEATER_NORTH_OFF]: { kind: "repeater_north_off" },
  [BLOCK_TYPES.REPEATER_NORTH_ON]: { kind: "repeater_north_on" },
  [BLOCK_TYPES.REPEATER_SOUTH_OFF]: { kind: "repeater_south_off" },
  [BLOCK_TYPES.REPEATER_SOUTH_ON]: { kind: "repeater_south_on" },
  [BLOCK_TYPES.REPEATER_WEST_OFF]: { kind: "repeater_west_off" },
  [BLOCK_TYPES.REPEATER_WEST_ON]: { kind: "repeater_west_on" },
  [BLOCK_TYPES.REPEATER_EAST_OFF]: { kind: "repeater_east_off" },
  [BLOCK_TYPES.REPEATER_EAST_ON]: { kind: "repeater_east_on" },
  [BLOCK_TYPES.REDSTONE_DUST_OFF_NS]: { kind: "redstone_dust_off_ns" },
  [BLOCK_TYPES.REDSTONE_DUST_ON_NS]: { kind: "redstone_dust_on_ns" },
  [BLOCK_TYPES.REDSTONE_DUST_OFF_EW]: { kind: "redstone_dust_off_ew" },
  [BLOCK_TYPES.REDSTONE_DUST_ON_EW]: { kind: "redstone_dust_on_ew" },
  [BLOCK_TYPES.REDSTONE_DUST_OFF_CROSS]: { kind: "redstone_dust_off_cross" },
  [BLOCK_TYPES.REDSTONE_DUST_ON_CROSS]: { kind: "redstone_dust_on_cross" },
};

const RENDERABLE_BLOCKS = Object.keys(BLOCK_META).map((key) => Number(key));

const PISTON_ORIENTATIONS = [
  {
    dir: [0, -1, 0],
    retracted: BLOCK_TYPES.STICKY_PISTON_DOWN,
    extended: BLOCK_TYPES.STICKY_PISTON_EXT_DOWN,
    head: BLOCK_TYPES.PISTON_HEAD_DOWN,
  },
  {
    dir: [0, 1, 0],
    retracted: BLOCK_TYPES.STICKY_PISTON_UP,
    extended: BLOCK_TYPES.STICKY_PISTON_EXT_UP,
    head: BLOCK_TYPES.PISTON_HEAD_UP,
  },
  {
    dir: [0, 0, -1],
    retracted: BLOCK_TYPES.STICKY_PISTON_NORTH,
    extended: BLOCK_TYPES.STICKY_PISTON_EXT_NORTH,
    head: BLOCK_TYPES.PISTON_HEAD_NORTH,
  },
  {
    dir: [0, 0, 1],
    retracted: BLOCK_TYPES.STICKY_PISTON_SOUTH,
    extended: BLOCK_TYPES.STICKY_PISTON_EXT_SOUTH,
    head: BLOCK_TYPES.PISTON_HEAD_SOUTH,
  },
  {
    dir: [-1, 0, 0],
    retracted: BLOCK_TYPES.STICKY_PISTON_WEST,
    extended: BLOCK_TYPES.STICKY_PISTON_EXT_WEST,
    head: BLOCK_TYPES.PISTON_HEAD_WEST,
  },
  {
    dir: [1, 0, 0],
    retracted: BLOCK_TYPES.STICKY_PISTON_EAST,
    extended: BLOCK_TYPES.STICKY_PISTON_EXT_EAST,
    head: BLOCK_TYPES.PISTON_HEAD_EAST,
  },
];

const REPEATER_ORIENTATIONS = [
  {
    dir: [0, 0, -1],
    off: BLOCK_TYPES.REPEATER_NORTH_OFF,
    on: BLOCK_TYPES.REPEATER_NORTH_ON,
  },
  {
    dir: [0, 0, 1],
    off: BLOCK_TYPES.REPEATER_SOUTH_OFF,
    on: BLOCK_TYPES.REPEATER_SOUTH_ON,
  },
  {
    dir: [-1, 0, 0],
    off: BLOCK_TYPES.REPEATER_WEST_OFF,
    on: BLOCK_TYPES.REPEATER_WEST_ON,
  },
  {
    dir: [1, 0, 0],
    off: BLOCK_TYPES.REPEATER_EAST_OFF,
    on: BLOCK_TYPES.REPEATER_EAST_ON,
  },
];

const FACE_DEFS = [
  {
    normal: [1, 0, 0],
    corners: [
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
      [1, 0, 1],
    ],
  },
  {
    normal: [-1, 0, 0],
    corners: [
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
      [0, 0, 0],
    ],
  },
  {
    normal: [0, 1, 0],
    corners: [
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
      [0, 1, 0],
    ],
  },
  {
    normal: [0, -1, 0],
    corners: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ],
  },
  {
    normal: [0, 0, 1],
    corners: [
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
      [0, 0, 1],
    ],
  },
  {
    normal: [0, 0, -1],
    corners: [
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
      [1, 0, 0],
    ],
  },
];

export function createVoxelWorld(renderer) {
  const chunks = new Map();
  const dirtyChunks = new Set();
  const edits = new Map();
  const blockMaterials = createBlockMaterials();
  const debris = [];
  const perf = {
    worldMs: 0,
    chunkMs: 0,
    meshMs: 0,
    blockMs: 0,
    chunkCreates: 0,
    chunkDestroys: 0,
  };
  const player = {
    position: new THREE.Vector3(0.5, 24, 0.5),
    velocity: new THREE.Vector3(0, 0, 0),
    grounded: false,
    flyMode: false,
    jumpPower: PLAYER_JUMP_SPEED,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
  };

  let saveDirty = false;
  let saveCooldown = 0;
  const repeaterDelayByPos = new Map();
  const repeaterEvents = new Map();
  const leverAttachByPos = new Map();
  const REDSTONE_TICK_SECONDS = 0.1;
  let redstoneTickAccumulator = 0;
  const persisted = loadPersistedState();

  if (persisted) {
    for (const entry of persisted.edits) {
      edits.set(entry.key, entry.id);
    }
  }

  ensureChunksAround(player.position.x, player.position.z);
  clampPlayerToGround();
  updateRedstoneNetwork();
  updatePistons();

  return {
    player,
    HOTBAR_BLOCKS,
    getEyePosition,
    step,
    resetPlayer,
    raycastFrom,
    setBlock,
    placeBlock,
    useBlock,
    getBlock,
    ensureChunksAround,
    isSolid,
    toggleFlyMode,
    getFlyMode,
    setJumpPower,
    getJumpPower,
    getNearbyGlowLights,
    saveNow,
    rebuildAllChunks,
    getDebugStats,
    getBlockIconDataUrl,
  };

  function getEyePosition() {
    return new THREE.Vector3(
      player.position.x,
      player.position.y + PLAYER_EYE_HEIGHT,
      player.position.z,
    );
  }

  function toggleFlyMode() {
    player.flyMode = !player.flyMode;
    if (player.flyMode) {
      player.velocity.y = 0;
      player.grounded = false;
    }
    return player.flyMode;
  }

  function setJumpPower(value) {
    const jumpPower = Number(value);
    if (!Number.isFinite(jumpPower)) {
      return player.jumpPower;
    }
    player.jumpPower = clamp(jumpPower, 4, 16);
    return player.jumpPower;
  }

  function getJumpPower() {
    return player.jumpPower;
  }

  function getFlyMode() {
    return player.flyMode;
  }

  function step(delta, movement, yaw, consumeJump) {
    const worldStart = performance.now();
    perf.chunkCreates = 0;
    perf.chunkDestroys = 0;
    const chunkStart = performance.now();
    ensureChunksAround(player.position.x, player.position.z);
    perf.chunkMs = ema(perf.chunkMs, performance.now() - chunkStart, 0.2);
    const speed = player.flyMode ? PLAYER_FLY_SPEED : PLAYER_SPEED;
    const forward = Number(movement.forward) - Number(movement.backward);
    const strafe = Number(movement.left) - Number(movement.right);
    const vertical = Number(movement.up) - Number(movement.down);
    const boost = movement.boost ? 1.75 : 1;

    if (!player.flyMode) {
      player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - delta);
      player.coyoteTimer = Math.max(0, player.coyoteTimer - delta);
      if (consumeJump) {
        player.jumpBufferTimer = PLAYER_JUMP_BUFFER_TIME;
      }
      if (player.grounded) {
        player.coyoteTimer = PLAYER_COYOTE_TIME;
      }
    }

    const moveDir = new THREE.Vector3();
    if (forward !== 0 || strafe !== 0) {
      const sin = Math.sin(yaw);
      const cos = Math.cos(yaw);
      moveDir.x = sin * forward + cos * strafe;
      moveDir.z = cos * forward - sin * strafe;
      moveDir.normalize();
    }

    if (player.flyMode) {
      const target = new THREE.Vector3(
        moveDir.x * speed * boost,
        vertical * speed * boost,
        moveDir.z * speed * boost,
      );
      player.velocity.lerp(target, Math.min(1, delta * 12));
    } else {
      const targetVX = moveDir.x * speed * boost;
      const targetVZ = moveDir.z * speed * boost;
      const hasInput = forward !== 0 || strafe !== 0;
      player.grounded = false;
      const accel = hasInput
        ? (player.coyoteTimer > 0 ? PLAYER_GROUND_ACCEL : PLAYER_AIR_ACCEL)
        : PLAYER_GROUND_DECEL;
      player.velocity.x = moveTowards(player.velocity.x, targetVX, accel * delta);
      player.velocity.z = moveTowards(player.velocity.z, targetVZ, accel * delta);
      player.velocity.y -= PLAYER_GRAVITY * delta;
      if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
        player.velocity.y = player.jumpPower;
        player.grounded = false;
        player.jumpBufferTimer = 0;
        player.coyoteTimer = 0;
      }
    }

    movePlayer(delta);
    if (!player.flyMode && player.grounded) {
      player.coyoteTimer = PLAYER_COYOTE_TIME;
    }
    updateDustSupport();
    stepRedstone(delta);
    updateDebris(delta);
    const meshStart = performance.now();
    flushDirtyChunks();
    perf.meshMs = ema(perf.meshMs, performance.now() - meshStart, 0.2);
    updateSave(delta);
    perf.worldMs = ema(perf.worldMs, performance.now() - worldStart, 0.2);
  }

  function movePlayer(delta) {
    if (!Number.isFinite(delta) || delta <= 0) {
      return;
    }

    const stepX = player.velocity.x * delta;
    const stepY = player.velocity.y * delta;
    const stepZ = player.velocity.z * delta;
    moveAxis("x", stepX);
    moveAxis("y", stepY);
    moveAxis("z", stepZ);
  }

  function moveAxis(axis, amount) {
    if (amount === 0) {
      return;
    }

    player.position[axis] += amount;
    const half = PLAYER_WIDTH * 0.5;
    const minX = player.position.x - half;
    const maxX = player.position.x + half;
    const minY = player.position.y;
    const maxY = player.position.y + PLAYER_HEIGHT;
    const minZ = player.position.z - half;
    const maxZ = player.position.z + half;

    const fromX = Math.floor(minX);
    const toX = Math.floor(maxX);
    const fromY = Math.floor(minY);
    const toY = Math.floor(maxY);
    const fromZ = Math.floor(minZ);
    const toZ = Math.floor(maxZ);

    for (let x = fromX; x <= toX; x += 1) {
      for (let y = fromY; y <= toY; y += 1) {
        for (let z = fromZ; z <= toZ; z += 1) {
          if (!isSolid(x, y, z)) {
            continue;
          }

          if (axis === "x") {
            if (amount > 0) {
              player.position.x = x - half - 0.0001;
            } else {
              player.position.x = x + 1 + half + 0.0001;
            }
            player.velocity.x = 0;
          } else if (axis === "y") {
            if (amount > 0) {
              player.position.y = y - PLAYER_HEIGHT - 0.0001;
              player.velocity.y = 0;
            } else {
              player.position.y = y + 1 + 0.0001;
              player.velocity.y = 0;
              if (!player.flyMode) {
                player.grounded = true;
              }
            }
          } else if (axis === "z") {
            if (amount > 0) {
              player.position.z = z - half - 0.0001;
            } else {
              player.position.z = z + 1 + half + 0.0001;
            }
            player.velocity.z = 0;
          }
        }
      }
    }

    if (axis === "y" && player.flyMode) {
      player.grounded = false;
    }
  }

  function resetPlayer() {
    player.position.set(0.5, 26, 0.5);
    player.velocity.set(0, 0, 0);
    player.grounded = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    clampPlayerToGround();
  }

  function clampPlayerToGround() {
    for (let y = WORLD_HEIGHT - 2; y >= 1; y -= 1) {
      if (isSolid(0, y, 0) && !isSolid(0, y + 1, 0)) {
        player.position.y = y + 1.01;
        return;
      }
    }
  }

  function raycastFrom(origin, direction, maxDistance = MAX_INTERACT_DISTANCE) {
    const dir = direction.clone().normalize();
    let x = Math.floor(origin.x);
    let y = Math.floor(origin.y);
    let z = Math.floor(origin.z);

    const stepX = dir.x >= 0 ? 1 : -1;
    const stepY = dir.y >= 0 ? 1 : -1;
    const stepZ = dir.z >= 0 ? 1 : -1;

    const tDeltaX = dir.x === 0 ? Number.POSITIVE_INFINITY : Math.abs(1 / dir.x);
    const tDeltaY = dir.y === 0 ? Number.POSITIVE_INFINITY : Math.abs(1 / dir.y);
    const tDeltaZ = dir.z === 0 ? Number.POSITIVE_INFINITY : Math.abs(1 / dir.z);

    const nextVoxelX = x + (stepX > 0 ? 1 : 0);
    const nextVoxelY = y + (stepY > 0 ? 1 : 0);
    const nextVoxelZ = z + (stepZ > 0 ? 1 : 0);

    let tMaxX =
      dir.x === 0 ? Number.POSITIVE_INFINITY : Math.abs((nextVoxelX - origin.x) / dir.x);
    let tMaxY =
      dir.y === 0 ? Number.POSITIVE_INFINITY : Math.abs((nextVoxelY - origin.y) / dir.y);
    let tMaxZ =
      dir.z === 0 ? Number.POSITIVE_INFINITY : Math.abs((nextVoxelZ - origin.z) / dir.z);

    let faceNormal = new THREE.Vector3();

    while (true) {
      if (isInteractableType(getBlock(x, y, z))) {
        const hitPoint = origin.clone().addScaledVector(dir, Math.min(tMaxX, tMaxY, tMaxZ));
        return {
          block: { x, y, z },
          normal: faceNormal.clone(),
          point: hitPoint,
        };
      }

      if (tMaxX < tMaxY) {
        if (tMaxX < tMaxZ) {
          if (tMaxX > maxDistance) break;
          x += stepX;
          tMaxX += tDeltaX;
          faceNormal.set(-stepX, 0, 0);
        } else {
          if (tMaxZ > maxDistance) break;
          z += stepZ;
          tMaxZ += tDeltaZ;
          faceNormal.set(0, 0, -stepZ);
        }
      } else if (tMaxY < tMaxZ) {
        if (tMaxY > maxDistance) break;
        y += stepY;
        tMaxY += tDeltaY;
        faceNormal.set(0, -stepY, 0);
      } else {
        if (tMaxZ > maxDistance) break;
        z += stepZ;
        tMaxZ += tDeltaZ;
        faceNormal.set(0, 0, -stepZ);
      }
    }

    return null;
  }

  function setBlock(x, y, z, type) {
    return setBlockInternal(x, y, z, type);
  }

  function setBlockInternal(x, y, z, type, options = {}) {
    const { skipMechanics = false, suppressDebris = false } = options;
    if (y < 0 || y >= WORLD_HEIGHT) {
      return false;
    }

    const chunk = getOrCreateChunk(Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE));
    const local = worldToLocal(x, y, z);
    const index = blockIndex(local.x, local.y, local.z);
    const previous = chunk.blocks[index];
    if (previous === type) {
      return false;
    }

    chunk.blocks[index] = type;
    if (type === BLOCK_TYPES.GLOW) {
      chunk.glowIndices.add(index);
    } else {
      chunk.glowIndices.delete(index);
    }
    if (isPistonBase(type)) {
      chunk.pistonIndices.add(index);
    } else {
      chunk.pistonIndices.delete(index);
    }
    markChunkDirty(chunk.cx, chunk.cz);
    if (local.x === 0) markChunkDirty(chunk.cx - 1, chunk.cz);
    if (local.x === CHUNK_SIZE - 1) markChunkDirty(chunk.cx + 1, chunk.cz);
    if (local.z === 0) markChunkDirty(chunk.cx, chunk.cz - 1);
    if (local.z === CHUNK_SIZE - 1) markChunkDirty(chunk.cx, chunk.cz + 1);

    const generated = generateBlockAt(x, y, z);
    const key = `${x},${y},${z}`;
    if (!isRepeater(type)) {
      repeaterDelayByPos.delete(key);
      repeaterEvents.delete(key);
    }
    if (!isLever(type)) {
      leverAttachByPos.delete(key);
    }
    if (type === generated) {
      edits.delete(key);
    } else {
      edits.set(key, type);
    }
    if (!suppressDebris && type === BLOCK_TYPES.AIR && previous !== BLOCK_TYPES.AIR) {
      spawnParticleBurst(x, y, z, previous);
    }
    saveDirty = true;
    if (!skipMechanics) {
      const blockStart = performance.now();
      updateRedstoneNetwork();
      updatePistons();
      perf.blockMs = ema(perf.blockMs, performance.now() - blockStart, 0.25);
      saveNow();
    }
    return true;
  }

  function placeBlock(x, y, z, type, normal = null, lookDirection = null) {
    if (type === BLOCK_TYPES.LEVER_OFF) {
      if (!normal) {
        return false;
      }
      const attach = {
        x: -Math.round(normal.x ?? normal[0] ?? 0),
        y: -Math.round(normal.y ?? normal[1] ?? 0),
        z: -Math.round(normal.z ?? normal[2] ?? 0),
      };
      if (attach.x === 0 && attach.y === 0 && attach.z === 0) {
        return false;
      }
      if (!isCollisionSolidType(getBlock(x + attach.x, y + attach.y, z + attach.z))) {
        return false;
      }
      const placed = setBlockInternal(x, y, z, BLOCK_TYPES.LEVER_OFF);
      if (placed) {
        leverAttachByPos.set(`${x},${y},${z}`, attach);
      }
      return placed;
    }
    if (type === BLOCK_TYPES.REDSTONE_DUST_ON) {
      return setBlockInternal(x, y, z, BLOCK_TYPES.REDSTONE_DUST_OFF);
    }
    if (isRedstoneDust(type)) {
      if (!isCollisionSolidType(getBlock(x, y - 1, z))) {
        return false;
      }
      return setBlockInternal(x, y, z, BLOCK_TYPES.REDSTONE_DUST_OFF);
    }
    if (isPistonBase(type)) {
      const orientation = orientationForPlacement(normal, lookDirection);
      return setBlockInternal(x, y, z, orientation.retracted);
    }
    if (isRepeater(type)) {
      const orientation = repeaterOrientationForPlacement(lookDirection);
      return setBlockInternal(x, y, z, orientation.off);
    }
    return setBlockInternal(x, y, z, type);
  }

  function useBlock(x, y, z) {
    const type = getBlock(x, y, z);
    if (type === BLOCK_TYPES.LEVER_OFF) {
      return setBlockInternal(x, y, z, BLOCK_TYPES.LEVER_ON);
    }
    if (type === BLOCK_TYPES.LEVER_ON) {
      return setBlockInternal(x, y, z, BLOCK_TYPES.LEVER_OFF);
    }
    if (isRepeater(type)) {
      const key = `${x},${y},${z}`;
      const nextDelay = ((repeaterDelayByPos.get(key) ?? 1) % 4) + 1;
      repeaterDelayByPos.set(key, nextDelay);
      return true;
    }
    return false;
  }

  function getBlock(x, y, z) {
    if (y < 0 || y >= WORLD_HEIGHT) {
      return BLOCK_TYPES.AIR;
    }
    const chunk = chunks.get(chunkKey(Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)));
    if (!chunk) {
      return generateBlockAt(x, y, z);
    }
    const local = worldToLocal(x, y, z);
    return chunk.blocks[blockIndex(local.x, local.y, local.z)];
  }

  function isSolid(x, y, z) {
    if (y < 0) {
      return true;
    }
    return isCollisionSolidType(getBlock(x, y, z));
  }

  function ensureChunksAround(worldX, worldZ) {
    const centerCX = Math.floor(worldX / CHUNK_SIZE);
    const centerCZ = Math.floor(worldZ / CHUNK_SIZE);

    for (let dz = -RENDER_RADIUS; dz <= RENDER_RADIUS; dz += 1) {
      for (let dx = -RENDER_RADIUS; dx <= RENDER_RADIUS; dx += 1) {
        getOrCreateChunk(centerCX + dx, centerCZ + dz);
      }
    }

    for (const chunk of chunks.values()) {
      const ddx = Math.abs(chunk.cx - centerCX);
      const ddz = Math.abs(chunk.cz - centerCZ);
      if (ddx > UNLOAD_RADIUS || ddz > UNLOAD_RADIUS) {
        destroyChunk(chunk);
      }
    }

    flushDirtyChunks();
  }

  function flushDirtyChunks() {
    for (const key of dirtyChunks) {
      const chunk = chunks.get(key);
      if (chunk) {
        rebuildChunkMeshes(chunk);
      }
    }
    dirtyChunks.clear();
  }

  function rebuildChunkMeshes(chunk) {
    for (const mesh of chunk.meshes.values()) {
      renderer.removeMesh(mesh);
    }
    chunk.meshes.clear();

    for (const blockType of RENDERABLE_BLOCKS) {
      const { geometry, materials } = buildChunkGeometry(chunk, blockType);
      if (!geometry) {
        continue;
      }
      const mesh = renderer.addMesh({
        geometry,
        material: materials,
        cameraCollision: true,
      });
      chunk.meshes.set(blockType, mesh);
    }
    renderer.notifySceneChanged();
  }

  function buildChunkGeometry(chunk, targetType) {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    const groups = [];
    let vertex = 0;
    let indexOffset = 0;
    const baseX = chunk.cx * CHUNK_SIZE;
    const baseZ = chunk.cz * CHUNK_SIZE;

    for (let y = 0; y < WORLD_HEIGHT; y += 1) {
      for (let z = 0; z < CHUNK_SIZE; z += 1) {
        for (let x = 0; x < CHUNK_SIZE; x += 1) {
          const type = chunk.blocks[blockIndex(x, y, z)];
          if (type !== targetType) {
            continue;
          }
          const worldX = baseX + x;
          const worldZ = baseZ + z;
          for (const face of FACE_DEFS) {
            const nx = face.normal[0];
            const ny = face.normal[1];
            const nz = face.normal[2];
            if (isFaceOccluder(getBlock(worldX + nx, y + ny, worldZ + nz))) {
              continue;
            }

            const materialIndex = getFaceMaterialIndex(targetType, face.normal);
            for (let i = 0; i < 4; i += 1) {
              const corner = face.corners[i];
              const bounds = getBlockBounds(type);
              const px = corner[0] > 0 ? bounds.maxX : bounds.minX;
              const py = corner[1] > 0 ? bounds.maxY : bounds.minY;
              const pz = corner[2] > 0 ? bounds.maxZ : bounds.minZ;
              positions.push(worldX + px, y + py, worldZ + pz);
              normals.push(nx, ny, nz);
              const uv = getFaceUv(face.normal, corner);
              uvs.push(uv.u, uv.v);
            }

            indices.push(vertex, vertex + 1, vertex + 2, vertex, vertex + 2, vertex + 3);
            groups.push({ start: indexOffset, count: 6, materialIndex });
            indexOffset += 6;
            vertex += 4;
          }
        }
      }
    }

    if (indices.length === 0) {
      return { geometry: null, materials: [] };
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    for (const group of groups) {
      geometry.addGroup(group.start, group.count, group.materialIndex);
    }
    geometry.computeBoundingSphere();
    return {
      geometry,
      materials: blockMaterials.get(targetType),
    };
  }

  function getOrCreateChunk(cx, cz) {
    const key = chunkKey(cx, cz);
    const existing = chunks.get(key);
    if (existing) {
      return existing;
    }

    const blocks = new Uint8Array(BLOCK_COUNT);
    const chunk = {
      cx,
      cz,
      blocks,
      meshes: new Map(),
      glowIndices: new Set(),
      pistonIndices: new Set(),
    };
    fillChunkBlocks(chunk);
    chunks.set(key, chunk);
    dirtyChunks.add(key);
    perf.chunkCreates += 1;
    return chunk;
  }

  function fillChunkBlocks(chunk) {
    const baseX = chunk.cx * CHUNK_SIZE;
    const baseZ = chunk.cz * CHUNK_SIZE;
    for (let z = 0; z < CHUNK_SIZE; z += 1) {
      for (let x = 0; x < CHUNK_SIZE; x += 1) {
        const worldX = baseX + x;
        const worldZ = baseZ + z;
        const terrain = terrainAt(worldX, worldZ);
        for (let y = 0; y < WORLD_HEIGHT; y += 1) {
          const index = blockIndex(x, y, z);
          chunk.blocks[index] = generateTerrainBlockAt(worldX, y, worldZ, terrain);
          const edit = edits.get(`${worldX},${y},${worldZ}`);
          if (edit !== undefined) {
            chunk.blocks[index] = edit;
          }
          if (chunk.blocks[index] === BLOCK_TYPES.GLOW) {
            chunk.glowIndices.add(index);
          }
          if (isPistonBase(chunk.blocks[index])) {
            chunk.pistonIndices.add(index);
          }
        }
      }
    }

    applyTreeGeneration(chunk, baseX, baseZ);
  }

  function generateBlockAt(x, y, z) {
    const terrain = terrainAt(x, z);
    return generateTerrainBlockAt(x, y, z, terrain);
  }

  function generateTerrainBlockAt(x, y, z, terrain) {
    if (y > terrain.height) {
      if (y <= terrain.waterLevel) {
        return BLOCK_TYPES.WATER;
      }
      return BLOCK_TYPES.AIR;
    }

    const caveNoise = smoothNoise2D((x + y * 31) * 0.041, (z - y * 17) * 0.041);
    const deepCave = y < terrain.height - 4 && y > 2 && caveNoise > terrain.caveThreshold;
    if (deepCave) {
      return y <= terrain.waterLevel ? BLOCK_TYPES.WATER : BLOCK_TYPES.AIR;
    }

    if (y === terrain.height) {
      return terrain.topBlock;
    }
    if (y >= terrain.height - 2) {
      return terrain.subBlock;
    }
    return BLOCK_TYPES.STONE;
  }

  function terrainAt(x, z) {
    const biomeNoise = smoothNoise2D(x * 0.0042, z * 0.0042);
    const continental = smoothNoise2D(x * 0.0105, z * 0.0105);
    const hills = smoothNoise2D(x * 0.046, z * 0.046);
    const detail = smoothNoise2D(x * 0.11, z * 0.11);
    const ridges = 1 - Math.abs(smoothNoise2D((x + 350) * 0.021, (z - 170) * 0.021));
    const basin = smoothNoise2D((x - 920) * 0.0065, (z + 430) * 0.0065);
    const moisture = smoothNoise2D((x + 120) * 0.018, (z - 620) * 0.018);
    const temperature = smoothNoise2D((x - 550) * 0.018, (z + 240) * 0.018);

    const biome = biomeFromNoise(biomeNoise);
    const height =
      14 +
      continental * biome.continentalScale +
      hills * biome.hillScale +
      detail * biome.detailScale +
      ridges * biome.ridgeScale;
    const waterLevel = 12 + Math.floor(basin * 5 + moisture * 2);
    const stoneBias = smoothNoise2D((x - 720) * 0.075, (z + 260) * 0.075) * 0.5 + ridges * 0.5;
    const shoreBand = Math.abs(height - waterLevel) <= 2;
    const caveThreshold = 0.72 - moisture * 0.08 + Math.max(0, (height - waterLevel) * 0.008);

    const rockiness = stoneBias;
    let topBlock = rockiness > biome.rockTopThreshold ? BLOCK_TYPES.STONE : BLOCK_TYPES.GRASS;
    let subBlock = rockiness > biome.rockSubThreshold ? BLOCK_TYPES.STONE : BLOCK_TYPES.DIRT;

    if (height <= waterLevel - 1) {
      topBlock = temperature < 0.28 || moisture > 0.62 ? BLOCK_TYPES.GRAVEL : BLOCK_TYPES.SAND;
      subBlock = topBlock;
    } else if (height <= waterLevel + 1) {
      topBlock = moisture > 0.52 ? BLOCK_TYPES.SAND : BLOCK_TYPES.GRASS;
      subBlock = moisture > 0.5 ? BLOCK_TYPES.SAND : BLOCK_TYPES.DIRT;
    } else if (temperature < 0.22 && moisture > 0.68) {
      topBlock = BLOCK_TYPES.GRAVEL;
      subBlock = BLOCK_TYPES.GRAVEL;
    } else if (shoreBand && moisture > 0.45) {
      topBlock = BLOCK_TYPES.SAND;
      subBlock = BLOCK_TYPES.SAND;
    }

    return {
      height: Math.floor(height),
      waterLevel,
      topBlock,
      subBlock,
      biomeNoise,
      moisture,
      temperature,
      caveThreshold,
    };
  }

  function applyTreeGeneration(chunk, baseX, baseZ) {
    const roots = [];
    for (let z = -3; z < CHUNK_SIZE + 3; z += 1) {
      for (let x = -3; x < CHUNK_SIZE + 3; x += 1) {
        const worldX = baseX + x;
        const worldZ = baseZ + z;
        const terrain = terrainAt(worldX, worldZ);
        const root = maybeTreeRootAt(worldX, worldZ, terrain);
        if (root) {
          roots.push(root);
        }
      }
    }

    for (const root of roots) {
      paintTreeIntoChunk(chunk, baseX, baseZ, root);
    }
  }

  function maybeTreeRootAt(x, z, terrain) {
    if (terrain.height <= terrain.waterLevel + 1) {
      return null;
    }
    if (terrain.topBlock !== BLOCK_TYPES.GRASS && terrain.topBlock !== BLOCK_TYPES.DIRT) {
      return null;
    }

    const density = clamp((terrain.moisture * 0.75) + ((terrain.temperature - 0.25) * 0.35), 0, 1);
    const edgeNoise = smoothNoise2D((x + 800) * 0.091, (z - 420) * 0.091);
    const treeGate = smoothNoise2D((x - 60) * 0.13, (z + 180) * 0.13);
    const chance = 0.83 - density * 0.2;
    if (edgeNoise < chance || treeGate < 0.78) {
      return null;
    }

    const trunkHeight = 4 + Math.floor(hash2D(x * 17, z * 17) * 4);
    const crownRadius = 2 + (density > 0.55 ? 1 : 0);
    return {
      x,
      z,
      y: terrain.height + 1,
      trunkHeight,
      crownRadius,
    };
  }

  function paintTreeIntoChunk(chunk, baseX, baseZ, tree) {
    for (let step = 0; step < tree.trunkHeight; step += 1) {
      setGeneratedChunkBlock(chunk, baseX, baseZ, tree.x, tree.y + step, tree.z, BLOCK_TYPES.LOG);
    }

    const crownCenterY = tree.y + tree.trunkHeight - 1;
    for (let dy = -1; dy <= 2; dy += 1) {
      const radius = dy <= 0 ? tree.crownRadius : tree.crownRadius - 1;
      for (let dz = -radius; dz <= radius; dz += 1) {
        for (let dx = -radius; dx <= radius; dx += 1) {
          const distance = Math.abs(dx) + Math.abs(dz) + Math.max(0, Math.abs(dy) - 0.5);
          if (distance > radius + 1) {
            continue;
          }
          const blockY = crownCenterY + dy;
          const blockX = tree.x + dx;
          const blockZ = tree.z + dz;
          const current = getGeneratedChunkBlock(chunk, baseX, baseZ, blockX, blockY, blockZ);
          if (current === BLOCK_TYPES.AIR || current === BLOCK_TYPES.WATER || current === BLOCK_TYPES.GRASS || current === BLOCK_TYPES.DIRT) {
            setGeneratedChunkBlock(chunk, baseX, baseZ, blockX, blockY, blockZ, BLOCK_TYPES.LEAVES);
          }
        }
      }
    }
  }

  function getGeneratedChunkBlock(chunk, baseX, baseZ, worldX, worldY, worldZ) {
    if (worldY < 0 || worldY >= WORLD_HEIGHT) {
      return BLOCK_TYPES.AIR;
    }
    if (worldX < baseX || worldX >= baseX + CHUNK_SIZE || worldZ < baseZ || worldZ >= baseZ + CHUNK_SIZE) {
      return BLOCK_TYPES.AIR;
    }
    const local = worldToLocal(worldX, worldY, worldZ);
    return chunk.blocks[blockIndex(local.x, local.y, local.z)];
  }

  function setGeneratedChunkBlock(chunk, baseX, baseZ, worldX, worldY, worldZ, type) {
    if (worldY < 0 || worldY >= WORLD_HEIGHT) {
      return;
    }
    if (worldX < baseX || worldX >= baseX + CHUNK_SIZE || worldZ < baseZ || worldZ >= baseZ + CHUNK_SIZE) {
      return;
    }
    if (edits.has(`${worldX},${worldY},${worldZ}`)) {
      return;
    }
    const local = worldToLocal(worldX, worldY, worldZ);
    const index = blockIndex(local.x, local.y, local.z);
    const current = chunk.blocks[index];
    if (current === type) {
      return;
    }
    chunk.blocks[index] = type;
  }

  function markChunkDirty(cx, cz) {
    const key = chunkKey(cx, cz);
    if (chunks.has(key)) {
      dirtyChunks.add(key);
    }
  }

  function destroyChunk(chunk) {
    const key = chunkKey(chunk.cx, chunk.cz);
    chunks.delete(key);
    dirtyChunks.delete(key);
    for (const mesh of chunk.meshes.values()) {
      renderer.removeMesh(mesh);
    }
    chunk.meshes.clear();
    chunk.glowIndices.clear();
    chunk.pistonIndices.clear();
    perf.chunkDestroys += 1;
  }

  function getNearbyGlowLights(worldX, worldY, worldZ, radius = 18, maxLights = 14) {
    const centerCX = Math.floor(worldX / CHUNK_SIZE);
    const centerCZ = Math.floor(worldZ / CHUNK_SIZE);
    const chunkRadius = Math.max(1, Math.ceil(radius / CHUNK_SIZE));
    const radiusSq = radius * radius;
    const matches = [];

    for (let dz = -chunkRadius; dz <= chunkRadius; dz += 1) {
      for (let dx = -chunkRadius; dx <= chunkRadius; dx += 1) {
        const chunk = chunks.get(chunkKey(centerCX + dx, centerCZ + dz));
        if (!chunk || chunk.glowIndices.size === 0) {
          continue;
        }

        for (const index of chunk.glowIndices) {
          const slice = CHUNK_SIZE * CHUNK_SIZE;
          const localY = Math.floor(index / slice);
          const sliceOffset = index - localY * slice;
          const localZ = Math.floor(sliceOffset / CHUNK_SIZE);
          const localX = sliceOffset - localZ * CHUNK_SIZE;
          const gx = chunk.cx * CHUNK_SIZE + localX + 0.5;
          const gy = localY + 0.5;
          const gz = chunk.cz * CHUNK_SIZE + localZ + 0.5;
          const dxWorld = gx - worldX;
          const dyWorld = gy - worldY;
          const dzWorld = gz - worldZ;
          const distSq = dxWorld * dxWorld + dyWorld * dyWorld + dzWorld * dzWorld;
          if (distSq > radiusSq) {
            continue;
          }
          matches.push({
            x: gx,
            y: gy,
            z: gz,
            distSq,
          });
        }
      }
    }

    matches.sort((a, b) => a.distSq - b.distSq);
    if (matches.length > maxLights) {
      matches.length = maxLights;
    }

    return matches.map((entry) => ({
      x: entry.x,
      y: entry.y,
      z: entry.z,
      strength: 1 - Math.min(0.85, Math.sqrt(entry.distSq) / Math.max(1, radius)),
    }));
  }

  function forEachLoadedBlock(visitor) {
    for (const chunk of chunks.values()) {
      const baseX = chunk.cx * CHUNK_SIZE;
      const baseZ = chunk.cz * CHUNK_SIZE;
      for (let y = 0; y < WORLD_HEIGHT; y += 1) {
        for (let z = 0; z < CHUNK_SIZE; z += 1) {
          for (let x = 0; x < CHUNK_SIZE; x += 1) {
            const type = chunk.blocks[blockIndex(x, y, z)];
            if (type === BLOCK_TYPES.AIR) {
              continue;
            }
            visitor(baseX + x, y, baseZ + z, type);
          }
        }
      }
    }
  }

  function updatePistons() {
    const pistonEntries = [];
    for (const chunk of chunks.values()) {
      if (!chunk.pistonIndices?.size) {
        continue;
      }
      for (const index of chunk.pistonIndices) {
        const pos = worldPositionFromChunkIndex(chunk, index);
        const type = chunk.blocks[index];
        const orientation = getPistonOrientation(type);
        if (!orientation) {
          continue;
        }
        pistonEntries.push({ ...pos, type, orientation });
      }
    }

    for (const piston of pistonEntries) {
      const shouldExtend = isPistonPowered(piston.x, piston.y, piston.z, piston.orientation.dir);
      const isExtended = isExtendedPiston(piston.type);
      if (shouldExtend && !isExtended) {
        extendPiston(piston.x, piston.y, piston.z, piston.orientation);
      } else if (!shouldExtend && isExtended) {
        retractStickyPiston(piston.x, piston.y, piston.z, piston.orientation);
      }
    }
  }

  function updateDustSupport() {
    const toBreak = [];
    forEachLoadedBlock((x, y, z, type) => {
      if (!isRedstoneDust(type)) {
        return;
      }
      if (!isCollisionSolidType(getBlock(x, y - 1, z))) {
        toBreak.push({ x, y, z });
      }
    });
    for (const entry of toBreak) {
      setBlockInternal(entry.x, entry.y, entry.z, BLOCK_TYPES.AIR, {
        skipMechanics: true,
        suppressDebris: false,
      });
    }
    if (toBreak.length > 0) {
      updateRedstoneNetwork();
      updatePistons();
      saveNow();
    }
  }

  function stepRedstone(delta) {
    if (repeaterEvents.size === 0) {
      return;
    }
    redstoneTickAccumulator += delta;
    let firedAny = false;
    while (redstoneTickAccumulator >= REDSTONE_TICK_SECONDS) {
      redstoneTickAccumulator -= REDSTONE_TICK_SECONDS;
      for (const [key, event] of repeaterEvents.entries()) {
        event.ticksRemaining -= 1;
        if (event.ticksRemaining > 0) {
          continue;
        }
        repeaterEvents.delete(key);
        const [x, y, z] = key.split(",").map((value) => Number(value));
        const type = getBlock(x, y, z);
        const orientation = getRepeaterOrientation(type);
        if (!orientation) {
          continue;
        }
        setBlockInternal(x, y, z, event.powered ? orientation.on : orientation.off, {
          skipMechanics: true,
          suppressDebris: true,
        });
        firedAny = true;
      }
    }

    if (firedAny) {
      updateRedstoneNetwork();
      updatePistons();
      saveNow();
    }
  }

  function updateRedstoneNetwork() {
    const dustNodes = [];
    const repeaters = [];
    const dustPower = new Map();
    forEachLoadedBlock((x, y, z, type) => {
      if (isRedstoneDust(type)) {
        const key = `${x},${y},${z}`;
        dustNodes.push({ x, y, z, key });
        dustPower.set(key, type === BLOCK_TYPES.REDSTONE_DUST_ON ? 15 : 0);
      } else if (isRepeater(type)) {
        repeaters.push({ x, y, z, type });
      }
    });

    for (let pass = 0; pass < 8; pass += 1) {
      let changed = false;
      for (const node of dustNodes) {
        let best = 0;
        if (
          isBlockStronglyPowered(node.x, node.y - 1, node.z) ||
          isBlockStronglyPowered(node.x, node.y, node.z)
        ) {
          best = 15;
        }
        const mask = getDustConnectionMask(node.x, node.y, node.z);
        for (const [dx, dy, dz] of CARDINAL_OFFSETS) {
          if (dy !== 0) {
            continue;
          }
          if (dx !== 0 && !mask.ew) {
            continue;
          }
          if (dz !== 0 && !mask.ns) {
            continue;
          }
          const nx = node.x + dx;
          const ny = node.y + dy;
          const nz = node.z + dz;
          const neighborType = getBlock(nx, ny, nz);
          if (
            neighborType === BLOCK_TYPES.REDSTONE_BLOCK ||
            (neighborType === BLOCK_TYPES.LEVER_ON && leverPowersTarget(nx, ny, nz, node.x, node.y, node.z))
          ) {
            best = Math.max(best, 15);
          } else if (isCollisionSolidType(neighborType) && isBlockStronglyPowered(nx, ny, nz)) {
            best = Math.max(best, 15);
          } else if (isRedstoneDust(neighborType)) {
            const neighborKey = `${nx},${ny},${nz}`;
            const neighborPower = dustPower.get(neighborKey) ?? 0;
            best = Math.max(best, Math.max(0, neighborPower - 1));
          } else if (isRepeater(neighborType)) {
            const orientation = getRepeaterOrientation(neighborType);
            if (
              orientation &&
              isRepeaterPowered(neighborType) &&
              nx + orientation.dir[0] === node.x &&
              ny + orientation.dir[1] === node.y &&
              nz + orientation.dir[2] === node.z
            ) {
              best = Math.max(best, 15);
            }
          }
        }
        if ((dustPower.get(node.key) ?? 0) !== best) {
          dustPower.set(node.key, best);
          changed = true;
        }
      }
      if (!changed) {
        break;
      }
    }

    for (const node of dustNodes) {
      const current = getBlock(node.x, node.y, node.z);
      const power = dustPower.get(node.key) ?? 0;
      const mask = getDustConnectionMask(node.x, node.y, node.z);
      const target = getDustTypeForMaskAndPower(mask, power > 0);
      if (current !== target) {
        setBlockInternal(node.x, node.y, node.z, target, {
          skipMechanics: true,
          suppressDebris: true,
        });
      }
    }

    for (const repeater of repeaters) {
      const orientation = getRepeaterOrientation(repeater.type);
      if (!orientation) {
        continue;
      }
      const inputX = repeater.x - orientation.dir[0];
      const inputY = repeater.y - orientation.dir[1];
      const inputZ = repeater.z - orientation.dir[2];
      const powered = isBlockPoweredAt(inputX, inputY, inputZ);
      const isOn = isRepeaterPowered(repeater.type);
      const key = `${repeater.x},${repeater.y},${repeater.z}`;
      if (powered === isOn) {
        const existing = repeaterEvents.get(key);
        if (existing && existing.powered !== powered) {
          repeaterEvents.delete(key);
        }
        continue;
      }
      const delay = repeaterDelayByPos.get(key) ?? 1;
      const ticks = Math.max(1, Math.floor(delay * 2));
      repeaterEvents.set(key, {
        powered,
        ticksRemaining: ticks,
      });
    }
  }

  function isBlockPoweredAt(x, y, z) {
    for (const [dx, dy, dz] of CARDINAL_OFFSETS) {
      const nx = x + dx;
      const ny = y + dy;
      const nz = z + dz;
      const type = getBlock(nx, ny, nz);
      if (type === BLOCK_TYPES.REDSTONE_BLOCK) {
        return true;
      }
      if (type === BLOCK_TYPES.LEVER_ON && leverPowersTarget(nx, ny, nz, x, y, z)) {
        return true;
      }
      if (
        isRedstoneDust(type) &&
        isRedstoneDustPowered(type) &&
        dustPowersTarget(nx, ny, nz, x, y, z, type)
      ) {
        return true;
      }
      if (isRepeater(type)) {
        const orientation = getRepeaterOrientation(type);
        if (
          orientation &&
          isRepeaterPowered(type) &&
          nx + orientation.dir[0] === x &&
          ny + orientation.dir[1] === y &&
          nz + orientation.dir[2] === z
        ) {
          return true;
        }
      }
    }
    return false;
  }

  function isBlockStronglyPowered(x, y, z) {
    for (const [dx, dy, dz] of CARDINAL_OFFSETS) {
      const nx = x + dx;
      const ny = y + dy;
      const nz = z + dz;
      const type = getBlock(nx, ny, nz);
      if (type === BLOCK_TYPES.REDSTONE_BLOCK) {
        return true;
      }
      if (type === BLOCK_TYPES.LEVER_ON && leverPowersTarget(nx, ny, nz, x, y, z)) {
        return true;
      }
      if (isRepeater(type)) {
        const orientation = getRepeaterOrientation(type);
        if (
          orientation &&
          isRepeaterPowered(type) &&
          nx + orientation.dir[0] === x &&
          ny + orientation.dir[1] === y &&
          nz + orientation.dir[2] === z
        ) {
          return true;
        }
      }
    }
    return false;
  }

  function isPistonPowered(x, y, z, facingDir) {
    if (isBlockPoweredAt(x, y + 1, z)) {
      return true;
    }
    for (const [dx, dy, dz] of CARDINAL_OFFSETS) {
      if (dx === facingDir[0] && dy === facingDir[1] && dz === facingDir[2]) {
        continue;
      }
      const nx = x + dx;
      const ny = y + dy;
      const nz = z + dz;
      const neighbor = getBlock(nx, ny, nz);
      if (
        neighbor === BLOCK_TYPES.REDSTONE_BLOCK ||
        (neighbor === BLOCK_TYPES.LEVER_ON && leverPowersTarget(nx, ny, nz, x, y, z)) ||
        (isRedstoneDust(neighbor) &&
          isRedstoneDustPowered(neighbor) &&
          dustPowersTarget(nx, ny, nz, x, y, z, neighbor))
      ) {
        return true;
      }
      if (isRepeater(neighbor)) {
        const orientation = getRepeaterOrientation(neighbor);
        if (
          orientation &&
          isRepeaterPowered(neighbor) &&
          nx + orientation.dir[0] === x &&
          ny + orientation.dir[1] === y &&
          nz + orientation.dir[2] === z
        ) {
          return true;
        }
      }
    }
    return false;
  }

  function extendPiston(x, y, z, orientation) {
    const [dx, dy, dz] = orientation.dir;
    const pushLine = [];
    for (let step = 1; step <= 13; step += 1) {
      const tx = x + dx * step;
      const ty = y + dy * step;
      const tz = z + dz * step;
      const type = getBlock(tx, ty, tz);
      if (type === BLOCK_TYPES.AIR) {
        break;
      }
      if (!isMovableByPiston(type)) {
        return false;
      }
      pushLine.push({ x: tx, y: ty, z: tz, type });
      if (pushLine.length > 12) {
        return false;
      }
    }

    for (let index = pushLine.length - 1; index >= 0; index -= 1) {
      const block = pushLine[index];
      setBlockInternal(
        block.x + dx,
        block.y + dy,
        block.z + dz,
        block.type,
        { skipMechanics: true, suppressDebris: true },
      );
    }

    if (pushLine.length > 0) {
      const first = pushLine[0];
      setBlockInternal(first.x, first.y, first.z, orientation.head, {
        skipMechanics: true,
        suppressDebris: true,
      });
    } else {
      setBlockInternal(x + dx, y + dy, z + dz, orientation.head, {
        skipMechanics: true,
        suppressDebris: true,
      });
    }

    setBlockInternal(x, y, z, orientation.extended, {
      skipMechanics: true,
      suppressDebris: true,
    });
    saveDirty = true;
    saveNow();
    return true;
  }

  function retractStickyPiston(x, y, z, orientation) {
    const [dx, dy, dz] = orientation.dir;
    const headX = x + dx;
    const headY = y + dy;
    const headZ = z + dz;
    const frontX = x + dx * 2;
    const frontY = y + dy * 2;
    const frontZ = z + dz * 2;
    const frontType = getBlock(frontX, frontY, frontZ);

    if (getBlock(headX, headY, headZ) === orientation.head) {
      setBlockInternal(headX, headY, headZ, BLOCK_TYPES.AIR, {
        skipMechanics: true,
        suppressDebris: true,
      });
    }

    if (isMovableByPiston(frontType) && frontType !== BLOCK_TYPES.AIR) {
      setBlockInternal(headX, headY, headZ, frontType, {
        skipMechanics: true,
        suppressDebris: true,
      });
      setBlockInternal(frontX, frontY, frontZ, BLOCK_TYPES.AIR, {
        skipMechanics: true,
        suppressDebris: true,
      });
    }

    setBlockInternal(x, y, z, orientation.retracted, {
      skipMechanics: true,
      suppressDebris: true,
    });
    saveDirty = true;
    saveNow();
    return true;
  }

  function worldPositionFromChunkIndex(chunk, index) {
    const slice = CHUNK_SIZE * CHUNK_SIZE;
    const y = Math.floor(index / slice);
    const sliceOffset = index - y * slice;
    const z = Math.floor(sliceOffset / CHUNK_SIZE);
    const x = sliceOffset - z * CHUNK_SIZE;
    return {
      x: chunk.cx * CHUNK_SIZE + x,
      y,
      z: chunk.cz * CHUNK_SIZE + z,
    };
  }

  function updateSave(delta) {
    if (!saveDirty) {
      return;
    }
    saveCooldown -= delta;
    if (saveCooldown <= 0) {
      saveNow();
    }
  }

  function saveNow() {
    try {
      saveDirty = false;
      saveCooldown = 0.45;
      const payload = {
        version: 1,
        edits: Array.from(edits.entries()).map(([key, id]) => ({ key, id })),
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch (error) {
      console.warn("Could not save voxel state", error);
      saveDirty = true;
      saveCooldown = 1.5;
    }
  }

  function getBlockIconDataUrl(blockType) {
    const materials = blockMaterials.get(blockType);
    if (!materials || materials.length === 0) {
      return null;
    }
    const map = materials[0]?.map;
    const image = map?.image;
    if (!image || typeof image.toDataURL !== "function") {
      return null;
    }
    try {
      return image.toDataURL("image/png");
    } catch (error) {
      return null;
    }
  }

  function leverPowersTarget(leverX, leverY, leverZ, targetX, targetY, targetZ) {
    const attach = resolveLeverAttach(leverX, leverY, leverZ);
    if (targetX === leverX + attach.x && targetY === leverY + attach.y && targetZ === leverZ + attach.z) {
      return true;
    }
    if (targetX === leverX && targetY === leverY && targetZ === leverZ) {
      return true;
    }
    return false;
  }

  function resolveLeverAttach(leverX, leverY, leverZ) {
    const key = `${leverX},${leverY},${leverZ}`;
    const saved = leverAttachByPos.get(key);
    if (saved) {
      return saved;
    }
    const candidates = [
      { x: 0, y: -1, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: -1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: 0, y: 0, z: -1 },
    ];
    for (const candidate of candidates) {
      if (
        isCollisionSolidType(
          getBlock(leverX + candidate.x, leverY + candidate.y, leverZ + candidate.z),
        )
      ) {
        leverAttachByPos.set(key, candidate);
        return candidate;
      }
    }
    return { x: 0, y: -1, z: 0 };
  }

  function getDustConnectionMask(x, y, z) {
    let ns = false;
    let ew = false;
    for (const [dx, dy, dz] of CARDINAL_OFFSETS) {
      if (dy !== 0) {
        continue;
      }
      const nx = x + dx;
      const ny = y + dy;
      const nz = z + dz;
      const type = getBlock(nx, ny, nz);
      let connects = false;
      if (isRedstoneDust(type) || type === BLOCK_TYPES.REDSTONE_BLOCK) {
        connects = true;
      } else if (type === BLOCK_TYPES.LEVER_ON || type === BLOCK_TYPES.LEVER_OFF) {
        connects = true;
      } else if (isRepeater(type)) {
        const orientation = getRepeaterOrientation(type);
        if (orientation) {
          if (
            nx + orientation.dir[0] === x &&
            ny + orientation.dir[1] === y &&
            nz + orientation.dir[2] === z
          ) {
            connects = true;
          }
          if (
            nx - orientation.dir[0] === x &&
            ny - orientation.dir[1] === y &&
            nz - orientation.dir[2] === z
          ) {
            connects = true;
          }
        }
      }
      if (!connects) {
        continue;
      }
      if (dx !== 0) {
        ew = true;
      } else if (dz !== 0) {
        ns = true;
      }
    }
    return { ns, ew };
  }

  function rebuildAllChunks() {
    for (const key of chunks.keys()) {
      dirtyChunks.add(key);
    }
    flushDirtyChunks();
  }

  function getDebugStats() {
    let meshCount = 0;
    for (const chunk of chunks.values()) {
      meshCount += chunk.meshes.size;
    }
    return {
      chunkCount: chunks.size,
      meshCount,
      dirtyCount: dirtyChunks.size,
      debrisCount: debris.length,
      editCount: edits.size,
      worldMs: perf.worldMs,
      chunkMs: perf.chunkMs,
      meshMs: perf.meshMs,
      blockMs: perf.blockMs,
      chunkCreates: perf.chunkCreates,
      chunkDestroys: perf.chunkDestroys,
    };
  }

  function createBlockMaterials() {
    const map = new Map();
    for (const [blockId, settings] of Object.entries(BLOCK_META)) {
      const textureSet = createBlockTextureSet(settings.kind);
      map.set(Number(blockId), textureSet.materials);
    }
    return map;
  }

  function spawnParticleBurst(x, y, z, blockType) {
    const materials = blockMaterials.get(blockType);
    const baseMaterial = Array.isArray(materials) ? materials[0] : materials;
    if (!baseMaterial) {
      return;
    }

    const texture = baseMaterial.map?.clone?.() ?? null;
    if (texture) {
      texture.center.set(0.5, 0.5);
      texture.needsUpdate = true;
    }

    for (let index = 0; index < 28; index += 1) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: texture,
          color: baseMaterial.color?.clone?.() ?? new THREE.Color(0xffffff),
          transparent: true,
          opacity: 0.95,
          depthWrite: false,
          depthTest: true,
          fog: true,
        }),
      );
      sprite.scale.setScalar(0.6 + Math.random() * 0.8);
      sprite.position.set(
        x + 0.5 + (Math.random() - 0.5) * 0.36,
        y + 0.45 + (Math.random() - 0.5) * 0.36,
        z + 0.5 + (Math.random() - 0.5) * 0.36,
      );
      scene.add(sprite);
      debris.push({
        mesh: sprite,
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 0.9,
          0.7 + Math.random() * 0.9,
          (Math.random() - 0.5) * 0.9,
        ),
        life: 0.8 + Math.random() * 0.7,
      });
    }
    renderer.notifySceneChanged();
  }

  function updateDebris(delta) {
    for (let index = debris.length - 1; index >= 0; index -= 1) {
      const piece = debris[index];
      piece.life -= delta;
      piece.velocity.y -= 5.5 * delta;
      piece.mesh.position.addScaledVector(piece.velocity, delta);
      piece.mesh.material.opacity = Math.max(0, piece.life / 1.5);
      piece.velocity.multiplyScalar(Math.pow(0.985, delta * 60));
      piece.mesh.position.y = Math.max(piece.mesh.position.y, 0.02);

      if (piece.life <= 0) {
        scene.remove(piece.mesh);
        piece.mesh.material?.dispose?.();
        debris.splice(index, 1);
      }
    }
  }

}

const CARDINAL_OFFSETS = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

function getPistonOrientation(type) {
  return PISTON_ORIENTATIONS.find(
    (entry) => entry.retracted === type || entry.extended === type,
  );
}

function isPistonBase(type) {
  return PISTON_ORIENTATIONS.some((entry) => entry.retracted === type || entry.extended === type);
}

function isExtendedPiston(type) {
  return PISTON_ORIENTATIONS.some((entry) => entry.extended === type);
}

function isPistonHead(type) {
  return PISTON_ORIENTATIONS.some((entry) => entry.head === type);
}

function orientationForPlacement(normal, lookDirection) {
  if (lookDirection) {
    const lx = lookDirection.x ?? lookDirection[0] ?? 0;
    const ly = lookDirection.y ?? lookDirection[1] ?? 0;
    const lz = lookDirection.z ?? lookDirection[2] ?? -1;
    if (Math.abs(ly) > 0.72) {
      return ly > 0 ? PISTON_ORIENTATIONS[0] : PISTON_ORIENTATIONS[1];
    }
    const ax = Math.abs(lx);
    const az = Math.abs(lz);
    if (ax > az) {
      return lx > 0 ? PISTON_ORIENTATIONS[4] : PISTON_ORIENTATIONS[5];
    }
    return lz > 0 ? PISTON_ORIENTATIONS[2] : PISTON_ORIENTATIONS[3];
  }

  if (!normal) {
    return PISTON_ORIENTATIONS[2];
  }
  const nx = Math.round(normal.x ?? normal[0] ?? 0);
  const ny = Math.round(normal.y ?? normal[1] ?? 0);
  const nz = Math.round(normal.z ?? normal[2] ?? -1);
  const found = PISTON_ORIENTATIONS.find(
    (entry) => entry.dir[0] === nx && entry.dir[1] === ny && entry.dir[2] === nz,
  );
  return found ?? PISTON_ORIENTATIONS[2];
}

function repeaterOrientationForPlacement(lookDirection) {
  if (!lookDirection) {
    return REPEATER_ORIENTATIONS[0];
  }
  const lx = lookDirection.x ?? lookDirection[0] ?? 0;
  const lz = lookDirection.z ?? lookDirection[2] ?? -1;
  if (Math.abs(lx) > Math.abs(lz)) {
    return lx > 0 ? REPEATER_ORIENTATIONS[2] : REPEATER_ORIENTATIONS[3];
  }
  return lz > 0 ? REPEATER_ORIENTATIONS[0] : REPEATER_ORIENTATIONS[1];
}

function getRepeaterOrientation(type) {
  return REPEATER_ORIENTATIONS.find((entry) => entry.off === type || entry.on === type);
}

function isRepeater(type) {
  return REPEATER_ORIENTATIONS.some((entry) => entry.off === type || entry.on === type);
}

function isRepeaterPowered(type) {
  return REPEATER_ORIENTATIONS.some((entry) => entry.on === type);
}

function isRedstoneDust(type) {
  return (
    type === BLOCK_TYPES.REDSTONE_DUST_OFF ||
    type === BLOCK_TYPES.REDSTONE_DUST_ON ||
    type === BLOCK_TYPES.REDSTONE_DUST_OFF_NS ||
    type === BLOCK_TYPES.REDSTONE_DUST_ON_NS ||
    type === BLOCK_TYPES.REDSTONE_DUST_OFF_EW ||
    type === BLOCK_TYPES.REDSTONE_DUST_ON_EW ||
    type === BLOCK_TYPES.REDSTONE_DUST_OFF_CROSS ||
    type === BLOCK_TYPES.REDSTONE_DUST_ON_CROSS
  );
}

function isRedstoneDustPowered(type) {
  return (
    type === BLOCK_TYPES.REDSTONE_DUST_ON ||
    type === BLOCK_TYPES.REDSTONE_DUST_ON_NS ||
    type === BLOCK_TYPES.REDSTONE_DUST_ON_EW ||
    type === BLOCK_TYPES.REDSTONE_DUST_ON_CROSS
  );
}

function getDustMaskFromType(type) {
  if (type === BLOCK_TYPES.REDSTONE_DUST_OFF_NS || type === BLOCK_TYPES.REDSTONE_DUST_ON_NS) {
    return { ns: true, ew: false };
  }
  if (type === BLOCK_TYPES.REDSTONE_DUST_OFF_EW || type === BLOCK_TYPES.REDSTONE_DUST_ON_EW) {
    return { ns: false, ew: true };
  }
  if (type === BLOCK_TYPES.REDSTONE_DUST_OFF_CROSS || type === BLOCK_TYPES.REDSTONE_DUST_ON_CROSS) {
    return { ns: true, ew: true };
  }
  return { ns: false, ew: false };
}

function getDustTypeForMaskAndPower(mask, powered) {
  if (mask.ns && mask.ew) {
    return powered ? BLOCK_TYPES.REDSTONE_DUST_ON_CROSS : BLOCK_TYPES.REDSTONE_DUST_OFF_CROSS;
  }
  if (mask.ns) {
    return powered ? BLOCK_TYPES.REDSTONE_DUST_ON_NS : BLOCK_TYPES.REDSTONE_DUST_OFF_NS;
  }
  if (mask.ew) {
    return powered ? BLOCK_TYPES.REDSTONE_DUST_ON_EW : BLOCK_TYPES.REDSTONE_DUST_OFF_EW;
  }
  return powered ? BLOCK_TYPES.REDSTONE_DUST_ON : BLOCK_TYPES.REDSTONE_DUST_OFF;
}

function dustPowersTarget(dustX, dustY, dustZ, targetX, targetY, targetZ, dustType) {
  const dx = targetX - dustX;
  const dy = targetY - dustY;
  const dz = targetZ - dustZ;
  if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) !== 1) {
    return false;
  }
  if (dy !== 0) {
    return false;
  }
  const mask = getDustMaskFromType(dustType);
  if (dx !== 0) {
    return mask.ew;
  }
  if (dz !== 0) {
    return mask.ns;
  }
  return false;
}

function isLever(type) {
  return type === BLOCK_TYPES.LEVER_OFF || type === BLOCK_TYPES.LEVER_ON;
}

function isCollisionSolidType(type) {
  if (type === BLOCK_TYPES.AIR) {
    return false;
  }
  if (type === BLOCK_TYPES.WATER) {
    return false;
  }
  if (isLever(type) || isRedstoneDust(type) || isRepeater(type)) {
    return false;
  }
  return true;
}

function isFaceOccluder(type) {
  return (
    type !== BLOCK_TYPES.AIR &&
    type !== BLOCK_TYPES.WATER &&
    !isLever(type) &&
    !isRedstoneDust(type) &&
    !isRepeater(type)
  );
}

function isInteractableType(type) {
  return type !== BLOCK_TYPES.AIR;
}

function getBlockBounds(type) {
  if (isLever(type)) {
    return {
      minX: 0.34,
      maxX: 0.66,
      minY: 0.06,
      maxY: 0.62,
      minZ: 0.34,
      maxZ: 0.66,
    };
  }
  if (isRedstoneDust(type)) {
    return {
      minX: 0.03,
      maxX: 0.97,
      minY: 0,
      maxY: 0.08,
      minZ: 0.03,
      maxZ: 0.97,
    };
  }
  if (isRepeater(type)) {
    return {
      minX: 0.08,
      maxX: 0.92,
      minY: 0,
      maxY: 0.18,
      minZ: 0.08,
      maxZ: 0.92,
    };
  }
  if (isPistonHead(type)) {
    const orientation = getPistonOrientation(type);
    if (orientation) {
      const [dx, dy, dz] = orientation.dir;
      const thickness = 0.34;
      return {
        minX: dx > 0 ? 1 - thickness : 0,
        maxX: dx < 0 ? thickness : 1,
        minY: dy > 0 ? 1 - thickness : 0,
        maxY: dy < 0 ? thickness : 1,
        minZ: dz > 0 ? 1 - thickness : 0,
        maxZ: dz < 0 ? thickness : 1,
      };
    }
  }
  return {
    minX: 0,
    maxX: 1,
    minY: 0,
    maxY: 1,
    minZ: 0,
    maxZ: 1,
  };
}

function isMovableByPiston(type) {
  if (type === BLOCK_TYPES.AIR) {
    return true;
  }
  if (
    type === BLOCK_TYPES.WATER ||
    type === BLOCK_TYPES.LEAVES ||
    isPistonBase(type) ||
    isPistonHead(type) ||
    isRepeater(type) ||
    isRedstoneDust(type)
  ) {
    return false;
  }
  return true;
}

function getFaceUv(normal, corner) {
  const nx = normal[0];
  const ny = normal[1];
  const nz = normal[2];

  if (ny !== 0) {
    // Top/bottom: map X/Z plane.
    return {
      u: corner[0],
      v: ny > 0 ? 1 - corner[2] : corner[2],
    };
  }

  if (nx !== 0) {
    // East/west faces: map Z/Y plane with consistent horizontal orientation.
    return {
      u: nx > 0 ? 1 - corner[2] : corner[2],
      v: 1 - corner[1],
    };
  }

  // North/south faces: map X/Y plane with consistent horizontal orientation.
  return {
    u: nz > 0 ? corner[0] : 1 - corner[0],
    v: 1 - corner[1],
  };
}

function createBlockTextureSet(kind) {
  const size = 16;
  if (kind === "grass") {
    return {
      materials: [
        buildMaterial(createPixelTexture(size, grassTopPixel, false), {
          roughnessMap: createPixelTexture(size, (x, y) => {
            const value = 210 + ((x + y) % 2) * 6;
            return `rgb(${value},${value},${value})`;
          }, true),
          normalMap: createPixelTexture(size, subtleNormalPixel, true),
          roughness: 0.98,
          metalness: 0,
          color: new THREE.Color(0xffffff),
          hybridParallaxScale: 0.26,
          side: THREE.DoubleSide,
        }),
        buildMaterial(createPixelTexture(size, grassSidePixel, false), {
          roughnessMap: createPixelTexture(size, (x, y) => {
            const value = 205 + ((x + y) % 2) * 5;
            return `rgb(${value},${value},${value})`;
          }, true),
          normalMap: createPixelTexture(size, subtleNormalPixel, true),
          roughness: 0.96,
          metalness: 0,
          color: new THREE.Color(0xffffff),
          hybridParallaxScale: 0.22,
          side: THREE.DoubleSide,
        }),
        buildMaterial(createPixelTexture(size, dirtPixel, false), {
          roughnessMap: createPixelTexture(size, (x, y) => {
            const value = 220 + ((x + y) % 2) * 4;
            return `rgb(${value},${value},${value})`;
          }, true),
          normalMap: createPixelTexture(size, subtleNormalPixel, true),
          roughness: 1,
          metalness: 0,
          color: new THREE.Color(0xffffff),
          hybridParallaxScale: 0.24,
          side: THREE.DoubleSide,
        }),
      ],
    };
  }
  if (kind === "sand") {
    return {
      materials: [
        buildMaterial(createPixelTexture(size, sandPixel, false), {
          roughnessMap: createPixelTexture(size, (x, y) => {
            const value = 225 + ((x + y) % 3) * 3;
            return `rgb(${value},${value},${value})`;
          }, true),
          normalMap: createPixelTexture(size, subtleNormalPixel, true),
          roughness: 1,
          metalness: 0,
          color: new THREE.Color(0xffffff),
          hybridParallaxScale: 0.18,
          side: THREE.DoubleSide,
        }),
      ],
    };
  }
  if (kind === "gravel") {
    return {
      materials: [
        buildMaterial(createPixelTexture(size, gravelPixel, false), {
          roughnessMap: createPixelTexture(size, (x, y) => {
            const value = 205 + ((x * 5 + y * 3) % 4) * 5;
            return `rgb(${value},${value},${value})`;
          }, true),
          normalMap: createPixelTexture(size, subtleNormalPixel, true),
          roughness: 1,
          metalness: 0,
          color: new THREE.Color(0xffffff),
          hybridParallaxScale: 0.2,
          side: THREE.DoubleSide,
        }),
      ],
    };
  }
  if (kind === "log") {
    return {
      materials: [
        buildMaterial(createPixelTexture(size, logEndPixel, false), {
          roughness: 0.9,
          hybridParallaxScale: 0.18,
          side: THREE.DoubleSide,
        }),
        buildMaterial(createPixelTexture(size, logSidePixel, false), {
          roughness: 0.92,
          hybridParallaxScale: 0.16,
          side: THREE.DoubleSide,
        }),
        buildMaterial(createPixelTexture(size, logEndPixel, false), {
          roughness: 0.9,
          hybridParallaxScale: 0.18,
          side: THREE.DoubleSide,
        }),
      ],
    };
  }
  if (kind === "leaves") {
    return {
      materials: [
        buildMaterial(createPixelTexture(size, leafPixel, false), {
          roughness: 0.98,
          metalness: 0,
          color: new THREE.Color(0xffffff),
          transparent: true,
          opacity: 0.92,
          alphaTest: 0.08,
          hybridParallaxScale: 0.08,
          side: THREE.DoubleSide,
        }),
      ],
    };
  }
  if (kind === "water") {
    return {
      materials: [
        buildMaterial(createPixelTexture(size, waterPixel, false), {
          roughness: 0.12,
          metalness: 0,
          color: new THREE.Color(0xa9d7ff),
          transparent: true,
          opacity: 0.62,
          alphaTest: 0.02,
          hybridParallaxScale: 0.03,
          side: THREE.DoubleSide,
        }),
      ],
    };
  }
  if (kind.startsWith("sticky_piston_")) {
    return {
      materials: [
        buildMaterial(createPixelTexture(size, (x, y) => pistonFrontPixel(kind, x, y), false), {
          roughness: 0.82,
          hybridParallaxScale: 0.2,
        }),
        buildMaterial(createPixelTexture(size, (x, y) => pistonSidePixel(kind, x, y), false), {
          roughness: 0.9,
          hybridParallaxScale: 0.16,
        }),
        buildMaterial(createPixelTexture(size, (x, y) => pistonBackPixel(x, y), false), {
          roughness: 0.88,
          hybridParallaxScale: 0.16,
        }),
      ],
    };
  }
  if (kind.startsWith("piston_head_")) {
    return {
      materials: [
        buildMaterial(createPixelTexture(size, (x, y) => pistonHeadFacePixel(x, y), false), {
          roughness: 0.8,
          hybridParallaxScale: 0.16,
        }),
        buildMaterial(createPixelTexture(size, (x, y) => pistonHeadSidePixel(x, y), false), {
          roughness: 0.86,
          hybridParallaxScale: 0.12,
        }),
        buildMaterial(createPixelTexture(size, (x, y) => pistonRodPixel(x, y), false), {
          roughness: 0.78,
          hybridParallaxScale: 0.1,
        }),
      ],
    };
  }
  if (kind.startsWith("repeater_")) {
    return {
      materials: [
        buildMaterial(createPixelTexture(size, (x, y) => repeaterPixel(kind, x, y), false), {
          roughness: 0.82,
          hybridParallaxScale: 0.14,
        }),
        buildMaterial(createPixelTexture(size, (x, y) => repeaterSidePixel(x, y), false), {
          roughness: 0.92,
          hybridParallaxScale: 0.08,
        }),
        buildMaterial(createPixelTexture(size, (x, y) => repeaterBottomPixel(x, y), false), {
          roughness: 0.95,
          hybridParallaxScale: 0.08,
        }),
      ],
    };
  }
  if (kind.startsWith("lever_")) {
    return {
      materials: [
        buildMaterial(createPixelTexture(size, (x, y) => leverTopPixel(x, y, kind.endsWith("_on")), false), {
          roughness: 0.86,
          hybridParallaxScale: 0.12,
        }),
        buildMaterial(createPixelTexture(size, (x, y) => leverSidePixel(x, y, kind.endsWith("_on")), false), {
          roughness: 0.9,
          hybridParallaxScale: 0.08,
        }),
        buildMaterial(createPixelTexture(size, (x, y) => leverBottomPixel(x, y), false), {
          roughness: 0.92,
          hybridParallaxScale: 0.08,
        }),
      ],
    };
  }
  const map = createPixelTexture(size, (x, y) => blockAlbedoPixel(kind, x, y));

  const normalMap = createPixelTexture(
    size,
    (x, y) => {
      const dx = x % 2 === 0 ? 1 : -1;
      const dy = y % 2 === 0 ? 1 : -1;
      const r = 128 + dx * 10;
      const g = 128 + dy * 10;
      const b = 255;
      return `rgb(${r},${g},${b})`;
    },
    true,
  );

  const roughnessMap = createPixelTexture(
    size,
    (x, y) => {
      const value =
        kind === "glow"
          ? 110 + ((x + y) % 4) * 12
          : kind === "wood"
            ? 175 + ((x + y) % 3) * 10
            : kind === "stone"
              ? 200 + ((x * 3 + y * 5) % 3) * 8
              : 220 + ((x + y) % 2) * 6;
      return `rgb(${value},${value},${value})`;
    },
    true,
  );

  const heightMap = createPixelTexture(
    size,
    (x, y) => createHeightPixel(kind, x, y),
    true,
  );

  const emissiveMap =
    kind === "glow" || kind.startsWith("redstone_dust_on")
      ? createPixelTexture(size, (x, y) => {
          const edge = x === 0 || y === 0 || x === size - 1 || y === size - 1;
          if (kind.startsWith("redstone_dust_on")) {
            return edge ? "#220000" : mixedNoiseColor(x, y, "#ff6969", "#d33d3d", 0.4);
          }
          return edge ? "#6c4a12" : mixedNoiseColor(x, y, "#fff0b0", "#f0d36c", 0.16);
        })
      : null;

  const emissive =
    kind === "glow"
      ? new THREE.Color(0xffd285)
      : kind.startsWith("redstone_dust_on")
        ? new THREE.Color(0xff3f3f)
        : new THREE.Color(0x000000);
  const emissiveIntensity = kind === "glow" ? 1.15 : kind.startsWith("redstone_dust_on") ? 0.45 : 0;
  const roughness =
    kind === "glow"
      ? 0.36
      : kind === "wood"
        ? 0.84
        : kind === "stone"
          ? 0.94
          : kind.startsWith("repeater_")
            ? 0.86
            : kind.startsWith("redstone_")
              ? 0.8
              : 1;
  const metalness = kind === "glow" ? 0.05 : 0;
  const color = new THREE.Color(0xffffff);

  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  normalMap.anisotropy = 2;
  roughnessMap.anisotropy = 2;
  if (emissiveMap) {
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }

  return {
    materials: [
      buildMaterial(map, {
        normalMap,
        roughnessMap,
        heightMap,
        emissiveMap,
        emissive,
        emissiveIntensity,
        roughness,
        metalness,
        color,
        hybridParallaxScale:
          kind === "glow" ? 0.2 : kind === "wood" ? 0.28 : kind === "stone" ? 0.22 : 0.24,
        side: THREE.DoubleSide,
      }),
    ],
  };
}

function buildMaterial(map, options = {}) {
  const heightMap =
    options.heightMap ??
    createPixelTexture(16, (x, y) => genericHeightPixel(x, y), true);
  const material = new THREE.MeshStandardMaterial({
    map,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    alphaTest: options.alphaTest ?? 0,
    normalMap: options.normalMap ?? null,
    roughnessMap: options.roughnessMap ?? null,
    displacementMap: heightMap,
    displacementScale: 0,
    emissiveMap: options.emissiveMap ?? null,
    emissive: options.emissive ?? new THREE.Color(0x000000),
    emissiveIntensity: options.emissiveIntensity ?? 0,
    roughness: options.roughness ?? 1,
    metalness: options.metalness ?? 0,
    color: options.color ?? new THREE.Color(0xffffff),
    side: options.side ?? THREE.DoubleSide,
  });
  material.userData.hybridParallaxHeightMap = heightMap;
  material.userData.hybridParallaxScale = options.hybridParallaxScale ?? 0.24;
  return material;
}

function grassTopPixel(x, y) {
  if (x < 2 || x > 13 || y < 2 || y > 13) {
    return "#6cbc43";
  }
  return mixedNoiseColor(x, y, "#7fcf52", "#68b93f", 0.3);
}

function grassSidePixel(x, y) {
  if (y < 4) {
    return mixedNoiseColor(x, y, "#705036", "#5b3f29", 0.2);
  }
  if (y < 6) {
    return "#6bb13f";
  }
  return mixedNoiseColor(x, y, "#74bc43", "#5da136", 0.24);
}

function dirtPixel(x, y) {
  return mixedNoiseColor(x, y, "#6f4f31", "#5a3f26", 0.26);
}

function sandPixel(x, y) {
  const grain = hash2D(x * 5 + 3, y * 7 + 9) > 0.6;
  if (grain) {
    return mixedNoiseColor(x, y, "#f3e0b1", "#e5c97f", 0.35);
  }
  return mixedNoiseColor(x, y, "#e6d39f", "#d7bc73", 0.28);
}

function gravelPixel(x, y) {
  const stone = hash2D(x * 11 + 2, y * 13 + 4) > 0.7;
  if (stone) {
    return mixedNoiseColor(x, y, "#b3b1aa", "#96938d", 0.5);
  }
  return mixedNoiseColor(x, y, "#8e8b84", "#75716b", 0.36);
}

function logSidePixel(x, y) {
  const ring = x % 4 < 2;
  const bark = ring ? "#9b6b3d" : "#7b4f2a";
  const groove = y % 5 === 0 ? "#5e4024" : bark;
  return mixedNoiseColor(x, y, groove, "#4c321d", 0.22);
}

function logEndPixel(x, y) {
  const ring = ((x - 8) * (x - 8) + (y - 8) * (y - 8)) < 9;
  if (ring) {
    return mixedNoiseColor(x, y, "#c39a5c", "#a7773a", 0.5);
  }
  return mixedNoiseColor(x, y, "#a26f39", "#7d5228", 0.34);
}

function leafPixel(x, y) {
  const speck = hash2D(x * 19 + 5, y * 23 + 7) > 0.72;
  if (speck) {
    return mixedNoiseColor(x, y, "#66a445", "#4f8a31", 0.42);
  }
  const vein = x === 7 || x === 8 || y === 7 || y === 8;
  return mixedNoiseColor(x, y, vein ? "#4f8630" : "#71b24c", vein ? "#3f6e25" : "#5e9a39", 0.34);
}

function waterPixel(x, y) {
  const ripple = ((x + y) % 3 === 0) || hash2D(x * 7 + 1, y * 9 + 3) > 0.82;
  if (ripple) {
    return mixedNoiseColor(x, y, "#8fd8ff", "#67b4e8", 0.55);
  }
  return mixedNoiseColor(x, y, "#6fb6e8", "#4b8fc4", 0.4);
}

function blockAlbedoPixel(kind, x, y) {
  if (kind.startsWith("sticky_piston_ext_")) {
    return pistonPixel(kind, x, y, true);
  }
  if (kind.startsWith("sticky_piston_")) {
    return pistonPixel(kind, x, y, false);
  }
  if (kind.startsWith("piston_head_")) {
    return pistonHeadPixel(x, y);
  }
  if (kind === "lever_off") {
    return leverPixel(x, y, false);
  }
  if (kind === "lever_on") {
    return leverPixel(x, y, true);
  }
  if (kind.startsWith("redstone_dust_off")) {
    return redstoneDustPixel(kind, x, y, false);
  }
  if (kind.startsWith("redstone_dust_on")) {
    return redstoneDustPixel(kind, x, y, true);
  }
  if (kind.startsWith("repeater_")) {
    return repeaterPixel(kind, x, y);
  }
  switch (kind) {
    case "dirt":
      return mixedNoiseColor(x, y, "#6c4b2d", "#563a22", 0.24);
    case "stone":
      return stonePixel(x, y);
    case "wood":
      return woodPixel(x, y);
    case "glow":
      return glowPixel(x, y);
    case "redstone_block":
      return redstoneBlockPixel(x, y);
    case "sand":
      return sandPixel(x, y);
    case "gravel":
      return gravelPixel(x, y);
    case "log":
      return logSidePixel(x, y);
    case "leaves":
      return leafPixel(x, y);
    case "water":
      return waterPixel(x, y);
    default:
      return "#ffffff";
  }
}

function stonePixel(x, y) {
  const seam = ((x + y) % 7 === 0) || ((x * 3 + y) % 11 === 0);
  const chip = hash2D(x * 13 + 7, y * 17 + 11) > 0.86;
  if (chip) return mixedNoiseColor(x, y, "#c2cad2", "#a8b1bb", 0.5);
  if (seam) return mixedNoiseColor(x, y, "#a4adb7", "#8e97a1", 0.45);
  return mixedNoiseColor(x, y, "#7f8994", "#69737e", 0.33);
}

function woodPixel(x, y) {
  const band = (x % 6 === 0 || x % 6 === 1) ? "#c08b56" : "#9f6f44";
  const growthRing = y % 8 === 0 ? "#7d542f" : band;
  return mixedNoiseColor(x, y, growthRing, "#6e4a2b", 0.2);
}

function glowPixel(x, y) {
  const edge = x < 2 || y < 2 || x > 13 || y > 13;
  if (edge) return mixedNoiseColor(x, y, "#a77939", "#875f2d", 0.26);
  const hotspot = x >= 5 && x <= 10 && y >= 5 && y <= 10;
  if (hotspot) return mixedNoiseColor(x, y, "#fff4bf", "#ffe89d", 0.35);
  return mixedNoiseColor(x, y, "#ffe7a0", "#f7cf7f", 0.22);
}

function createHeightPixel(kind, x, y) {
  if (kind.startsWith("sticky_piston")) {
    return mixedNoiseColor(x, y, "#a8a8a8", "#5e5e5e", 0.3);
  }
  if (kind.startsWith("piston_head")) {
    return mixedNoiseColor(x, y, "#cccccc", "#666666", 0.28);
  }
  if (kind.startsWith("lever_")) {
    return mixedNoiseColor(x, y, "#b9b9b9", "#4d4d4d", 0.3);
  }
  if (kind === "redstone_block") {
    return mixedNoiseColor(x, y, "#e5e5e5", "#7c7c7c", 0.3);
  }
  if (kind.startsWith("redstone_dust_on")) {
    return mixedNoiseColor(x, y, "#a5a5a5", "#626262", 0.2);
  }
  if (kind.startsWith("redstone_dust_off")) {
    return mixedNoiseColor(x, y, "#838383", "#4c4c4c", 0.16);
  }
  if (kind.startsWith("repeater_")) {
    return mixedNoiseColor(x, y, "#aaaaaa", "#5e5e5e", 0.25);
  }
  switch (kind) {
    case "grass":
      return x < 2 || x > 13 || y < 2 || y > 13
        ? "#2e2e2e"
        : mixedNoiseColor(x, y, "#a6a6a6", "#5d5d5d", 0.4);
    case "dirt":
      return mixedNoiseColor(x, y, "#8b8b8b", "#4c4c4c", 0.38);
    case "stone":
      return mixedNoiseColor(x, y, "#d6d6d6", "#686868", 0.32);
    case "wood":
      return x % 4 < 2
        ? mixedNoiseColor(x, y, "#a5a5a5", "#676767", 0.3)
        : mixedNoiseColor(x, y, "#8a8a8a", "#505050", 0.3);
    case "glow":
      return mixedNoiseColor(x, y, "#f9f9f9", "#8d8d8d", 0.2);
    case "sand":
      return mixedNoiseColor(x, y, "#f5e4b9", "#dfc887", 0.22);
    case "gravel":
      return mixedNoiseColor(x, y, "#c7c3bc", "#8c8780", 0.3);
    case "log":
      return mixedNoiseColor(x, y, "#d2b17a", "#8f6338", 0.28);
    case "leaves":
      return mixedNoiseColor(x, y, "#78bb53", "#4f8d34", 0.26);
    case "water":
      return mixedNoiseColor(x, y, "#a8dcff", "#74bce6", 0.18);
    default:
      return mixedNoiseColor(x, y, "#d0d0d0", "#686868", 0.3);
  }
}

function genericHeightPixel(x, y) {
  const centered = 0.5 + (hash2D(x * 3, y * 3) - 0.5) * 0.9;
  const ridge = hash2D(x + y * 17, y + x * 19);
  const value = clamp(Math.round((centered * 0.72 + ridge * 0.28) * 255), 32, 240);
  return `rgb(${value},${value},${value})`;
}

function subtleNormalPixel(x, y) {
  const dx = x % 2 === 0 ? 1 : -1;
  const dy = y % 2 === 0 ? 1 : -1;
  const r = 128 + dx * 4;
  const g = 128 + dy * 4;
  return `rgb(${r},${g},255)`;
}

function pistonFrontPixel(kind, x, y) {
  const rim = x < 2 || y < 2 || x > 13 || y > 13;
  if (rim) return mixedNoiseColor(x, y, "#726b5a", "#5d5648", 0.34);
  const face = mixedNoiseColor(x, y, "#89bc66", "#739f57", 0.32);
  const center = x >= 5 && x <= 10 && y >= 5 && y <= 10;
  if (center) return mixedNoiseColor(x, y, "#a2d679", "#84bf62", 0.4);
  let arrow = false;
  if (kind.endsWith("_north")) {
    arrow = y <= 8 && Math.abs(x - 8) <= (8 - y) * 0.5;
  } else if (kind.endsWith("_south")) {
    arrow = y >= 7 && Math.abs(x - 8) <= (y - 7) * 0.5;
  } else if (kind.endsWith("_west")) {
    arrow = x <= 8 && Math.abs(y - 8) <= (8 - x) * 0.5;
  } else if (kind.endsWith("_east")) {
    arrow = x >= 7 && Math.abs(y - 8) <= (x - 7) * 0.5;
  } else if (kind.endsWith("_up")) {
    arrow = y <= 8 && Math.abs(x - 8) <= (8 - y) * 0.5;
  } else if (kind.endsWith("_down")) {
    arrow = y >= 7 && Math.abs(x - 8) <= (y - 7) * 0.5;
  }
  if (arrow) return mixedNoiseColor(x, y, "#2a3a24", "#3f5535", 0.48);
  return face;
}

function pistonSidePixel(kind, x, y) {
  const frame = x < 1 || y < 1 || x > 14 || y > 14;
  if (frame) return mixedNoiseColor(x, y, "#786f5d", "#605646", 0.3);
  const slat = (y % 4 === 0 || y % 4 === 1);
  if (slat) return mixedNoiseColor(x, y, "#94896f", "#7a705a", 0.25);
  if (kind.startsWith("sticky_piston_ext_") && x >= 6 && x <= 9) {
    return mixedNoiseColor(x, y, "#789063", "#5f754f", 0.32);
  }
  return mixedNoiseColor(x, y, "#9f967b", "#867d66", 0.3);
}

function pistonBackPixel(x, y) {
  const border = x < 2 || y < 2 || x > 13 || y > 13;
  if (border) {
    return mixedNoiseColor(x, y, "#625d50", "#4f4a40", 0.34);
  }
  const plate = mixedNoiseColor(x, y, "#8f8872", "#77705d", 0.28);
  const bolt = (x === 4 || x === 11) && (y === 4 || y === 11);
  if (bolt) {
    return "#4c473d";
  }
  return plate;
}

function pistonHeadFacePixel(x, y) {
  const border = x < 2 || y < 2 || x > 13 || y > 13;
  if (border) return mixedNoiseColor(x, y, "#6a8d4d", "#536f3d", 0.35);
  if (x >= 5 && x <= 10 && y >= 5 && y <= 10) return mixedNoiseColor(x, y, "#a3d67a", "#86bd61", 0.35);
  return mixedNoiseColor(x, y, "#8bbf66", "#73a455", 0.32);
}

function pistonHeadSidePixel(x, y) {
  const stripe = (x % 4 === 0 || x % 4 === 1);
  if (stripe) {
    return mixedNoiseColor(x, y, "#8f8873", "#797260", 0.25);
  }
  return mixedNoiseColor(x, y, "#6f6959", "#5a5447", 0.28);
}

function pistonRodPixel(x, y) {
  const core = x >= 5 && x <= 10 && y >= 5 && y <= 10;
  if (core) {
    return mixedNoiseColor(x, y, "#b6b2a2", "#9b9788", 0.2);
  }
  return mixedNoiseColor(x, y, "#7f7a6d", "#676357", 0.25);
}

function leverTopPixel(x, y, on) {
  const plate = y >= 11;
  if (plate) return mixedNoiseColor(x, y, "#7e705c", "#665947", 0.32);
  const stem = x >= 7 && x <= 8 && y >= 3 && y <= 12;
  if (stem) return mixedNoiseColor(x, y, "#d4cebd", "#b2ab99", 0.3);
  const tip = on && x >= 8 && x <= 10 && y <= 5;
  if (tip) return mixedNoiseColor(x, y, "#ff7e63", "#e05640", 0.35);
  return mixedNoiseColor(x, y, "#4f4a43", "#3f3b35", 0.24);
}

function leverSidePixel(x, y, on) {
  if (y >= 12) {
    return mixedNoiseColor(x, y, "#6d6454", "#595041", 0.28);
  }
  if (x >= 7 && x <= 8 && y >= 4) {
    return mixedNoiseColor(x, y, "#a9a494", "#908a7c", 0.25);
  }
  if (on && x >= 8 && y <= 6) {
    return mixedNoiseColor(x, y, "#f95c47", "#d84533", 0.32);
  }
  return mixedNoiseColor(x, y, "#504b44", "#433f39", 0.2);
}

function leverBottomPixel(x, y) {
  return mixedNoiseColor(x, y, "#534d43", "#443f37", 0.2);
}

function repeaterSidePixel(x, y) {
  const band = y % 3 === 0;
  if (band) {
    return mixedNoiseColor(x, y, "#8a8a8a", "#777777", 0.24);
  }
  return mixedNoiseColor(x, y, "#6f6f6f", "#5f5f5f", 0.2);
}

function repeaterBottomPixel(x, y) {
  return mixedNoiseColor(x, y, "#5a5a5a", "#4a4a4a", 0.18);
}

function pistonPixel(kind, x, y, extended) {
  const edge = x < 2 || y < 2 || x > 13 || y > 13;
  if (edge) {
    return mixedNoiseColor(x, y, "#6f6b5b", "#595546", 0.3);
  }
  const markerDark = "#425139";
  const markerLight = "#a9cf85";
  if (kind.endsWith("_north")) {
    if (y < 5 && x >= 6 && x <= 9) return markerLight;
    if (y >= 5 && y <= 8 && x >= 7 && x <= 8) return markerDark;
  } else if (kind.endsWith("_south")) {
    if (y > 10 && x >= 6 && x <= 9) return markerLight;
    if (y >= 8 && y <= 11 && x >= 7 && x <= 8) return markerDark;
  } else if (kind.endsWith("_west")) {
    if (x < 5 && y >= 6 && y <= 9) return markerLight;
    if (x >= 5 && x <= 8 && y >= 7 && y <= 8) return markerDark;
  } else if (kind.endsWith("_east")) {
    if (x > 10 && y >= 6 && y <= 9) return markerLight;
    if (x >= 8 && x <= 11 && y >= 7 && y <= 8) return markerDark;
  } else if (kind.endsWith("_up")) {
    if (y < 5 && x >= 6 && x <= 9) return markerLight;
    if (y >= 5 && y <= 8 && x >= 7 && x <= 8) return markerDark;
  } else if (kind.endsWith("_down")) {
    if (y > 10 && x >= 6 && x <= 9) return markerLight;
    if (y >= 8 && y <= 11 && x >= 7 && x <= 8) return markerDark;
  }
  if (extended && (x < 4 || x > 11 || y < 4 || y > 11)) {
    return mixedNoiseColor(x, y, "#7fb05c", "#65914b", 0.32);
  }
  return mixedNoiseColor(x, y, "#989f84", "#7f896f", 0.32);
}

function pistonHeadPixel(x, y) {
  const edge = x < 2 || y < 2 || x > 13 || y > 13;
  if (edge) {
    return mixedNoiseColor(x, y, "#6b8f4f", "#4f7138", 0.3);
  }
  return mixedNoiseColor(x, y, "#8cbc66", "#74a454", 0.28);
}

function leverPixel(x, y, on) {
  const shaft = x >= 7 && x <= 9 && y >= 3 && y <= 12;
  const base = y >= 12;
  if (base) {
    return mixedNoiseColor(x, y, "#7f735e", "#645947", 0.35);
  }
  if (shaft) {
    if (on && y < 7 && x >= 8) {
      return mixedNoiseColor(x, y, "#ef5e49", "#cb4432", 0.3);
    }
    return mixedNoiseColor(x, y, "#c8c2b1", "#a29b8a", 0.3);
  }
  return mixedNoiseColor(x, y, "#58524a", "#4a463f", 0.2);
}

function redstoneBlockPixel(x, y) {
  const edge = x < 2 || y < 2 || x > 13 || y > 13;
  if (edge) return mixedNoiseColor(x, y, "#7c1f25", "#5d151b", 0.35);
  return mixedNoiseColor(x, y, "#c93d48", "#a72b35", 0.3);
}

function redstoneDustPixel(kind, x, y, powered) {
  const dark = powered ? "#651313" : "#2d1717";
  const bright = powered ? "#ff5a56" : "#7b2c2c";
  const isNs = kind.endsWith("_ns");
  const isEw = kind.endsWith("_ew");
  const isCross = kind.endsWith("_cross");

  const nsLine = x >= 7 && x <= 8;
  const ewLine = y >= 7 && y <= 8;
  let wire = false;
  if (isCross || (!isNs && !isEw)) {
    wire = nsLine || ewLine;
  } else if (isNs) {
    wire = nsLine;
  } else if (isEw) {
    wire = ewLine;
  }

  const node = x >= 6 && x <= 9 && y >= 6 && y <= 9;
  const edgeGlow = powered && ((x + y) % 3 === 0);
  if (wire || node) {
    return mixedNoiseColor(
      x,
      y,
      edgeGlow ? "#ff8c85" : bright,
      powered ? "#d73933" : "#652d2d",
      powered ? 0.58 : 0.26,
    );
  }
  return mixedNoiseColor(x, y, dark, "#211616", 0.2);
}

function repeaterPixel(kind, x, y) {
  const powered = kind.endsWith("_on");
  const border = x < 2 || y < 2 || x > 13 || y > 13;
  if (border) return mixedNoiseColor(x, y, "#999999", "#7a7a7a", 0.3);
  const plate = mixedNoiseColor(x, y, "#dedede", "#c3c3c3", 0.24);
  const torch = powered ? "#ff5d57" : "#8f3333";
  let arrow = false;
  if (kind.includes("_north_")) {
    arrow = y <= 8 && Math.abs(x - 8) <= (8 - y) * 0.5;
  } else if (kind.includes("_south_")) {
    arrow = y >= 7 && Math.abs(x - 8) <= (y - 7) * 0.5;
  } else if (kind.includes("_west_")) {
    arrow = x <= 8 && Math.abs(y - 8) <= (8 - x) * 0.5;
  } else if (kind.includes("_east_")) {
    arrow = x >= 7 && Math.abs(y - 8) <= (x - 7) * 0.5;
  }
  if (arrow) return mixedNoiseColor(x, y, torch, powered ? "#ffc4bc" : "#a65b5b", powered ? 0.42 : 0.2);
  const torchPad = y >= 10 && y <= 12 && x >= 6 && x <= 10;
  if (torchPad) {
    return mixedNoiseColor(x, y, torch, powered ? "#ffc4bc" : "#a65b5b", powered ? 0.42 : 0.2);
  }
  return plate;
}

function getFaceMaterialIndex(blockType, normal) {
  if (blockType === BLOCK_TYPES.GRASS) {
    if (normal[1] > 0) return 0;
    if (normal[1] < 0) return 2;
    return 1;
  }
  if (isRepeater(blockType) || isLever(blockType)) {
    if (normal[1] > 0) return 0;
    if (normal[1] < 0) return 2;
    return 1;
  }
  if (isPistonBase(blockType) || isPistonHead(blockType)) {
    const orientation = getPistonOrientation(blockType);
    if (orientation) {
      const [dx, dy, dz] = orientation.dir;
      const nx = normal[0];
      const ny = normal[1];
      const nz = normal[2];
      if (nx === dx && ny === dy && nz === dz) {
        return 0;
      }
      if (nx === -dx && ny === -dy && nz === -dz) {
        return 2;
      }
      return 1;
    }
  }
  return 0;
}

function createPixelTexture(size, shader, linear = false) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  const imageData = context.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const color = parseColor(shader(x, y));
      const offset = (y * size + x) * 4;
      imageData.data[offset] = color[0];
      imageData.data[offset + 1] = color[1];
      imageData.data[offset + 2] = color[2];
      imageData.data[offset + 3] = 255;
    }
  }
  context.putImageData(imageData, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  return texture;
}

function mixedNoiseColor(x, y, a, b, factor) {
  const hash = hash2D(x, y);
  return hash < factor ? a : b;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function biomeFromNoise(value) {
  if (value < -0.18) {
    // Flatter grassy biome.
    return {
      continentalScale: 8,
      hillScale: 3.4,
      detailScale: 1.2,
      ridgeScale: 1.8,
      rockTopThreshold: 0.78,
      rockSubThreshold: 0.7,
    };
  }

  if (value > 0.28) {
    // Rocky high-variation biome.
    return {
      continentalScale: 11,
      hillScale: 7.4,
      detailScale: 2.5,
      ridgeScale: 4.2,
      rockTopThreshold: 0.54,
      rockSubThreshold: 0.47,
    };
  }

  // Transitional hills biome.
  return {
    continentalScale: 9.4,
    hillScale: 5.1,
    detailScale: 1.9,
    ridgeScale: 3.1,
    rockTopThreshold: 0.64,
    rockSubThreshold: 0.56,
  };
}

function moveTowards(current, target, maxDelta) {
  if (current < target) {
    return Math.min(target, current + maxDelta);
  }
  return Math.max(target, current - maxDelta);
}

function parseColor(input) {
  const color = new THREE.Color(input);
  return [
    Math.floor(color.r * 255),
    Math.floor(color.g * 255),
    Math.floor(color.b * 255),
  ];
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.edits)) {
      return null;
    }
    return parsed;
  } catch (error) {
    console.warn("Could not read saved voxel state", error);
    return null;
  }
}

function smoothNoise2D(x, z) {
  const x0 = Math.floor(x);
  const z0 = Math.floor(z);
  const x1 = x0 + 1;
  const z1 = z0 + 1;
  const sx = x - x0;
  const sz = z - z0;
  const n00 = hash2D(x0, z0);
  const n10 = hash2D(x1, z0);
  const n01 = hash2D(x0, z1);
  const n11 = hash2D(x1, z1);
  const ix0 = lerp(n00, n10, smoothStep(sx));
  const ix1 = lerp(n01, n11, smoothStep(sx));
  return lerp(ix0, ix1, smoothStep(sz));
}

function hash2D(x, y) {
  let value = x * 374761393 + y * 668265263;
  value = (value ^ (value >> 13)) * 1274126177;
  value ^= value >> 16;
  return (value & 0x7fffffff) / 0x7fffffff;
}

function smoothStep(t) {
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function ema(previous, value, alpha = 0.2) {
  if (!Number.isFinite(previous) || previous <= 0) {
    return value;
  }
  return previous + (value - previous) * alpha;
}

function chunkKey(cx, cz) {
  return `${cx},${cz}`;
}

function blockIndex(x, y, z) {
  return y * CHUNK_SIZE * CHUNK_SIZE + z * CHUNK_SIZE + x;
}

function worldToLocal(x, y, z) {
  return {
    x: ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE,
    y,
    z: ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE,
  };
}
