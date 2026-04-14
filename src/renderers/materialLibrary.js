import * as THREE from "three";

const textureLoader = new THREE.TextureLoader();

export function createMaterialLibrary(renderer) {
  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  const placeholderMaterials = new Map([
    [
      "floor",
      new THREE.MeshPhysicalMaterial({
        color: 0x51606d,
        metalness: 0.08,
        roughness: 0.58,
        clearcoat: 0.94,
        clearcoatRoughness: 0.14,
      }),
    ],
    [
      "gold",
      new THREE.MeshPhysicalMaterial({
        color: 0xe3bf63,
        metalness: 1,
        roughness: 0.24,
      }),
    ],
    [
      "iron",
      new THREE.MeshPhysicalMaterial({
        color: 0x677180,
        metalness: 1,
        roughness: 0.68,
      }),
    ],
    [
      "player",
      new THREE.MeshPhysicalMaterial({
        color: 0xff7b54,
        roughness: 0.22,
        metalness: 0.08,
        clearcoat: 0.7,
        clearcoatRoughness: 0.14,
      }),
    ],
  ]);

  const textureCache = new Map();
  const imageCache = new Map();
  const trackedMeshes = [];

  const ready = initialize().catch((error) => {
    console.error("Material library failed to load", error);
  });

  return {
    ready,

    register(mesh, materialKey) {
      trackedMeshes.push({ mesh, materialKey });
      mesh.material = placeholderMaterials.get(materialKey) ?? placeholderMaterials.get("iron");
    },

    dispose() {
      for (const material of placeholderMaterials.values()) {
        disposeMaterial(material);
      }
    },
  };

  async function initialize() {
    const [floorMaterial, goldMaterial, ironMaterial] = await Promise.all([
      createFloorMaterial(maxAnisotropy),
      createGoldMaterial(maxAnisotropy),
      createIronMaterial(maxAnisotropy),
    ]);

    const playerMaterial = placeholderMaterials.get("player");
    playerMaterial.envMapIntensity = 1.45;

    replaceMaterial("floor", floorMaterial);
    replaceMaterial("gold", goldMaterial);
    replaceMaterial("iron", ironMaterial);
  }

  function replaceMaterial(materialKey, material) {
    const previous = placeholderMaterials.get(materialKey);
    placeholderMaterials.set(materialKey, material);

    for (const entry of trackedMeshes) {
      if (entry.materialKey === materialKey) {
        entry.mesh.material = material;
      }
    }

    disposeMaterial(previous);
  }

  async function createFloorMaterial(anisotropy) {
    const repeat = new THREE.Vector2(3.4, 3.4);
    const [map, normalMap, aoMap, bumpMap, roughnessMap] = await Promise.all([
      loadTexture("/assets/materials/carbon-fiber/metal_0047_color_2k.jpg", {
        anisotropy,
        repeat,
        color: true,
      }),
      loadTexture("/assets/materials/carbon-fiber/metal_0047_normal_opengl_2k.png", {
        anisotropy,
        repeat,
      }),
      loadTexture("/assets/materials/carbon-fiber/metal_0047_ao_2k.jpg", {
        anisotropy,
        repeat,
      }),
      loadTexture("/assets/materials/carbon-fiber/metal_0047_height_2k.png", {
        anisotropy,
        repeat,
      }),
      createCompositeTexture(
        "/assets/materials/carbon-fiber/metal_0047_roughness_2k.jpg",
        [
          {
            url: "/assets/materials/overlays/fingerprints/imperfection_0002_roughness_2k.jpg",
            alpha: 0.18,
            repeatX: 2,
            repeatY: 2,
            mode: "multiply",
          },
          {
            url: "/assets/materials/overlays/scratches/Scratches002_2K-PNG_Opacity.png",
            alpha: 0.15,
            repeatX: 3,
            repeatY: 3,
            mode: "screen",
          },
        ],
        { anisotropy, repeat },
      ),
    ]);

    return new THREE.MeshPhysicalMaterial({
      map,
      roughnessMap,
      normalMap,
      aoMap,
      bumpMap,
      color: new THREE.Color(0x4f5d6a),
      bumpScale: 0.01,
      normalScale: new THREE.Vector2(0.78, 0.78),
      aoMapIntensity: 1.25,
      metalness: 0.04,
      roughness: 0.66,
      clearcoat: 1,
      clearcoatRoughness: 0.11,
      envMapIntensity: 1.18,
      ior: 1.54,
    });
  }

  async function createGoldMaterial(anisotropy) {
    const repeat = new THREE.Vector2(1.2, 1.2);
    const [map, metalnessMap, normalMap, aoMap, bumpMap, roughnessMap] = await Promise.all([
      loadTexture("/assets/materials/brushed-gold/metal_0039_color_2k.jpg", {
        anisotropy,
        repeat,
        color: true,
      }),
      loadTexture("/assets/materials/brushed-gold/metal_0039_metallic_2k.jpg", {
        anisotropy,
        repeat,
      }),
      loadTexture("/assets/materials/brushed-gold/metal_0039_normal_opengl_2k.png", {
        anisotropy,
        repeat,
      }),
      loadTexture("/assets/materials/brushed-gold/metal_0039_ao_2k.jpg", {
        anisotropy,
        repeat,
      }),
      loadTexture("/assets/materials/brushed-gold/metal_0039_height_2k.png", {
        anisotropy,
        repeat,
      }),
      createCompositeTexture(
        "/assets/materials/brushed-gold/metal_0039_roughness_2k.jpg",
        [
          {
            url: "/assets/materials/overlays/fingerprints/imperfection_0002_roughness_2k.jpg",
            alpha: 0.12,
            repeatX: 1,
            repeatY: 1,
            mode: "multiply",
          },
          {
            url: "/assets/materials/overlays/scratches/Scratches002_2K-PNG_Opacity.png",
            alpha: 0.22,
            repeatX: 2,
            repeatY: 2,
            mode: "screen",
          },
        ],
        { anisotropy, repeat },
      ),
    ]);

    return new THREE.MeshPhysicalMaterial({
      map,
      metalnessMap,
      roughnessMap,
      normalMap,
      aoMap,
      bumpMap,
      color: new THREE.Color(0xe8c35f),
      bumpScale: 0.004,
      normalScale: new THREE.Vector2(0.82, 0.82),
      aoMapIntensity: 0.78,
      metalness: 1,
      roughness: 0.2,
      anisotropy: 0.7,
      anisotropyRotation: Math.PI * 0.28,
      clearcoat: 0.15,
      clearcoatRoughness: 0.3,
      envMapIntensity: 2.05,
    });
  }

  async function createIronMaterial(anisotropy) {
    const repeat = new THREE.Vector2(1.6, 1.6);
    const [map, metalnessMap, normalMap, aoMap, bumpMap, roughnessMap] = await Promise.all([
      loadTexture("/assets/materials/cast-iron/metal_0056_color_2k.jpg", {
        anisotropy,
        repeat,
        color: true,
      }),
      loadTexture("/assets/materials/cast-iron/metal_0056_metallic_2k.jpg", {
        anisotropy,
        repeat,
      }),
      loadTexture("/assets/materials/cast-iron/metal_0056_normal_opengl_2k.png", {
        anisotropy,
        repeat,
      }),
      loadTexture("/assets/materials/cast-iron/metal_0056_ao_2k.jpg", {
        anisotropy,
        repeat,
      }),
      loadTexture("/assets/materials/cast-iron/metal_0056_height_2k.png", {
        anisotropy,
        repeat,
      }),
      createCompositeTexture(
        "/assets/materials/cast-iron/metal_0056_roughness_2k.jpg",
        [
          {
            url: "/assets/materials/overlays/fingerprints/imperfection_0002_roughness_2k.jpg",
            alpha: 0.08,
            repeatX: 1,
            repeatY: 1,
            mode: "multiply",
          },
          {
            url: "/assets/materials/overlays/scratches/Scratches002_2K-PNG_Opacity.png",
            alpha: 0.28,
            repeatX: 2,
            repeatY: 2,
            mode: "screen",
          },
        ],
        { anisotropy, repeat },
      ),
    ]);

    return new THREE.MeshPhysicalMaterial({
      map,
      metalnessMap,
      roughnessMap,
      normalMap,
      aoMap,
      bumpMap,
      color: new THREE.Color(0x75808f),
      bumpScale: 0.012,
      normalScale: new THREE.Vector2(1.18, 1.18),
      aoMapIntensity: 0.95,
      metalness: 1,
      roughness: 0.72,
      clearcoat: 0.06,
      clearcoatRoughness: 0.62,
      envMapIntensity: 1.33,
    });
  }

  async function loadTexture(url, options = {}) {
    if (textureCache.has(url)) {
      const texture = textureCache.get(url).clone();
      applyTextureSettings(texture, options);
      return texture;
    }

    const texture = await textureLoader.loadAsync(url);
    textureCache.set(url, texture);

    const clone = texture.clone();
    applyTextureSettings(clone, options);
    return clone;
  }

  async function createCompositeTexture(baseUrl, overlays, options = {}) {
    const [baseImage, ...overlayImages] = await Promise.all([
      loadImage(baseUrl),
      ...overlays.map((overlay) => loadImage(overlay.url)),
    ]);

    const canvas = document.createElement("canvas");
    canvas.width = baseImage.width;
    canvas.height = baseImage.height;
    const context = canvas.getContext("2d");

    context.drawImage(baseImage, 0, 0, canvas.width, canvas.height);

    overlays.forEach((overlay, index) => {
      const overlayImage = overlayImages[index];
      const tileWidth = canvas.width / overlay.repeatX;
      const tileHeight = canvas.height / overlay.repeatY;
      const patternCanvas = document.createElement("canvas");
      patternCanvas.width = tileWidth;
      patternCanvas.height = tileHeight;
      const patternContext = patternCanvas.getContext("2d");
      patternContext.drawImage(overlayImage, 0, 0, tileWidth, tileHeight);

      context.save();
      context.globalAlpha = overlay.alpha;
      context.globalCompositeOperation = overlay.mode;

      for (let y = 0; y < canvas.height; y += tileHeight) {
        for (let x = 0; x < canvas.width; x += tileWidth) {
          context.drawImage(patternCanvas, x, y, tileWidth, tileHeight);
        }
      }

      context.restore();
    });

    const texture = new THREE.CanvasTexture(canvas);
    applyTextureSettings(texture, options);
    return texture;
  }

  async function loadImage(url) {
    if (imageCache.has(url)) {
      return imageCache.get(url);
    }

    const image = await new Promise((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = reject;
      element.src = url;
    });

    imageCache.set(url, image);
    return image;
  }
}

function applyTextureSettings(texture, options) {
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.copy(options.repeat ?? new THREE.Vector2(1, 1));
  texture.anisotropy = options.anisotropy ?? 1;
  texture.needsUpdate = true;

  if (options.color) {
    texture.colorSpace = THREE.SRGBColorSpace;
  }
}

function disposeMaterial(material) {
  if (!material) {
    return;
  }

  for (const value of Object.values(material)) {
    if (value && value.isTexture) {
      value.dispose();
    }
  }

  material.dispose();
}
