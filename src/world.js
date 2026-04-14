import * as CANNON from "cannon-es";

const FLOOR_SIZE = { x: 30, z: 30 };
const FLOOR_HEIGHT = 1;
const PLAYER_RADIUS = 0.55;

export function createWorld(renderer) {
  const world = new CANNON.World({
    gravity: new CANNON.Vec3(0, -20, 0),
  });

  world.broadphase = new CANNON.SAPBroadphase(world);
  world.allowSleep = true;
  world.defaultContactMaterial.friction = 0.4;
  world.defaultContactMaterial.restitution = 0.1;

  const renderables = [];
  const playerSpawn = new CANNON.Vec3(0, 4, 8);

  renderer.addFloor({
    size: FLOOR_SIZE,
    height: FLOOR_HEIGHT,
    materialKey: "floor",
  });

  const floorBody = new CANNON.Body({
    mass: 0,
    shape: new CANNON.Box(
      new CANNON.Vec3(FLOOR_SIZE.x * 0.5, FLOOR_HEIGHT * 0.5, FLOOR_SIZE.z * 0.5),
    ),
    position: new CANNON.Vec3(0, -FLOOR_HEIGHT * 0.5, 0),
  });
  world.addBody(floorBody);

  const playerBody = new CANNON.Body({
    mass: 7,
    shape: new CANNON.Sphere(PLAYER_RADIUS),
    material: new CANNON.Material("player"),
    position: playerSpawn.clone(),
  });

  playerBody.linearDamping = 0.28;
  playerBody.angularDamping = 0.35;
  playerBody.allowSleep = false;
  world.addBody(playerBody);

  const playerMesh = renderer.addSphere({
    radius: PLAYER_RADIUS,
    materialKey: "player",
    cameraCollision: false,
  });

  renderables.push({
    body: playerBody,
    mesh: playerMesh,
  });

  buildObstacleCourse(world, renderer, renderables);
  renderer.sync(renderables);

  let grounded = false;

  return {
    playerBody,
    playerMesh,
    playerSpawn,
    renderables,
    getEditableRenderables,

    step(deltaSeconds) {
      grounded = false;
      world.step(1 / 60, deltaSeconds, 3);

      for (const contact of world.contacts) {
        if (contact.bi !== playerBody && contact.bj !== playerBody) {
          continue;
        }

        const contactNormal = new CANNON.Vec3();

        if (contact.bi === playerBody) {
          contact.ni.negate(contactNormal);
        } else {
          contact.ni.copy(contactNormal);
        }

        if (contactNormal.y > 0.4) {
          grounded = true;
          break;
        }
      }

      renderer.sync(renderables);
    },

    isGrounded() {
      return grounded;
    },

    resetPlayer() {
      playerBody.position.copy(playerSpawn);
      playerBody.velocity.set(0, 0, 0);
      playerBody.angularVelocity.set(0, 0, 0);
      playerBody.quaternion.set(0, 0, 0, 1);
    },

    beginRenderableDrag(renderable) {
      if (!renderable || renderable.body === playerBody) {
        return false;
      }

      const body = renderable.body;
      renderable.__dragState = {
        type: body.type,
        position: body.position.clone(),
        quaternion: body.quaternion.clone(),
      };
      body.type = CANNON.Body.KINEMATIC;
      body.updateMassProperties();
      body.velocity.set(0, 0, 0);
      body.angularVelocity.set(0, 0, 0);
      body.wakeUp();
      return true;
    },

    tryMoveRenderable(renderable, targetPosition) {
      if (!renderable?.__dragState) {
        return false;
      }

      const body = renderable.body;
      const previous = body.position.clone();
      body.position.set(targetPosition.x, targetPosition.y, targetPosition.z);
      body.aabbNeedsUpdate = true;
      body.computeAABB();

      if (wouldClipBody(body)) {
        body.position.copy(previous);
        body.aabbNeedsUpdate = true;
        body.computeAABB();
        return false;
      }

      body.velocity.set(0, 0, 0);
      body.angularVelocity.set(0, 0, 0);
      return true;
    },

    endRenderableDrag(renderable, { confirm, originalPosition }) {
      if (!renderable?.__dragState) {
        return;
      }

      const body = renderable.body;
      if (!confirm && originalPosition) {
        body.position.copy(originalPosition);
      }

      body.quaternion.copy(renderable.__dragState.quaternion);
      body.type = renderable.__dragState.type;
      body.updateMassProperties();
      body.velocity.set(0, 0, 0);
      body.angularVelocity.set(0, 0, 0);
      body.wakeUp();
      delete renderable.__dragState;
    },
  };

  function getEditableRenderables() {
    return renderables.filter(
      (item) => item.body !== playerBody && item.body.mass > 0,
    );
  }

  function wouldClipBody(body) {
    for (const other of world.bodies) {
      if (other === body) {
        continue;
      }

      other.aabbNeedsUpdate = true;
      other.computeAABB();
      if (aabbOverlap(body.aabb, other.aabb)) {
        return true;
      }
    }

    return false;
  }
}

