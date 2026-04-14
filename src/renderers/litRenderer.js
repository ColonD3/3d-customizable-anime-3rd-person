import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { SSAOPass } from "three/addons/postprocessing/SSAOPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UniformsUtils } from "three";
import { Sky } from "three/addons/objects/Sky.js";
import { createMaterialLibrary } from "./materialLibrary.js";

const PATH_TRACER_MODULE_URL =
  "https://cdn.jsdelivr.net/npm/three-gpu-pathtracer@0.0.23/build/index.module.js";
const PATH_TRACER_REBUILD_INTERVAL_MS = 350;
const PT_POSITION_EPSILON = 0.0035;
const PT_ROTATION_EPSILON = 0.0015;
const PT_LINEAR_VELOCITY_EPSILON = 0.07;
const PT_ANGULAR_VELOCITY_EPSILON = 0.06;
const PT_CAMERA_POSITION_EPSILON = 0.0015;
const PT_CAMERA_TARGET_EPSILON = 0.0015;
const PT_ADAPTIVE_SIGNAL_GRID_X = 24;
const PT_ADAPTIVE_SIGNAL_GRID_Y = 14;
const PT_ADAPTIVE_CHECK_INTERVAL = 8;
const PT_ADAPTIVE_DELTA_THRESHOLD = 0.0022;
const PT_ADAPTIVE_STABLE_CHECKS = 3;
const RASTER_EXPOSURE = 0.86;
const MAX_DYNAMIC_GLOW_LIGHTS = 14;
const ENABLE_HYBRID_PARALLAX_SHADER = false;
const DEBUG_FORCE_BASIC_VOXEL_MATERIALS = false;
const DEBUG_RENDER_DIRECT = false;
const DEBUG_FORCE_SCENE_OVERRIDE = false;
const VIEWPORT_PRESETS = {
  performance: {
    renderScale: 0.65,
    dynamicLowRes: true,
    lowResScale: 0.4,
    bounces: 2,
    transmissiveBounces: 1,
    filterGlossyFactor: 1.2,
    tilesX: 3,
    tilesY: 2,
    samplesPerFrame: 1,
    stillSamplesPerFrame: 2,
    minSamples: 1,
    maxPixelRatio: 1.1,
    pauseWhenOverlayOpen: true,
  },
  balanced: {
    renderScale: 0.82,
    dynamicLowRes: true,
    lowResScale: 0.5,
    bounces: 4,
    transmissiveBounces: 2,
    filterGlossyFactor: 0.95,
    tilesX: 2,
    tilesY: 2,
    samplesPerFrame: 1,
    stillSamplesPerFrame: 3,
    minSamples: 2,
    maxPixelRatio: 1.4,
    pauseWhenOverlayOpen: true,
  },
  quality: {
    renderScale: 1,
    dynamicLowRes: true,
    lowResScale: 0.6,
    bounces: 6,
    transmissiveBounces: 3,
    filterGlossyFactor: 0.8,
    tilesX: 2,
    tilesY: 2,
    samplesPerFrame: 2,
    stillSamplesPerFrame: 4,
    minSamples: 2,
    maxPixelRatio: 1.75,
    pauseWhenOverlayOpen: false,
  },
};

