import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface ModelViewerOptions {
  modelUrl: string;
  onProgress?: (pct: number) => void;
  onLoaded?: () => void;
  onError?: (msg: string) => void;
}

export interface ModelViewerHandle {
  resetCamera: () => void;
  setAutoRotate: (enabled: boolean) => void;
  setWireframe: (enabled: boolean) => void;
  zoomBy: (factor: number) => void;
  dispose: () => void;
}

export function mountModelViewer3D(
  host: HTMLElement,
  options: ModelViewerOptions
): ModelViewerHandle {
  let disposed = false;
  let rafId = 0;

  const width = Math.max(180, host.clientWidth || 760);
  const height = Math.max(180, host.clientHeight || 360);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#09090d');

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 80);
  const defaultCamPos = new THREE.Vector3(2.8, 1.85, 3.2);
  const defaultTarget = new THREE.Vector3(0, 0.15, 0);
  camera.position.copy(defaultCamPos);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.25 : 2)
  );
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'none';

  host.replaceChildren(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const hemi = new THREE.HemisphereLight(0xf6f4ef, 0x16181f, 0.72);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
  keyLight.position.set(4.5, 6.5, 4.5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xa7f3d0, 0.55);
  rimLight.position.set(-4.0, 2.2, -3.5);
  scene.add(rimLight);

  const grid = new THREE.GridHelper(6.5, 22, 0x22c55e, 0x262630);
  grid.position.y = -0.66;
  const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
  gridMats.forEach((m) => {
    m.transparent = true;
    m.opacity = 0.22;
  });
  scene.add(grid);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enableRotate = true;
  controls.enableZoom = true;
  controls.enablePan = true;
  controls.minDistance = 0.55;
  controls.maxDistance = 12;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.85;
  controls.target.copy(defaultTarget);
  controls.update();

  const onInteractStart = () => {
    controls.autoRotate = false;
  };
  controls.addEventListener('start', onInteractStart);

  let loadedRoot: THREE.Object3D | null = null;

  const loader = new GLTFLoader();
  loader.load(
    options.modelUrl,
    (gltf) => {
      if (disposed) return;
      const rootObj = gltf.scene;
      loadedRoot = rootObj;

      // Measure raw bounds, center horizontally, rest base near studio floor
      const box = new THREE.Box3().setFromObject(rootObj);
      const sphere = new THREE.Sphere();
      box.getBoundingSphere(sphere);

      const scale = sphere.radius > 0.0001 ? 1.35 / sphere.radius : 1;
      rootObj.scale.setScalar(scale);
      rootObj.updateMatrixWorld(true);

      const scaledBox = new THREE.Box3().setFromObject(rootObj);
      const scaledCenter = new THREE.Vector3();
      scaledBox.getCenter(scaledCenter);

      rootObj.position.x -= scaledCenter.x;
      rootObj.position.z -= scaledCenter.z;
      rootObj.position.y += -0.65 - scaledBox.min.y;
      scene.add(rootObj);

      const finalBox = new THREE.Box3().setFromObject(rootObj);
      const finalSphere = new THREE.Sphere();
      finalBox.getBoundingSphere(finalSphere);

      defaultTarget.copy(finalSphere.center);
      const dist = Math.max(2.1, finalSphere.radius * 2.5);
      defaultCamPos.set(
        finalSphere.center.x + dist * 0.72,
        finalSphere.center.y + dist * 0.42,
        finalSphere.center.z + dist * 0.78
      );

      camera.position.copy(defaultCamPos);
      controls.target.copy(defaultTarget);
      controls.minDistance = Math.max(0.45, finalSphere.radius * 0.65);
      controls.maxDistance = Math.max(8, finalSphere.radius * 6);
      controls.update();

      options.onLoaded?.();
    },
    (xhr) => {
      if (disposed) return;
      if (xhr.total > 0) {
        options.onProgress?.(Math.min(99, Math.round((xhr.loaded / xhr.total) * 100)));
      }
    },
    (err) => {
      if (disposed) return;
      const msg = err instanceof Error ? err.message : 'Unable to load 3D model file.';
      options.onError?.(msg);
    }
  );

  const ro = new ResizeObserver(() => {
    if (disposed) return;
    const w = Math.max(240, host.clientWidth);
    const h = Math.max(200, host.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  ro.observe(host);

  const animate = () => {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  };
  rafId = requestAnimationFrame(animate);

  return {
    resetCamera: () => {
      camera.position.copy(defaultCamPos);
      controls.target.copy(defaultTarget);
      controls.update();
    },
    setAutoRotate: (enabled: boolean) => {
      controls.autoRotate = enabled;
    },
    setWireframe: (enabled: boolean) => {
      if (!loadedRoot) return;
      loadedRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mat = (obj as THREE.Mesh).material;
          const mats = Array.isArray(mat) ? mat : [mat];
          mats.forEach((m) => {
            if (m && 'wireframe' in m) {
              (m as THREE.MeshStandardMaterial).wireframe = enabled;
              m.needsUpdate = true;
            }
          });
        }
      });
    },
    zoomBy: (factor: number) => {
      const offset = camera.position.clone().sub(controls.target);
      const len = offset.length();
      const nextLen = Math.min(controls.maxDistance, Math.max(controls.minDistance, len * factor));
      offset.setLength(nextLen);
      camera.position.copy(controls.target).add(offset);
      controls.update();
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', onInteractStart);
      controls.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            if (!m) return;
            for (const key of Object.keys(m)) {
              const val = (m as unknown as Record<string, unknown>)[key];
              if (val && typeof val === 'object' && 'isTexture' in val) {
                (val as THREE.Texture).dispose();
              }
            }
            m.dispose();
          });
        }
      });

      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      host.replaceChildren();
    },
  };
}