function aabbOverlap(a, b) {
  return (
    a.lowerBound.x < b.upperBound.x &&
    a.upperBound.x > b.lowerBound.x &&
    a.lowerBound.y < b.upperBound.y &&
    a.upperBound.y > b.lowerBound.y &&
    a.lowerBound.z < b.upperBound.z &&
    a.upperBound.z > b.lowerBound.z
  );
}

function buildObstacleCourse(world, renderer, renderables) {
  const platforms = [
    { x: -6, y: 0.9, z: -5, sx: 2.2, sy: 1.8, sz: 2.2, materialKey: "gold" },
    { x: -3.2, y: 1.35, z: -5, sx: 2.2, sy: 2.7, sz: 2.2, materialKey: "gold" },
    { x: -0.4, y: 1.8, z: -5, sx: 2.2, sy: 3.6, sz: 2.2, materialKey: "gold" },
  ];

  const dominoes = Array.from({ length: 8 }, (_, index) => ({
    x: 6.5 - index * 1.05,
    y: 1,
    z: 3,
    sx: 0.35,
    sy: 2,
    sz: 1,
    materialKey: "iron",
  }));

  const crates = [
    { x: 4.5, y: 0.75, z: -3, sx: 1.5, sy: 1.5, sz: 1.5, materialKey: "iron" },
    { x: 5.8, y: 0.75, z: -3, sx: 1.5, sy: 1.5, sz: 1.5, materialKey: "iron" },
    { x: 5.15, y: 2.3, z: -3, sx: 1.5, sy: 1.5, sz: 1.5, materialKey: "gold" },
  ];

  for (const box of [...platforms, ...dominoes, ...crates]) {
    addBox(world, renderer, renderables, box);
  }

  addCylinder(world, renderer, renderables, {
    position: { x: -7, y: 1.2, z: 5.4 },
    radiusTop: 1.1,
    radiusBottom: 1.1,
    height: 2.4,
    radialSegments: 18,
    materialKey: "gold",
    mass: 8,
  });

  addCylinder(world, renderer, renderables, {
    position: { x: -4.2, y: 0.9, z: 5.4 },
    radiusTop: 0.8,
    radiusBottom: 0.8,
    height: 1.8,
    radialSegments: 18,
    materialKey: "iron",
    mass: 5,
  });
}

function addBox(world, renderer, renderables, box) {
  const size = { x: box.sx, y: box.sy, z: box.sz };
  const mesh = renderer.addBox({
    size,
    materialKey: box.materialKey ?? "iron",
  });

  const body = new CANNON.Body({
    mass: box.mass ?? 4,
    shape: new CANNON.Box(
      new CANNON.Vec3(size.x * 0.5, size.y * 0.5, size.z * 0.5),
    ),
    position: new CANNON.Vec3(box.x, box.y, box.z),
  });

  body.allowSleep = true;
  body.sleepSpeedLimit = 0.12;
  body.sleepTimeLimit = 0.35;
  body.linearDamping = 0.08;
  body.angularDamping = 0.12;
  world.addBody(body);

  renderables.push({ body, mesh });
}

function addCylinder(world, renderer, renderables, options) {
  const mesh = renderer.addCylinder({
    radiusTop: options.radiusTop,
    radiusBottom: options.radiusBottom,
    height: options.height,
    radialSegments: options.radialSegments,
    materialKey: options.materialKey ?? "iron",
  });

  const shape = new CANNON.Cylinder(
    options.radiusTop,
    options.radiusBottom,
    options.height,
    options.radialSegments,
  );

  const orientation = new CANNON.Quaternion();
  orientation.setFromEuler(Math.PI * 0.5, 0, 0, "XYZ");
  const localQuaternion = new CANNON.Quaternion();
  localQuaternion.copy(orientation);

  const body = new CANNON.Body({
    mass: options.mass,
    position: new CANNON.Vec3(
      options.position.x,
      options.position.y,
      options.position.z,
    ),
  });

  body.addShape(shape, new CANNON.Vec3(), orientation);
  body.allowSleep = true;
  body.sleepSpeedLimit = 0.12;
  body.sleepTimeLimit = 0.35;
  body.linearDamping = 0.08;
  body.angularDamping = 0.12;

  world.addBody(body);
  renderables.push({
    body,
    mesh,
    localQuaternion,
  });
}