export function createLitRenderer(container) {
  let viewportSettings = {
    ...VIEWPORT_PRESETS.balanced,
    preset: "balanced",
  };
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(getCappedPixelRatio());
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.autoClear = true;
  renderer.setClearColor(0x88afda, 1);
  renderer.domElement.style.background = "#88afda";
  renderer.domElement.style.outline = "2px solid rgba(104, 227, 255, 0.2)";
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = RASTER_EXPOSURE;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute("aria-label", "Sandbox viewport");

  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x88afda);
  scene.fog = new THREE.Fog(0x8eb6e1, 42, 145);

  const camera = new THREE.PerspectiveCamera(
    60,
    container.clientWidth / container.clientHeight,
    0.1,
    250,
  );

  const materialLibrary = createMaterialLibrary(renderer);
  const entities = [];
  const cameraCollisionMeshes = [];
  const hybridParallaxMaterials = new Set();

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const lighting = addLighting(scene);
  const glowLights = createDynamicGlowLights(scene, MAX_DYNAMIC_GLOW_LIGHTS);
  const skyState = addSky(scene, lighting.sunLight);
  const skyEnvironmentTarget = createSkyEnvironmentTarget(pmremGenerator, skyState.sunPosition);
  scene.environment = skyEnvironmentTarget.texture;
  addAtmosphere(scene);

  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  composer.setSize(container.clientWidth, container.clientHeight);

  const renderPass = new RenderPass(scene, camera);
  const hybridBouncePass = new ShaderPass({
    uniforms: UniformsUtils.clone({
      tDiffuse: { value: null },
      amount: { value: 0.18 },
      resolution: { value: new THREE.Vector2(container.clientWidth, container.clientHeight) },
      shadowLift: { value: 0.08 },
      sunTint: { value: new THREE.Color(0xffd6a3) },
      skyTint: { value: new THREE.Color(0xb4d8ff) },
    }),
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform float amount;
      uniform vec2 resolution;
      uniform float shadowLift;
      uniform vec3 sunTint;
      uniform vec3 skyTint;
      varying vec2 vUv;

      float luma(vec3 c) {
        return dot(c, vec3(0.2126, 0.7152, 0.0722));
      }

      void main() {
        vec2 texel = 1.0 / max(resolution, vec2(1.0));
        vec3 center = texture2D(tDiffuse, vUv).rgb;
        vec3 north = texture2D(tDiffuse, vUv + vec2(0.0, texel.y)).rgb;
        vec3 south = texture2D(tDiffuse, vUv - vec2(0.0, texel.y)).rgb;
        vec3 east = texture2D(tDiffuse, vUv + vec2(texel.x, 0.0)).rgb;
        vec3 west = texture2D(tDiffuse, vUv - vec2(texel.x, 0.0)).rgb;
        vec3 diag = (
          texture2D(tDiffuse, vUv + texel * vec2(1.0, 1.0)).rgb +
          texture2D(tDiffuse, vUv + texel * vec2(-1.0, 1.0)).rgb +
          texture2D(tDiffuse, vUv + texel * vec2(1.0, -1.0)).rgb +
          texture2D(tDiffuse, vUv + texel * vec2(-1.0, -1.0)).rgb
        ) * 0.25;

        float surround = (luma(north) + luma(south) + luma(east) + luma(west)) * 0.25;
        float corner = luma(diag);
        float fill = smoothstep(0.03, 0.42, surround) * 0.55 + smoothstep(0.02, 0.3, corner) * 0.25;
        float darkMask = 1.0 - smoothstep(0.15, 0.7, luma(center));
        vec3 lift = mix(skyTint, sunTint, smoothstep(0.25, 0.7, center.r + center.g));
        vec3 bounced = center + lift * fill * amount + lift * darkMask * shadowLift * 0.5;
        gl_FragColor = vec4(bounced, 1.0);
      }
    `,
  });
  hybridBouncePass.enabled = false;
  const ssaoPass = new SSAOPass(scene, camera, container.clientWidth, container.clientHeight);
  ssaoPass.kernelRadius = 12;
  ssaoPass.minDistance = 0.001;
  ssaoPass.maxDistance = 0.09;
  ssaoPass.output = SSAOPass.OUTPUT.Default;

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(container.clientWidth, container.clientHeight),
    0.16,
    0.7,
    0.82,
  );
  const bokehPass = new BokehPass(scene, camera, {
    focus: 10.5,
    aperture: 0.00008,
    maxblur: 0.01,
    width: container.clientWidth,
    height: container.clientHeight,
  });
  bokehPass.enabled = false;
  const bokehUniforms = bokehPass.uniforms ?? bokehPass.materialBokeh?.uniforms;
  const chromaticPass = new ShaderPass({
    uniforms: UniformsUtils.clone({
      tDiffuse: { value: null },
      amount: { value: 0.0015 },
    }),
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform float amount;
      varying vec2 vUv;
      void main() {
        vec2 offset = vec2(amount, amount * 0.6);
        float r = texture2D(tDiffuse, vUv + offset).r;
        float g = texture2D(tDiffuse, vUv).g;
        float b = texture2D(tDiffuse, vUv - offset).b;
        gl_FragColor = vec4(r, g, b, 1.0);
      }
    `,
  });
  chromaticPass.enabled = false;
  const hybridGradePass = new ShaderPass({
    uniforms: UniformsUtils.clone({
      tDiffuse: { value: null },
      contrast: { value: 1.07 },
      saturation: { value: 1.08 },
      warmStrength: { value: 0.06 },
      coolStrength: { value: 0.08 },
      vignette: { value: 0.14 },
    }),
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform float contrast;
      uniform float saturation;
      uniform float warmStrength;
      uniform float coolStrength;
      uniform float vignette;
      varying vec2 vUv;

      float luma(vec3 c) {
        return dot(c, vec3(0.2126, 0.7152, 0.0722));
      }

      void main() {
        vec3 color = texture2D(tDiffuse, vUv).rgb;
        float lightness = luma(color);
        vec3 warm = mix(vec3(1.0), vec3(1.16, 0.98, 0.88), clamp(warmStrength, 0.0, 1.0));
        vec3 cool = mix(vec3(1.0), vec3(0.88, 0.97, 1.12), clamp(coolStrength, 0.0, 1.0));
        color *= mix(cool, warm, smoothstep(0.22, 0.85, lightness));
        color = mix(vec3(lightness), color, saturation);
        color = (color - 0.5) * contrast + 0.5;
        vec2 p = vUv * 2.0 - 1.0;
        float vig = smoothstep(1.25, 0.22, dot(p, p));
        color *= mix(1.0 - vignette, 1.0, vig);
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
  hybridGradePass.enabled = false;
  const outputPass = new OutputPass();

  composer.addPass(renderPass);
  composer.addPass(hybridBouncePass);
  composer.addPass(ssaoPass);
  composer.addPass(bokehPass);
  composer.addPass(bloomPass);
  composer.addPass(chromaticPass);
  composer.addPass(hybridGradePass);
  composer.addPass(outputPass);

  let renderMode = "raster";
  let pathTracer = null;
  let pathTracerInitPromise = null;
  let pathTracingAvailable = true;
  let pathTracerRebuildQueued = false;
  let pathTracerSceneBuildInFlight = false;
  let lastPathTracerSceneBuildTime = 0;
  let pathTracerCameraDirty = false;
  let hasPathTracerCameraState = false;
  const lastPathTracerCameraPosition = new THREE.Vector3();
  const lastPathTracerCameraTarget = new THREE.Vector3();
  let pathTracerFailureHint = "";
  let noiseThresholdEnabled = true;
  let noiseThresholdSamples = 128;
  let ptExposure = 1.05;
  let ptSunIntensity = 2.8;
  let ptFillIntensity = 0.62;
  let cameraFov = 60;
  let effectSettings = {
    depthOfField: false,
    ambientOcclusion: false,
    bloom: false,
    chromaticAberration: false,
    dofStrength: 0.5,
    aoStrength: 0.85,
    bloomStrength: 0.16,
    chromaticAmount: 0.0015,
  };
  let dofFocusDistance = 10.5;
  let hybridSettings = {
    ssgiStrength: 0.72,
    sunBoost: 1.18,
    emissiveBoost: 1.25,
    shadowSoftness: 0.62,
    shadowDistance: 0.52,
    contactShadowStrength: 0,
    parallaxDepth: 1,
  };
  const fixedWorldTimeMinutes = 8 * 60;
  const fixedTimePaused = true;
  const fixedTimeMode = "day";
  let pathTracerEnvironmentMap = null;
  let overlayActive = false;
  let glowLightSources = [];
  const pathTracerScene = new THREE.Scene();
  const timeState = {
    sunPosition: new THREE.Vector3(),
    moonPosition: new THREE.Vector3(),
    sunCore: null,
    sunHalo: null,
    moonCore: null,
    moonHalo: null,
  };

  return {
    camera,
    domElement: renderer.domElement,
    scene,
    materialsReady: materialLibrary.ready,
    getCameraFov() {
      return cameraFov;
    },
    setCameraFov(value) {
      cameraFov = clamp(Number(value) || 60, 35, 100);
      camera.fov = cameraFov;
      camera.updateProjectionMatrix();
    },
    getEffectSettings() {
      return { ...effectSettings };
    },
    setEffectSetting(name, enabled) {
      if (name in effectSettings) {
        effectSettings[name] = Boolean(enabled);
        applyEffectSettings();
      }
    },
    getEffectStrengths() {
      return {
        dofStrength: effectSettings.dofStrength,
        aoStrength: effectSettings.aoStrength,
        bloomStrength: effectSettings.bloomStrength,
        chromaticAmount: effectSettings.chromaticAmount,
      };
    },
    setEffectStrength(name, value) {
      if (!(name in effectSettings)) {
        return;
      }
      const nextValue = Number(value);
      if (!Number.isFinite(nextValue)) {
        return;
      }
      effectSettings[name] = clamp(
        nextValue,
        name === "chromaticAmount" ? 0 : 0,
        name === "chromaticAmount" ? 0.02 : 1,
      );
      applyEffectSettings();
    },
    setDepthOfFieldFocus(value) {
      const nextValue = Number(value);
      if (!Number.isFinite(nextValue)) {
        return;
      }
      dofFocusDistance = clamp(nextValue, 4, 80);
      if (bokehUniforms) {
        bokehUniforms.focus.value = dofFocusDistance;
      }
    },
    getDepthOfFieldFocus() {
      return dofFocusDistance;
    },
    getHybridSettings() {
      return { ...hybridSettings };
    },
    setHybridSetting(name, value) {
      if (!(name in hybridSettings)) {
        return;
      }
      const nextValue = Number(value);
      if (!Number.isFinite(nextValue)) {
        return;
      }
      hybridSettings[name] = clamp(
        nextValue,
        0,
        name === "shadowSoftness" ? 1 : name === "parallaxDepth" ? 3 : 2,
      );
      applyEffectSettings();
    },
    getWorldTime() {
      return {
        minutes: fixedWorldTimeMinutes,
        paused: fixedTimePaused,
        mode: fixedTimeMode,
      };
    },
    setWorldTimeMinutes(value) {
      return fixedWorldTimeMinutes;
    },
    setTimeMode(mode) {
      return fixedTimeMode;
    },
    setTimePaused(paused) {
      return fixedTimePaused;
    },
    getTimePaused() {
      return fixedTimePaused;
    },

    addFloor({ size, height, materialKey = "floor", cameraCollision = true }) {
      const geometry = withUv2(new THREE.BoxGeometry(size.x, height, size.z));
      const mesh = new THREE.Mesh(geometry);
      mesh.position.set(0, -height * 0.5, 0);
      mesh.receiveShadow = true;
      mesh.castShadow = false;
      mesh.frustumCulled = false;

      const shadowCatcher = new THREE.Mesh(
        new THREE.PlaneGeometry(size.x, size.z),
        new THREE.ShadowMaterial({
          color: 0x000000,
          opacity: 0.34,
        }),
      );
      shadowCatcher.rotation.x = -Math.PI * 0.5;
      shadowCatcher.position.y = height * 0.5 + 0.015;
      shadowCatcher.renderOrder = 2;
      shadowCatcher.receiveShadow = true;
      mesh.add(shadowCatcher);

      scene.add(mesh);
      trackMesh(mesh, materialKey, cameraCollision);
      return mesh;
    },

    addBox({ size, materialKey = "iron", cameraCollision = true }) {
      const geometry = withUv2(new THREE.BoxGeometry(size.x, size.y, size.z));
      const mesh = new THREE.Mesh(geometry);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      scene.add(mesh);
      trackMesh(mesh, materialKey, cameraCollision);
      return mesh;
    },

    addSphere({ radius, materialKey = "player", cameraCollision = true }) {
      const geometry = withUv2(new THREE.SphereGeometry(radius, 40, 28));
      const mesh = new THREE.Mesh(geometry);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      scene.add(mesh);
      trackMesh(mesh, materialKey, cameraCollision);
      return mesh;
    },

    addCylinder({
      radiusTop,
      radiusBottom,
      height,
      radialSegments,
      materialKey = "iron",
      cameraCollision = true,
    }) {
      const geometry = withUv2(
        new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments),
      );
      const mesh = new THREE.Mesh(geometry);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      scene.add(mesh);
      trackMesh(mesh, materialKey, cameraCollision);
      return mesh;
    },

    addMesh({ geometry, material, cameraCollision = true }) {
      const mesh = new THREE.Mesh(
        geometry,
        DEBUG_FORCE_BASIC_VOXEL_MATERIALS ? makeDebugMaterials(material) : material,
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      scene.add(mesh);
      trackMesh(mesh, null, cameraCollision, true);
      return mesh;
    },

    removeMesh(mesh) {
      const entityIndex = entities.indexOf(mesh);
      if (entityIndex !== -1) {
        entities.splice(entityIndex, 1);
      }
      const collisionIndex = cameraCollisionMeshes.indexOf(mesh);
      if (collisionIndex !== -1) {
        cameraCollisionMeshes.splice(collisionIndex, 1);
      }
      scene.remove(mesh);
      mesh.geometry?.dispose?.();
    },

    sync(renderables) {
      let sceneChanged = false;

      for (const renderable of renderables) {
        if (trackRenderablePathTracePose(renderable)) {
          sceneChanged = true;
        }

        renderable.mesh.position.copy(renderable.body.position);
        renderable.mesh.quaternion.copy(renderable.body.quaternion);

        if (renderable.localQuaternion) {
          renderable.mesh.quaternion.multiply(renderable.localQuaternion);
        }
      }

      if (renderMode === "path-traced" && sceneChanged) {
        pathTracerRebuildQueued = true;
      }
      if (sceneChanged) {
        renderer.shadowMap.needsUpdate = true;
      }
    },

    setCameraPose(position, target) {
      camera.position.copy(position);
      camera.lookAt(target);

      if (renderMode === "path-traced") {
        const positionChanged =
          !hasPathTracerCameraState ||
          position.distanceToSquared(lastPathTracerCameraPosition) >
            PT_CAMERA_POSITION_EPSILON * PT_CAMERA_POSITION_EPSILON;
        const targetChanged =
          !hasPathTracerCameraState ||
          target.distanceToSquared(lastPathTracerCameraTarget) >
            PT_CAMERA_TARGET_EPSILON * PT_CAMERA_TARGET_EPSILON;

        if (positionChanged || targetChanged) {
          pathTracerCameraDirty = true;
          hasPathTracerCameraState = true;
          lastPathTracerCameraPosition.copy(position);
          lastPathTracerCameraTarget.copy(target);
        }
      }
    },

    notifySceneChanged() {
      renderer.shadowMap.needsUpdate = true;
      if (renderMode === "path-traced") {
        pathTracerRebuildQueued = true;
      }
    },

    getCameraCollisionMeshes() {
      return cameraCollisionMeshes;
    },

    getRenderMode() {
      return renderMode;
    },

    getRenderModeLabel() {
      return renderMode === "raster"
        ? "Raster"
        : renderMode === "hybrid"
          ? "Hybrid GI"
          : "Path Traced";
    },
    getCanvasDebugState() {
      const size = renderer.getSize(new THREE.Vector2());
      return {
        width: size.x,
        height: size.y,
        pixelRatio: renderer.getPixelRatio(),
        sceneChildren: scene.children.length,
        cameraChildren: camera.children.length,
        background: scene.background ? 1 : 0,
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        webglLost: renderer.getContext?.().isContextLost?.() ? 1 : 0,
      };
    },

    getRenderModeOptions() {
      return [
        { id: "raster", label: "Raster", hint: "Fast, lit, and responsive" },
        { id: "hybrid", label: "Hybrid GI", hint: "Fake GI with richer bounce light" },
        { id: "path-traced", label: "Path Traced", hint: "Highest quality, slowest" },
      ];
    },

    getPathTraceSamples() {
      if (renderMode !== "path-traced" || !pathTracer) {
        return null;
      }

      return Math.floor(pathTracer.samples ?? 0);
    },

    setNoiseThresholdEnabled(enabled) {
      noiseThresholdEnabled = Boolean(enabled);
    },

    getNoiseThresholdEnabled() {
      return noiseThresholdEnabled;
    },

    setNoiseThresholdSamples(samples) {
      noiseThresholdSamples = Math.max(1, Math.floor(samples ?? 128));
    },

    getNoiseThresholdSamples() {
      return noiseThresholdSamples;
    },

    getViewportRenderSettings() {
      return { ...viewportSettings };
    },

    setViewportRenderSettings(nextSettings = {}) {
      viewportSettings = {
        ...viewportSettings,
        ...sanitizeViewportSettings(nextSettings),
      };
      applyViewportSettingsToRenderer();
      applyViewportSettingsToPathTracer();
    },

    applyViewportPreset(name) {
      const preset = VIEWPORT_PRESETS[name] ?? VIEWPORT_PRESETS.balanced;
      viewportSettings = {
        ...viewportSettings,
        ...preset,
        preset: name in VIEWPORT_PRESETS ? name : "balanced",
      };
      applyViewportSettingsToRenderer();
      applyViewportSettingsToPathTracer();
    },

    getViewportPresetNames() {
      return Object.keys(VIEWPORT_PRESETS);
    },

    setOverlayActive(active) {
      overlayActive = Boolean(active);
    },
    setGlowLightSources(sources = []) {
      if (!Array.isArray(sources)) {
        glowLightSources = [];
        return;
      }
      glowLightSources = sources
        .slice(0, MAX_DYNAMIC_GLOW_LIGHTS)
        .map((entry) => ({
          x: Number(entry.x) || 0,
          y: Number(entry.y) || 0,
          z: Number(entry.z) || 0,
          strength: clamp(Number(entry.strength) || 0, 0, 1),
        }));
    },

    setPathTracingLook({ exposure, sunIntensity, fillIntensity } = {}) {
      if (Number.isFinite(exposure)) {
        ptExposure = clamp(exposure, 0.35, 3.5);
      }
      if (Number.isFinite(sunIntensity)) {
        ptSunIntensity = clamp(sunIntensity, 0.2, 12);
      }
      if (Number.isFinite(fillIntensity)) {
        ptFillIntensity = clamp(fillIntensity, 0, 4);
      }

      if (renderMode === "path-traced") {
        pathTracerRebuildQueued = true;
        pathTracerCameraDirty = true;
      }
    },

    getPathTracingLook() {
      return {
        exposure: ptExposure,
        sunIntensity: ptSunIntensity,
        fillIntensity: ptFillIntensity,
      };
    },

    async renderOfflineFrame({
      width,
      height,
      samples,
      adaptiveRoi = false,
      denoise = false,
      onProgress,
    } = {}) {
      const outputWidth = Math.max(16, Math.floor(width ?? 1920));
      const outputHeight = Math.max(16, Math.floor(height ?? 1080));
      const requestedSamples = Math.max(1, Math.floor(samples ?? 512));
      const targetSamples = noiseThresholdEnabled
        ? Math.min(requestedSamples, noiseThresholdSamples)
        : requestedSamples;
      const useAdaptiveRoi = Boolean(adaptiveRoi) && targetSamples > 24;
      const ready = await ensurePathTracerReady();

      if (!ready || !pathTracer) {
        throw new Error("path tracer is unavailable");
      }

      const previousSize = renderer.getSize(new THREE.Vector2());
      const previousPixelRatio = renderer.getPixelRatio();
      const previousAspect = camera.aspect;
      const previousPathTracerTuning = {
        dynamicLowRes: pathTracer.dynamicLowRes,
        lowResScale: pathTracer.lowResScale,
      };

      try {
        applyRenderSize(outputWidth, outputHeight, 1);
        pathTracer.dynamicLowRes = false;
        pathTracer.lowResScale = 1;
        pathTracer.renderScale = 1;
        pathTracer.minSamples = 1;
        pathTracerCameraDirty = true;
        pathTracerRebuildQueued = true;
        rebuildPathTracerScene();
        pathTracer.updateCamera();
        pathTracer.reset();
        onProgress?.(0, targetSamples);
        let completedSamples = 0;
        let previousSignal = null;
        let stableChecks = 0;
        const minAdaptiveSamples = useAdaptiveRoi
          ? Math.min(targetSamples, Math.max(24, Math.floor(targetSamples * 0.36)))
          : targetSamples;

        for (let i = 1; i <= targetSamples; i += 1) {
          pathTracer.renderSample();
          completedSamples = i;

          if (
            useAdaptiveRoi &&
            i >= minAdaptiveSamples &&
            i % PT_ADAPTIVE_CHECK_INTERVAL === 0
          ) {
            const currentSignal = sampleTileSignal(
              renderer.domElement,
              PT_ADAPTIVE_SIGNAL_GRID_X,
              PT_ADAPTIVE_SIGNAL_GRID_Y,
            );

            if (previousSignal) {
              const delta = computeSignalDelta(previousSignal, currentSignal);
              if (delta < PT_ADAPTIVE_DELTA_THRESHOLD) {
                stableChecks += 1;
              } else {
                stableChecks = 0;
              }

              if (stableChecks >= PT_ADAPTIVE_STABLE_CHECKS) {
                onProgress?.(i, targetSamples);
                break;
              }
            }

            previousSignal = currentSignal;
          }

          if (i === targetSamples || i % 4 === 0) {
            onProgress?.(i, targetSamples);
            await nextAnimationFrame();
          }
        }

        return {
          dataUrl: exportCanvasPngDataUrl(renderer.domElement, denoise),
          filename: `sandbox-offline-${outputWidth}x${outputHeight}-${completedSamples}spp-${timestampLabel()}.png`,
          width: outputWidth,
          height: outputHeight,
          samples: completedSamples,
        };
      } finally {
        applyRenderSize(previousSize.x, previousSize.y, previousPixelRatio);
        camera.aspect = previousAspect;
        camera.updateProjectionMatrix();
        pathTracer.dynamicLowRes = previousPathTracerTuning.dynamicLowRes;
        pathTracer.lowResScale = previousPathTracerTuning.lowResScale;
        pathTracerCameraDirty = true;
        pathTracerRebuildQueued = true;
      }
    },

    async setRenderMode(mode) {
      if (mode === renderMode) {
        return formatModeResult("unchanged");
      }

      if (mode === "hybrid") {
        renderMode = "hybrid";
        applyEffectSettings();
        return formatModeResult("enabled");
      }

      if (mode === "path-traced") {
        const ready = await ensurePathTracerReady();
        if (!ready) {
          renderMode = "raster";
          return {
            mode: renderMode,
            label: "Raster",
            hint:
              pathTracerFailureHint ||
              "Path tracing unavailable on this browser/device",
          };
        }

        renderMode = "path-traced";
        pathTracerRebuildQueued = true;
        pathTracerCameraDirty = true;
        return formatModeResult("enabled");
      }

      renderMode = "raster";
      return formatModeResult("disabled");
    },

    resize() {
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(getCappedPixelRatio());
      renderer.setSize(container.clientWidth, container.clientHeight);
      composer.setSize(container.clientWidth, container.clientHeight);
      ssaoPass.setSize(container.clientWidth, container.clientHeight);
      bokehPass.setSize(container.clientWidth, container.clientHeight);
      chromaticPass.setSize?.(container.clientWidth, container.clientHeight);

      if (pathTracer) {
        pathTracerCameraDirty = true;
        pathTracer.reset();
      }
    },

    render() {
      if (renderMode === "path-traced" && pathTracer) {
        if (viewportSettings.pauseWhenOverlayOpen && overlayActive) {
          return;
        }

        renderer.toneMappingExposure = ptExposure;
        if (pathTracerCameraDirty) {
          pathTracer.updateCamera();
          pathTracerCameraDirty = false;
        }

        const now = performance.now();
        if (
          pathTracerRebuildQueued &&
          !pathTracerSceneBuildInFlight &&
          now - lastPathTracerSceneBuildTime > PATH_TRACER_REBUILD_INTERVAL_MS
        ) {
          pathTracerSceneBuildInFlight = true;
          lastPathTracerSceneBuildTime = now;
          Promise.resolve(rebuildPathTracerScene())
            .catch((error) => {
              console.error("Path tracer scene rebuild failed", error);
              pathTracingAvailable = false;
              pathTracerFailureHint = formatPathTracerError(error, "scene build");
              renderMode = "raster";
            })
            .finally(() => {
              pathTracerSceneBuildInFlight = false;
              pathTracerRebuildQueued = false;
            });
        }

        const remainingForThreshold = noiseThresholdEnabled
          ? noiseThresholdSamples - Math.floor(pathTracer.samples ?? 0)
          : Number.POSITIVE_INFINITY;
        const frameSamples = chooseFrameSamplesCount();
        const allowedSamples = Math.max(
          0,
          Math.min(frameSamples, remainingForThreshold),
        );
        for (let i = 0; i < allowedSamples; i += 1) {
          pathTracer.renderSample();
        }
        return;
      }

      renderer.toneMappingExposure =
        renderMode === "hybrid" ? RASTER_EXPOSURE * 1.08 : RASTER_EXPOSURE;
      applyEffectSettings();
      applyGlowLights();
      const needsPostEffects =
        renderMode === "hybrid" ||
        effectSettings.ambientOcclusion ||
        effectSettings.bloom ||
        effectSettings.depthOfField ||
        effectSettings.chromaticAberration;
      if (DEBUG_RENDER_DIRECT) {
        renderer.render(scene, camera);
      } else if (!needsPostEffects) {
        renderer.render(scene, camera);
      } else {
        composer.render();
      }
    },

    dispose() {
      composer.dispose();
      materialLibrary.dispose();
      pmremGenerator.dispose();
      skyEnvironmentTarget.dispose();
      pathTracer?.dispose();
      pathTracerEnvironmentMap?.dispose?.();

      for (const mesh of entities) {
        mesh.geometry.dispose();
      }
      renderer.dispose();
    },
  };

  async function ensurePathTracerReady() {
    if (!pathTracingAvailable) {
      return false;
    }

    if (pathTracer) {
      return true;
    }

    if (pathTracerInitPromise) {
      return pathTracerInitPromise;
    }

    pathTracerInitPromise = (async () => {
      try {
        const module = await import(PATH_TRACER_MODULE_URL);
        const WebGLPathTracer = module.WebGLPathTracer;

        if (!WebGLPathTracer) {
          throw new Error("WebGLPathTracer export missing");
        }

        pathTracer = new WebGLPathTracer(renderer);
        pathTracer.dynamicLowRes = viewportSettings.dynamicLowRes;
        pathTracer.lowResScale = viewportSettings.lowResScale;
        pathTracer.renderDelay = 0;
        pathTracer.minSamples = viewportSettings.minSamples;
        pathTracer.fadeDuration = 180;
        pathTracer.renderScale = viewportSettings.renderScale;
        pathTracer.bounces = viewportSettings.bounces;
        pathTracer.transmissiveBounces = viewportSettings.transmissiveBounces;
        pathTracer.filterGlossyFactor = viewportSettings.filterGlossyFactor;
        pathTracer.tiles.set(viewportSettings.tilesX, viewportSettings.tilesY);
        pathTracer.minSamples = viewportSettings.minSamples;

        if (!pathTracerEnvironmentMap && module.GradientEquirectTexture) {
          pathTracerEnvironmentMap = new module.GradientEquirectTexture(512);
          pathTracerEnvironmentMap.topColor.setRGB(2.15, 2.38, 2.72);
          pathTracerEnvironmentMap.bottomColor.setRGB(0.035, 0.045, 0.065);
          pathTracerEnvironmentMap.exponent = 1.45;
          pathTracerEnvironmentMap.update();
        }

        rebuildPathTracerScene();
        pathTracer.reset();
        pathTracerFailureHint = "";
        pathTracerCameraDirty = true;
        pathTracerRebuildQueued = false;
        return true;
      } catch (error) {
        console.error("Path tracer initialization failed", error);
        pathTracerFailureHint = formatPathTracerError(error, "init");
        pathTracingAvailable = false;
        pathTracer = null;
        return false;
      } finally {
        pathTracerInitPromise = null;
      }
    })();

    return pathTracerInitPromise;
  }

  function formatModeResult(reason) {
    if (renderMode === "path-traced") {
      const hint =
        reason === "enabled"
          ? "Path tracing active. Noise settles while camera is still."
          : "Path tracing active";
      return {
        mode: renderMode,
        label: "Path Traced",
        hint,
      };
    }

    if (renderMode === "hybrid") {
      const hint =
        reason === "enabled"
          ? "Hybrid GI active. Balanced bounce light and performance."
          : "Hybrid GI active";
      return {
        mode: renderMode,
        label: "Hybrid GI",
        hint,
      };
    }

    const hint =
      reason === "disabled"
        ? "Raster mode active"
        : "Path tracing off";
    return {
      mode: renderMode,
      label: "Raster",
      hint,
    };
  }

  function chooseFrameSamplesCount() {
    const stable =
      !pathTracerCameraDirty && !pathTracerRebuildQueued && !pathTracerSceneBuildInFlight;
    return stable ? viewportSettings.stillSamplesPerFrame : viewportSettings.samplesPerFrame;
  }

  function applyViewportSettingsToRenderer() {
    const width = Math.max(1, Math.floor(container.clientWidth || 0));
    const height = Math.max(1, Math.floor(container.clientHeight || 0));
    const pixelRatio = getCappedPixelRatio();
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
    ssaoPass.setSize(width, height);
    bloomPass.setSize(width, height);
    bokehPass.setSize(width, height);
  }

  function applyViewportSettingsToPathTracer() {
    if (!pathTracer) {
      return;
    }

    pathTracer.dynamicLowRes = viewportSettings.dynamicLowRes;
    pathTracer.lowResScale = viewportSettings.lowResScale;
    pathTracer.renderScale = viewportSettings.renderScale;
    pathTracer.bounces = viewportSettings.bounces;
    pathTracer.transmissiveBounces = viewportSettings.transmissiveBounces;
    pathTracer.filterGlossyFactor = viewportSettings.filterGlossyFactor;
    pathTracer.tiles.set(viewportSettings.tilesX, viewportSettings.tilesY);
    pathTracer.minSamples = viewportSettings.minSamples;
  }

  function applyEffectSettings() {
    const isHybrid = renderMode === "hybrid";
    hybridBouncePass.enabled = isHybrid;
    hybridGradePass.enabled = isHybrid;
    ssaoPass.enabled = effectSettings.ambientOcclusion;
    bloomPass.enabled = effectSettings.bloom || isHybrid;
    chromaticPass.enabled = effectSettings.chromaticAberration;
    bokehPass.enabled = effectSettings.depthOfField;
    ssaoPass.kernelRadius = 4 + effectSettings.aoStrength * (isHybrid ? 30 : 18);
    ssaoPass.minDistance = isHybrid ? 0.0003 : 0.001;
    ssaoPass.maxDistance = isHybrid ? 0.22 : 0.09;
    bloomPass.strength = effectSettings.bloomStrength * (isHybrid ? 0.82 : 1);
    bloomPass.threshold = isHybrid ? 0.24 : 0.22;
    bloomPass.radius = isHybrid ? 0.48 : 0.35;
    chromaticPass.uniforms.amount.value = effectSettings.chromaticAmount;
    if (bokehUniforms) {
      bokehUniforms.aperture.value = 0.00004 + effectSettings.dofStrength * (isHybrid ? 0.00016 : 0.00018);
      bokehUniforms.maxblur.value = 0.004 + effectSettings.dofStrength * (isHybrid ? 0.022 : 0.02);
      bokehUniforms.focus.value = dofFocusDistance;
    }
    if (isHybrid) {
      renderer.toneMappingExposure = RASTER_EXPOSURE * 0.84;
      scene.background = new THREE.Color(0x95b6e6);
      scene.fog.color = new THREE.Color(0x91b1dc);
      scene.fog.near = 30;
      scene.fog.far = 180;
      lighting.sunLight.intensity = 7.1 * hybridSettings.sunBoost;
      lighting.sunLight.color.setHex(0xffdfb1);
      lighting.sunLight.shadow.normalBias = 0.035 + hybridSettings.shadowSoftness * 0.018;
      lighting.sunLight.shadow.bias = -0.00026 - hybridSettings.shadowSoftness * 0.0001;
      lighting.sunLight.shadow.radius = 5 + hybridSettings.shadowSoftness * 6;
      lighting.hemisphereLight.intensity = 0.09 + hybridSettings.ssgiStrength * 0.1;
      lighting.hemisphereLight.color.setHex(0x9fbfe0);
      lighting.hemisphereLight.groundColor.setHex(0x090c12);
      lighting.cyanAccent.intensity = 0;
      lighting.cyanAccent.distance = 42;
      lighting.amberAccent.intensity = 0;
      lighting.amberAccent.distance = 38;
      scene.environmentIntensity = 0.26 + hybridSettings.ssgiStrength * 0.16;
      hybridBouncePass.uniforms.amount.value = 0.08 + hybridSettings.ssgiStrength * 0.14;
      hybridBouncePass.uniforms.shadowLift.value = 0.002 + hybridSettings.ssgiStrength * 0.012;
      hybridGradePass.uniforms.contrast.value = 1.1 + hybridSettings.ssgiStrength * 0.06;
      hybridGradePass.uniforms.saturation.value = 1.05 + hybridSettings.emissiveBoost * 0.04;
      hybridGradePass.uniforms.vignette.value = 0.1 + hybridSettings.shadowSoftness * 0.1;
      ssaoPass.kernelRadius = 4 + effectSettings.aoStrength * 8;
      ssaoPass.minDistance = 0.0003;
      ssaoPass.maxDistance = 0.08;
      ssaoPass.aoClamp = 0.66;
    } else {
      renderer.toneMappingExposure = RASTER_EXPOSURE;
      scene.background = new THREE.Color(0x88afda);
      scene.fog.color = new THREE.Color(0x8eb6e1);
      scene.fog.near = 42;
      scene.fog.far = 145;
      lighting.sunLight.intensity = 5.4;
      lighting.sunLight.color.setHex(0xfff2d2);
      lighting.sunLight.shadow.normalBias = 0.02;
      lighting.sunLight.shadow.bias = -0.00012;
      lighting.sunLight.shadow.radius = 2;
      lighting.hemisphereLight.intensity = 0.62;
      lighting.hemisphereLight.color.setHex(0xb9d6ff);
      lighting.hemisphereLight.groundColor.setHex(0x081018);
      lighting.cyanAccent.intensity = 10;
      lighting.cyanAccent.distance = 28;
      lighting.amberAccent.intensity = 8;
      lighting.amberAccent.distance = 24;
      scene.environmentIntensity = 1;
      hybridBouncePass.uniforms.amount.value = 0.18;
      hybridBouncePass.uniforms.shadowLift.value = 0.08;
      hybridGradePass.uniforms.contrast.value = 1.0;
      hybridGradePass.uniforms.saturation.value = 1.0;
      hybridGradePass.uniforms.vignette.value = 0.0;
      ssaoPass.aoClamp = 0.62;
    }
    syncHybridParallaxMaterials();
  }

  function applyGlowLights() {
    const modeBoost = renderMode === "hybrid" ? 1.75 : 1.1;
    const emissiveBoost = renderMode === "hybrid" ? hybridSettings.emissiveBoost : 1;
    const activeCount = Math.min(glowLights.length, glowLightSources.length);

    for (let i = 0; i < glowLights.length; i += 1) {
      const light = glowLights[i];
      if (i >= activeCount) {
        light.visible = false;
        continue;
      }
      const source = glowLightSources[i];
      light.visible = true;
      light.position.set(source.x, source.y, source.z);
      light.intensity = (2.3 + source.strength * 2.1) * modeBoost * emissiveBoost;
      light.distance = 7 + source.strength * 6;
      light.decay = 2;
    }
  }

  function applyWorldTime() {
    const phase = fixedWorldTimeMinutes / 1440;
    const angle = phase * Math.PI * 2 - Math.PI * 0.5;
    const elevation = Math.sin(angle);
    const daylight = clamp(elevation * 0.5 + 0.5, 0, 1);
    const sunrise = smoothstep(0.12, 0.24, daylight);
    const sunset = 1 - smoothstep(0.78, 0.92, daylight);
    const dayFactor = sunrise * sunset;
    const warmFactor = smoothstep(0.06, 0.18, daylight) * (1 - smoothstep(0.76, 0.9, daylight));
    const nightFactor = 1 - dayFactor;

    const sunRadius = 210;
    const moonAngle = angle + Math.PI;
    const sunPosition = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0.18)
      .normalize()
      .multiplyScalar(sunRadius);
    const moonPosition = new THREE.Vector3(Math.cos(moonAngle), Math.sin(moonAngle), -0.22)
      .normalize()
      .multiplyScalar(sunRadius);

    lighting.sunLight.position.copy(sunPosition);
    lighting.sunLight.target.position.set(0, 0, 0);
    lighting.sunLight.intensity = (0.1 + dayFactor * 5.8 + warmFactor * 0.35) * (renderMode === "hybrid" ? hybridSettings.sunBoost : 1);
    lighting.sunLight.color.setHSL(0.11 + warmFactor * 0.04, 0.7, 0.58 + dayFactor * 0.1);
    lighting.hemisphereLight.intensity = 0.16 + dayFactor * 0.52 + nightFactor * 0.22;
    lighting.hemisphereLight.color.setHSL(0.58, 0.32, 0.72 + dayFactor * 0.1);
    lighting.hemisphereLight.groundColor.setHSL(0.08, 0.25, 0.12 + nightFactor * 0.08);
    lighting.cyanAccent.intensity = 4 + nightFactor * 8;
    lighting.amberAccent.intensity = 2 + dayFactor * 5 + warmFactor * 2;

    skyState.update(sunPosition, moonPosition, daylight, nightFactor);
    const bgDay = new THREE.Color(0x8fb8e8);
    const bgNight = new THREE.Color(0x081019);
    const fogDay = new THREE.Color(0x92b7e0);
    const fogNight = new THREE.Color(0x0c1421);
    scene.background = bgNight.clone().lerp(bgDay, daylight);
    scene.fog.color.copy(fogNight).lerp(fogDay, daylight);
  }

  function sanitizeViewportSettings(input) {
    const next = {};
    if ("renderScale" in input) next.renderScale = clamp(input.renderScale, 0.4, 1);
    if ("dynamicLowRes" in input) next.dynamicLowRes = Boolean(input.dynamicLowRes);
    if ("lowResScale" in input) next.lowResScale = clamp(input.lowResScale, 0.25, 1);
    if ("bounces" in input) next.bounces = Math.round(clamp(input.bounces, 1, 10));
    if ("transmissiveBounces" in input) {
      next.transmissiveBounces = Math.round(clamp(input.transmissiveBounces, 0, 6));
    }
    if ("filterGlossyFactor" in input) {
      next.filterGlossyFactor = clamp(input.filterGlossyFactor, 0.2, 2);
    }
    if ("tilesX" in input) next.tilesX = Math.round(clamp(input.tilesX, 1, 6));
    if ("tilesY" in input) next.tilesY = Math.round(clamp(input.tilesY, 1, 6));
    if ("samplesPerFrame" in input) {
      next.samplesPerFrame = Math.round(clamp(input.samplesPerFrame, 1, 8));
    }
    if ("stillSamplesPerFrame" in input) {
      next.stillSamplesPerFrame = Math.round(clamp(input.stillSamplesPerFrame, 1, 12));
    }
    if ("minSamples" in input) next.minSamples = Math.round(clamp(input.minSamples, 1, 8));
    if ("maxPixelRatio" in input) next.maxPixelRatio = clamp(input.maxPixelRatio, 0.7, 2);
    if ("pauseWhenOverlayOpen" in input) {
      next.pauseWhenOverlayOpen = Boolean(input.pauseWhenOverlayOpen);
    }
    if ("preset" in input && typeof input.preset === "string") {
      next.preset = input.preset;
    }
    return next;
  }

  function getCappedPixelRatio() {
    return Math.min(window.devicePixelRatio, viewportSettings.maxPixelRatio, 2);
  }

  function rebuildPathTracerScene() {
    for (let i = pathTracerScene.children.length - 1; i >= 0; i -= 1) {
      const child = pathTracerScene.children[i];
      pathTracerScene.remove(child);

      if (child.isMesh) {
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        for (const material of materials) {
          material?.dispose?.();
        }
      }
    }

    // Use a dedicated equirect procedural environment compatible with three-gpu-pathtracer.
    pathTracerScene.environment = pathTracerEnvironmentMap;
    pathTracerScene.background = null;
    pathTracerScene.fog = null;

    for (const sourceMesh of entities) {
      if (!sourceMesh.visible) {
        continue;
      }

      const materials = Array.isArray(sourceMesh.material)
        ? sourceMesh.material
        : [sourceMesh.material];
      const convertedMaterials = materials
        .map(convertToPathTraceMaterial)
        .filter(Boolean);

      if (convertedMaterials.length !== materials.length || convertedMaterials.length === 0) {
        continue;
      }

      sourceMesh.updateWorldMatrix(true, false);
      const pathMesh = new THREE.Mesh(
        sourceMesh.geometry,
        Array.isArray(sourceMesh.material) ? convertedMaterials : convertedMaterials[0],
      );
      sourceMesh.matrixWorld.decompose(pathMesh.position, pathMesh.quaternion, pathMesh.scale);
      pathMesh.visible = true;
      pathTracerScene.add(pathMesh);
    }

    const ptSun = new THREE.DirectionalLight(0xfff3d8, ptSunIntensity);
    ptSun.position.copy(lighting.sunLight.position);
    pathTracerScene.add(ptSun);

    const ptFill = new THREE.HemisphereLight(0x9fc4ef, 0x0a121a, ptFillIntensity);
    pathTracerScene.add(ptFill);

    pathTracer.setScene(pathTracerScene, camera);
  }

  function convertToPathTraceMaterial(material) {
    if (!material || material.isShaderMaterial || material.isRawShaderMaterial) {
      return null;
    }

    if (!("color" in material)) {
      return null;
    }

    const converted = new THREE.MeshStandardMaterial({
      color: material.color?.clone?.() ?? new THREE.Color(0xffffff),
      emissive: material.emissive?.clone?.() ?? new THREE.Color(0x000000),
      emissiveIntensity: material.emissiveIntensity ?? 0,
      metalness: material.metalness ?? 0,
      roughness: material.roughness ?? 1,
      map: material.map ?? null,
      normalMap: material.normalMap ?? null,
      roughnessMap: material.roughnessMap ?? null,
      metalnessMap: material.metalnessMap ?? null,
      aoMap: material.aoMap ?? null,
      bumpMap: material.bumpMap ?? null,
      bumpScale: material.bumpScale ?? 1,
      displacementMap: material.displacementMap ?? null,
      displacementScale: material.displacementScale ?? 1,
      displacementBias: material.displacementBias ?? 0,
      transparent: material.transparent ?? false,
      opacity: material.opacity ?? 1,
      alphaTest: material.alphaTest ?? 0,
      side: material.side ?? THREE.FrontSide,
      envMapIntensity: material.envMapIntensity ?? 1,
    });

    if (material.normalScale) {
      converted.normalScale = material.normalScale.clone();
    }

    return converted;
  }

  function formatPathTracerError(error, phase) {
    if (!(error instanceof Error)) {
      return "Path tracing unavailable on this browser/device";
    }

    const firstStackLine = error.stack?.split("\n")?.[1]?.trim();
    if (firstStackLine) {
      return `Path tracing unavailable (${phase}): ${error.message} @ ${firstStackLine}`;
    }

    return `Path tracing unavailable (${phase}): ${error.message}`;
  }

  function applyRenderSize(width, height, pixelRatio) {
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
    hybridBouncePass.uniforms.resolution.value.set(width, height);
    ssaoPass.setSize(width, height);
    bloomPass.setSize(width, height);
  }

  function trackMesh(mesh, materialKey, cameraCollision, skipRegister = false) {
    if (!skipRegister && materialKey) {
      materialLibrary.register(mesh, materialKey);
    }
    entities.push(mesh);
    attachHybridParallaxToMesh(mesh);

    if (cameraCollision) {
      cameraCollisionMeshes.push(mesh);
    }
  }

  function attachHybridParallaxToMesh(mesh) {
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      attachHybridParallaxToMaterial(material);
    }
  }

  function attachHybridParallaxToMaterial(material) {
    if (!material || material.userData?.hybridParallaxHooked) {
      return;
    }

    if (!ENABLE_HYBRID_PARALLAX_SHADER) {
      return;
    }

    const heightMap = material.userData?.hybridParallaxHeightMap;
    if (!heightMap || !material.map || !material.isMeshStandardMaterial) {
      return;
    }

    material.userData.hybridParallaxHooked = true;
    material.userData.hybridParallaxUniforms = {
      enabled: { value: renderMode === "hybrid" ? 1 : 0 },
      scale: {
        value: (material.userData.hybridParallaxScale ?? 0.24) * hybridSettings.parallaxDepth,
      },
      heightMap: { value: heightMap },
    };
    hybridParallaxMaterials.add(material);
    material.customProgramCacheKey = () => "hybrid-parallax-safe-v1";
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uHybridParallaxEnabled = material.userData.hybridParallaxUniforms.enabled;
      shader.uniforms.uHybridParallaxScale = material.userData.hybridParallaxUniforms.scale;
      shader.uniforms.uHybridParallaxHeightMap = material.userData.hybridParallaxUniforms.heightMap;

      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
uniform float uHybridParallaxEnabled;
uniform float uHybridParallaxScale;
uniform sampler2D uHybridParallaxHeightMap;
vec2 hybridParallaxUv(vec2 uv, vec3 viewDir) {
  if (uHybridParallaxEnabled < 0.5 || uHybridParallaxScale <= 0.0) {
    return uv;
  }
  vec3 v = normalize(viewDir);
  float grazing = 1.0 - clamp(abs(v.z), 0.0, 1.0);
  float strength = uHybridParallaxScale * mix(0.5, 2.2, grazing);
  vec2 dir = normalize(v.xy + vec2(1e-5));
  float h0 = texture2D(uHybridParallaxHeightMap, uv).r;
  vec2 uv1 = uv - dir * ((h0 - 0.5) * strength);
  float h1 = texture2D(uHybridParallaxHeightMap, uv1).r;
vec2 uv2 = uv1 - dir * ((h1 - 0.5) * strength * 0.5);
  return uv2;
}`,
        )
        .replace(
          "#include <map_fragment>",
          `#ifdef USE_MAP
vec2 hybridUv = hybridParallaxUv(vMapUv, normalize(vViewPosition));
vec4 sampledDiffuseColor = texture2D(map, hybridUv);
diffuseColor *= sampledDiffuseColor;
#endif`,
        );
    };
    material.needsUpdate = true;
  }

  function syncHybridParallaxMaterials() {
    const active = renderMode === "hybrid";
    for (const material of hybridParallaxMaterials) {
      const uniforms = material.userData?.hybridParallaxUniforms;
      if (!uniforms) {
        continue;
      }
      uniforms.enabled.value = active ? 1 : 0;
      uniforms.scale.value = active
        ? (material.userData.hybridParallaxScale ?? 0.24) * hybridSettings.parallaxDepth
        : 0;
    }
  }

  function trackRenderablePathTracePose(renderable) {
    const body = renderable.body;
    const linearSpeed =
      Math.hypot(body.velocity.x, body.velocity.y, body.velocity.z);
    const angularSpeed =
      Math.hypot(body.angularVelocity.x, body.angularVelocity.y, body.angularVelocity.z);
    const mostlyStill =
      linearSpeed < PT_LINEAR_VELOCITY_EPSILON &&
      angularSpeed < PT_ANGULAR_VELOCITY_EPSILON;

    const previous = renderable.__pathTracePose;
    const current = {
      px: body.position.x,
      py: body.position.y,
      pz: body.position.z,
      qx: body.quaternion.x,
      qy: body.quaternion.y,
      qz: body.quaternion.z,
      qw: body.quaternion.w,
    };

    if (!previous) {
      renderable.__pathTracePose = current;
      return true;
    }

    const dx = current.px - previous.px;
    const dy = current.py - previous.py;
    const dz = current.pz - previous.pz;
    const positionDeltaSq = dx * dx + dy * dy + dz * dz;

    const quatDot =
      current.qx * previous.qx +
      current.qy * previous.qy +
      current.qz * previous.qz +
      current.qw * previous.qw;
    const rotationDelta = 1 - Math.abs(quatDot);

    const changed =
      positionDeltaSq > PT_POSITION_EPSILON * PT_POSITION_EPSILON ||
      rotationDelta > PT_ROTATION_EPSILON;

    if (changed && !mostlyStill) {
      renderable.__pathTracePose = current;
      return true;
    }

    return false;
  }

  function makeDebugMaterials(material) {
    const toDebugMaterial = (sourceMaterial, index = 0) => {
      const color =
        sourceMaterial?.color?.clone?.() ??
        new THREE.Color(index === 0 ? 0xff00ff : 0x00ffff);
      const debugMaterial = new THREE.MeshBasicMaterial({
        color,
        map: sourceMaterial?.map ?? null,
        transparent: sourceMaterial?.transparent ?? false,
        opacity: sourceMaterial?.opacity ?? 1,
        side: THREE.DoubleSide,
        fog: false,
        toneMapped: false,
      });
      debugMaterial.map?.colorSpace && (debugMaterial.map.colorSpace = THREE.SRGBColorSpace);
      return debugMaterial;
    };

    if (Array.isArray(material)) {
      return material.map((entry, index) => toDebugMaterial(entry, index));
    }

    return toDebugMaterial(material);
  }

}

