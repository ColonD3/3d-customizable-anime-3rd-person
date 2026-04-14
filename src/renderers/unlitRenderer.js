import * as THREE from "three";

export function createUnlitRenderer(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute("aria-label", "Sandbox viewport");

  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x88bdf5);
  scene.fog = new THREE.Fog(0x88bdf5, 28, 70);

  const camera = new THREE.PerspectiveCamera(
    60,
    container.clientWidth / container.clientHeight,
    0.1,
    250,
  );

  const grid = new THREE.GridHelper(50, 50, 0x3e4f68, 0x243448);
  grid.position.y = 0.01;
  scene.add(grid);

  const entities = [];
  const cameraCollisionMeshes = [];

  return {
    camera,
    domElement: renderer.domElement,

    addFloor({ size, height, color, cameraCollision = true }) {
      const geometry = new THREE.BoxGeometry(size.x, height, size.z);
      const material = new THREE.MeshBasicMaterial({ color });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(0, -height * 0.5, 0);
      scene.add(mesh);
      entities.push(mesh);
      if (cameraCollision) {
        cameraCollisionMeshes.push(mesh);
      }
      return mesh;
    },

    addBox({ size, color, cameraCollision = true }) {
      const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
      const material = new THREE.MeshBasicMaterial({ color });
      return addMesh(scene, entities, cameraCollisionMeshes, geometry, material, cameraCollision);
    },

    addSphere({ radius, color, cameraCollision = true }) {
      const geometry = new THREE.SphereGeometry(radius, 28, 18);
      const material = new THREE.MeshBasicMaterial({ color });
      return addMesh(scene, entities, cameraCollisionMeshes, geometry, material, cameraCollision);
    },

    addCylinder({
      radiusTop,
      radiusBottom,
      height,
      radialSegments,
      color,
      cameraCollision = true,
    }) {
      const geometry = new THREE.CylinderGeometry(
        radiusTop,
        radiusBottom,
        height,
        radialSegments,
      );
      const material = new THREE.MeshBasicMaterial({ color });
      return addMesh(
        scene,
        entities,
        cameraCollisionMeshes,
        geometry,
        material,
        cameraCollision,
      );
    },

    sync(renderables) {
      for (const renderable of renderables) {
        renderable.mesh.position.copy(renderable.body.position);
        renderable.mesh.quaternion.copy(renderable.body.quaternion);
      }
    },

    setCameraPose(position, target) {
      camera.position.copy(position);
      camera.lookAt(target);
    },

    getCameraCollisionMeshes() {
      return cameraCollisionMeshes;
    },

    resize() {
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    },

    render() {
      renderer.render(scene, camera);
    },

    dispose() {
      renderer.dispose();

      for (const mesh of entities) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}

function addMesh(
  scene,
  entities,
  cameraCollisionMeshes,
  geometry,
  material,
  cameraCollision,
) {
  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);
  entities.push(mesh);
  if (cameraCollision) {
    cameraCollisionMeshes.push(mesh);
  }
  return mesh;
}