function nextAnimationFrame() {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

const sampleSignalCanvas = document.createElement("canvas");
const sampleSignalContext = sampleSignalCanvas.getContext("2d", {
  willReadFrequently: true,
});

function sampleTileSignal(sourceCanvas, gridX, gridY) {
  sampleSignalCanvas.width = gridX;
  sampleSignalCanvas.height = gridY;
  sampleSignalContext.drawImage(sourceCanvas, 0, 0, gridX, gridY);
  const imageData = sampleSignalContext.getImageData(0, 0, gridX, gridY);
  const signal = new Float32Array(gridX * gridY);

  for (let i = 0; i < signal.length; i += 1) {
    const offset = i * 4;
    const r = imageData.data[offset] / 255;
    const g = imageData.data[offset + 1] / 255;
    const b = imageData.data[offset + 2] / 255;
    signal[i] = r * 0.2126 + g * 0.7152 + b * 0.0722;
  }

  return signal;
}

function computeSignalDelta(previousSignal, currentSignal) {
  const length = Math.min(previousSignal.length, currentSignal.length);
  if (length === 0) {
    return 0;
  }

  let total = 0;
  for (let i = 0; i < length; i += 1) {
    total += Math.abs(currentSignal[i] - previousSignal[i]);
  }

  return total / length;
}

function exportCanvasPngDataUrl(sourceCanvas, denoiseEnabled) {
  if (!denoiseEnabled) {
    return sourceCanvas.toDataURL("image/png");
  }

  const width = sourceCanvas.width;
  const height = sourceCanvas.height;
  const exportCanvas = document.createElement("canvas");
  exportCanvas.width = width;
  exportCanvas.height = height;
  const exportContext = exportCanvas.getContext("2d");
  exportContext.drawImage(sourceCanvas, 0, 0, width, height);

  const blurCanvas = document.createElement("canvas");
  blurCanvas.width = width;
  blurCanvas.height = height;
  const blurContext = blurCanvas.getContext("2d");
  blurContext.filter = "blur(0.7px)";
  blurContext.drawImage(sourceCanvas, 0, 0, width, height);

  exportContext.save();
  exportContext.globalAlpha = 0.28;
  exportContext.drawImage(blurCanvas, 0, 0, width, height);
  exportContext.restore();

  return exportCanvas.toDataURL("image/png");
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function wrapMinutes(value) {
  const wrapped = value % 1440;
  return wrapped < 0 ? wrapped + 1440 : wrapped;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function timestampLabel() {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

function addLighting(scene) {
  const hemisphereLight = new THREE.HemisphereLight(0xb9d6ff, 0x081018, 0.62);
  scene.add(hemisphereLight);

  const sunLight = new THREE.DirectionalLight(0xfff2d2, 5.4);
  sunLight.position.set(14, 20, 11);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 0.5;
  sunLight.shadow.camera.far = 60;
  sunLight.shadow.camera.left = -24;
  sunLight.shadow.camera.right = 24;
  sunLight.shadow.camera.top = 24;
  sunLight.shadow.camera.bottom = -24;
  sunLight.shadow.bias = -0.00012;
  sunLight.shadow.normalBias = 0.02;
  sunLight.target.position.set(0, 0, 0);
  scene.add(sunLight);
  scene.add(sunLight.target);

  const cyanAccent = new THREE.PointLight(0x58d8ff, 10, 28, 2);
  cyanAccent.position.set(-9, 5, 9);
  scene.add(cyanAccent);

  const amberAccent = new THREE.PointLight(0xffba6b, 8, 24, 2);
  amberAccent.position.set(8, 4, -7);
  scene.add(amberAccent);

  return {
    hemisphereLight,
    sunLight,
    cyanAccent,
    amberAccent,
  };
}

function createDynamicGlowLights(scene, count) {
  const lights = [];
  for (let index = 0; index < count; index += 1) {
    const light = new THREE.PointLight(0xffd890, 0, 8, 2);
    light.visible = false;
    light.castShadow = false;
    scene.add(light);
    lights.push(light);
  }
  return lights;
}

function addSky(scene, sunLight) {
  const sky = new Sky();
  sky.scale.setScalar(260);
  sky.material.fog = false;
  scene.add(sky);

  const sunPosition = sunLight.position.clone().normalize().multiplyScalar(210);
  const moonPosition = sunPosition.clone().multiplyScalar(-1);

  applySkyUniforms(sky, sunPosition);

  const sunCore = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSunTexture({
        size: 256,
        inner: "rgba(255, 248, 225, 1)",
        middle: "rgba(255, 205, 130, 0.95)",
        outer: "rgba(255, 154, 70, 0)",
      }),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
    }),
  );
  sunCore.position.copy(sunPosition);
  sunCore.scale.set(17, 17, 1);
  scene.add(sunCore);

  const sunHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSunTexture({
        size: 256,
        inner: "rgba(255, 220, 150, 0.45)",
        middle: "rgba(255, 183, 110, 0.18)",
        outer: "rgba(255, 165, 90, 0)",
      }),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
    }),
  );
  sunHalo.position.copy(sunPosition);
  sunHalo.scale.set(40, 40, 1);
  scene.add(sunHalo);

  const moonCore = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSunTexture({
        size: 256,
        inner: "rgba(226, 232, 255, 0.9)",
        middle: "rgba(183, 196, 230, 0.55)",
        outer: "rgba(164, 178, 220, 0)",
      }),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
    }),
  );
  moonCore.position.copy(moonPosition);
  moonCore.scale.set(12, 12, 1);
  scene.add(moonCore);

  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSunTexture({
        size: 256,
        inner: "rgba(224, 231, 255, 0.2)",
        middle: "rgba(168, 182, 220, 0.08)",
        outer: "rgba(155, 170, 210, 0)",
      }),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
    }),
  );
  moonHalo.position.copy(moonPosition);
  moonHalo.scale.set(28, 28, 1);
  scene.add(moonHalo);

  return {
    sunPosition,
    moonPosition,
    sunCore,
    sunHalo,
    moonCore,
    moonHalo,
    update(sunPos, moonPos, daylight, nightFactor) {
      sky.material.uniforms.sunPosition.value.copy(sunPos);
      sky.material.uniforms.turbidity.value = 1.6 + nightFactor * 0.6;
      sky.material.uniforms.rayleigh.value = 1.8 + daylight * 1.1;
      sky.material.uniforms.mieCoefficient.value = 0.0008 + nightFactor * 0.0004;
      sky.material.uniforms.mieDirectionalG.value = 0.94;

      sunCore.position.copy(sunPos);
      sunHalo.position.copy(sunPos);
      moonCore.position.copy(moonPos);
      moonHalo.position.copy(moonPos);
      moonCore.visible = nightFactor > 0.2;
      moonHalo.visible = nightFactor > 0.2;
    },
  };
}

function addAtmosphere(scene) {
  const glowGeometry = new THREE.SphereGeometry(45, 32, 18);
  const glowMaterial = new THREE.MeshBasicMaterial({
    color: 0x27496d,
    transparent: true,
    opacity: 0.04,
    side: THREE.BackSide,
  });
  const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
  scene.add(glowMesh);
}

function createSunTexture({ size, inner, middle, outer }) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;

  const context = canvas.getContext("2d");
  const radius = size / 2;
  const gradient = context.createRadialGradient(
    radius,
    radius,
    radius * 0.06,
    radius,
    radius,
    radius,
  );
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.35, middle);
  gradient.addColorStop(1, outer);

  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createSkyEnvironmentTarget(pmremGenerator, sunPosition) {
  const envScene = new THREE.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(260);
  applySkyUniforms(envSky, sunPosition);
  envScene.add(envSky);

  const envTarget = pmremGenerator.fromScene(envScene, 0.05);
  envSky.geometry.dispose();
  envSky.material.dispose();
  return envTarget;
}

function applySkyUniforms(sky, sunPosition) {
  sky.material.uniforms.turbidity.value = 1.8;
  sky.material.uniforms.rayleigh.value = 2.55;
  sky.material.uniforms.mieCoefficient.value = 0.0009;
  sky.material.uniforms.mieDirectionalG.value = 0.96;
  sky.material.uniforms.sunPosition.value.copy(sunPosition);
}

function withUv2(geometry) {
  geometry.setAttribute("uv2", new THREE.Float32BufferAttribute(geometry.attributes.uv.array, 2));
  return geometry;
}
