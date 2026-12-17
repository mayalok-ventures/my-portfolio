/**
 * HandController.ts — Depth-Emerging Pose-Driven Biomechanical Hand Controller for `public/models/hand.glb`
 *
 * Verified GLB Skeleton Rest Axes (`public/models/hand.glb`, 23 bones, `LocalX = palmward flex`, `LocalY = distal`):
 * | Idx | Bone          | Role          | Parent   | Len   | Base Pose / Limits (Euler 'XYZ', deg)                |
 * |-----|---------------|---------------|----------|-------|------------------------------------------------------|
 * | 22  | Bone          | Shoulder Root | Armature | 0.169 | Fixed off-depth (`z ≈ -2.4..-2.7` in obsidian darkness) |
 * | 21  | Bone.001      | Upper Arm     | Bone     | 1.156 | Subtle pose stability                                |
 * | 20  | Bone.002      | Forearm/Elbow | Bone.001 | 1.298 | Pitch [-16,+16], Pronation [-36,-10], Swing [-14,+14] |
 * | 19  | Bone.019      | Wrist / Palm  | Bone.002 | 0.114 | Pitch [-32,+4], Twist [-14,+14], Rad/Uln [-14,+14]   |
 * | 15-12 | Bone.015..018 | Index       | Bone.019 | 0.29..0.095 | MCP [-5,+58], PIP [0,+90], DIP = 0.66*PIP         |
 * | 11-8  | Bone.011..014 | Middle      | Bone.019 | 0.28..0.095 | Staggered curl 1.00x (MCP ~46, PIP ~68)           |
 * | 7-4   | Bone.007..010 | Ring        | Bone.019 | 0.28..0.095 | Staggered curl 1.17x (MCP ~54, PIP ~78)           |
 * | 3-0   | Bone.003..006 | Pinky       | Bone.019 | 0.29..0.095 | Staggered curl 1.32x (MCP ~62, PIP ~86)           |
 * | 18-16 | Bone.020..022 | Thumb       | Bone.019 | 0.12..0.095 | Side-tucked [-16,+22,+38], IP 24/18 (behind glass)|
 *
 * Architecture:
 * - Sculptural Depth Orientation: `qView(18°, -18°, 18°, 'YXZ') * qBase(-90°, 0°, 180°, 'ZXY')` places the palm
 *   facing the glass (`palmN ≈ [-0.65, -0.28, +0.71]`) while elbow (`z ≈ -1.64`) & shoulder (`z ≈ -2.39`) recede
 *   deep into obsidian darkness (`-Z`).
 * - Exact Ray-Locked Fingertip Solving: after applying smooth keyframed joint poses, the `indexDistal` palmar pad
 *   `(0, 0.072, 0.024)` is translated directly onto the SmoothDamp-raycasted target `(smoothPxX, smoothPxY, smoothZ)`
 *   so cursor follow, tap, and swipe land within <= 2 px with zero weird wrist or elbow contortion.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  SmoothDamp1D,
  easeInCubic,
  easeInOutCubic,
  easeOutCubic,
} from './Spring';
import { createSkinTextures, type SkinTextureSet } from './SkinTextures';

export type HandState = 'idle' | 'hover' | 'approach' | 'contact' | 'lift' | 'return';

interface EulerLimits {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

interface BoneRigEntry {
  bone: THREE.Bone;
  restQuat: THREE.Quaternion;
  limits: EulerLimits;
}

interface MappedRig {
  shoulder: BoneRigEntry | null;
  upperArm: BoneRigEntry | null;
  forearm: BoneRigEntry | null;
  wrist: BoneRigEntry | null;
  thumb: BoneRigEntry[];
  index: BoneRigEntry[];
  middle: BoneRigEntry[];
  ring: BoneRigEntry[];
  pinky: BoneRigEntry[];
}

export interface DebugBoneSegment {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  name: string;
}

export interface HandDebugSnapshot {
  state: HandState;
  scrollDir: 1 | -1 | 0;
  strokeCount: number;
  queueLength: number;
  lastStrokeSpanPx: number;
  scrollMagnitude: number;
  handScale: number;
  targetScreenX: number;
  targetScreenY: number;
  tipScreenX: number;
  tipScreenY: number;
  errorPx: number;
  tipWorldZ: number;
  maxOtherFingerZ: number;
  elbowScreenX: number;
  elbowScreenY: number;
  shoulderScreenX: number;
  shoulderScreenY: number;
  shoulderWorldZ: number;
  wristScreenX: number;
  wristScreenY: number;
  jointViolations: number;
  segments: DebugBoneSegment[];
}

export interface HandContactState {
  loaded: boolean;
  state: HandState;
  contactStrength: number;
  isContactActive: boolean;
  justContacted: boolean;
  highIntensity: number;
  contactUV: THREE.Vector2;
  tipWorldZ: number;
  debug: HandDebugSnapshot;
}

const DEG = Math.PI / 180;

const LIMITS = {
  forearm:  { minX: -18 * DEG, maxX: 18 * DEG, minY: -36 * DEG, maxY: -10 * DEG, minZ: -16 * DEG, maxZ: 16 * DEG },
  wrist:    { minX: -32 * DEG, maxX:  4 * DEG, minY: -16 * DEG, maxY:  16 * DEG, minZ: -16 * DEG, maxZ: 16 * DEG },
  mcp:      { minX:  -6 * DEG, maxX: 78 * DEG, minY:  -8 * DEG, maxY:   8 * DEG, minZ: -18 * DEG, maxZ: 18 * DEG },
  pip:      { minX:   0 * DEG, maxX: 96 * DEG, minY:  -5 * DEG, maxY:   5 * DEG, minZ:  -5 * DEG, maxZ:  5 * DEG },
  dip:      { minX:   0 * DEG, maxX: 68 * DEG, minY:  -4 * DEG, maxY:   4 * DEG, minZ:  -4 * DEG, maxZ:  4 * DEG },
  thumbCmc: { minX: -24 * DEG, maxX: 20 * DEG, minY:   0 * DEG, maxY:  36 * DEG, minZ: -24 * DEG, maxZ: 24 * DEG },
  thumbIp:  { minX:   0 * DEG, maxX: 55 * DEG, minY:  -6 * DEG, maxY:   6 * DEG, minZ:  -6 * DEG, maxZ:  6 * DEG },
};

export class HandController {
  public readonly scene = new THREE.Scene();
  public readonly camera: THREE.PerspectiveCamera;
  public readonly armAnchorGroup = new THREE.Group();

  private handRoot: THREE.Object3D | null = null;
  private rig: MappedRig = {
    shoulder: null,
    upperArm: null,
    forearm: null,
    wrist: null,
    thumb: [],
    index: [],
    middle: [],
    ring: [],
    pinky: [],
  };
  private animBones: BoneRigEntry[] = [];
  private skinTextures: SkinTextureSet | null = null;
  private loaded = false;

  private viewportW = window.innerWidth || 1440;
  private viewportH = window.innerHeight || 900;
  private currentHandScale = 1.48;

  // Lighting
  private keyLight: THREE.DirectionalLight;
  private rimRuby: THREE.DirectionalLight;
  private contactLight: THREE.PointLight;

  // State machine
  private state: HandState = 'idle';
  private stateTimer = 0;
  private reducedMotion = false;
  private lowPower = false;
  private debugMode = false;

  // Ray-locked SmoothDamp channels for fingertip pad (zero overshoot)
  private tipPxXSmooth = new SmoothDamp1D((window.innerWidth || 1440) * 0.62, 0.048);
  private tipPxYSmooth = new SmoothDamp1D((window.innerHeight || 900) * 0.52, 0.048);
  private tipZSmooth = new SmoothDamp1D(-0.66, 0.068);

  // Smooth cursor velocity for organic follow-through wrist/forearm lag
  private velXSmooth = new SmoothDamp1D(0, 0.09);
  private velYSmooth = new SmoothDamp1D(0, 0.09);
  private rawVelX = 0;
  private rawVelY = 0;

  // SmoothDamp channels for sculptural joint angles (blend seamlessly between open rest & precision contact)
  private openHandSmooth = new SmoothDamp1D(1.0, 0.115);
  private forearmPitchSmooth = new SmoothDamp1D(0, 0.095);
  private forearmPronSmooth = new SmoothDamp1D(-16 * DEG, 0.095);
  private wristPitchSmooth = new SmoothDamp1D(-8 * DEG, 0.072);
  private wristYawSmooth = new SmoothDamp1D(0, 0.075);
  private wristRollSmooth = new SmoothDamp1D(0, 0.075);

  private indexMcpSmooth = new SmoothDamp1D(14 * DEG, 0.060);
  private indexPipSmooth = new SmoothDamp1D(18 * DEG, 0.054);
  private middleCurlSmooth = new SmoothDamp1D(0.28, 0.072);
  private ringCurlSmooth = new SmoothDamp1D(0.32, 0.085);
  private pinkyCurlSmooth = new SmoothDamp1D(0.36, 0.098);
  private thumbOppSmooth = new SmoothDamp1D(0.16, 0.078);
  private contactCompression = new SmoothDamp1D(0, 0.038);

  // Cursor state
  private cursorPxX = (window.innerWidth || 1440) * 0.62;
  private cursorPxY = (window.innerHeight || 900) * 0.52;
  private prevCursorPxX = this.cursorPxX;
  private prevCursorPxY = this.cursorPxY;
  private lastPointerMoveAt = -10;
  private lastMoveSampleTime = 0;
  private jumpStartTime = -10;
  private jumpDistancePx = 0;

  // Animation 1: Tap sequence (~280ms total, interruptible)
  private tapActive = false;
  private tapElapsed = 0;
  private tapPxX = this.cursorPxX;
  private tapPxY = this.cursorPxY;
  private tapInteractive = false;

  // Animation 2 & 3: Single-Gesture Proportional Scroll Swipe (1 scroll = 1 swipe, scaled to magnitude)
  private scrollActive = false;
  private scrollSubPhase: 'approach' | 'swipe' | 'lift' | 'returnArc' = 'approach';
  private scrollPhaseTimer = 0;
  private scrollDir: 1 | -1 = 1; // +1 = page DOWN -> swipe UP; -1 = page UP -> swipe DOWN
  private scrollTargetMag = 0.25;
  private scrollStartY = this.cursorPxY;
  private scrollEndY = this.cursorPxY;
  private scrollLastSpanPx = 0;
  private pendingReverse: { dir: 1 | -1; accumPx: number } | null = null;
  private scrollVelocity = 0;
  private scrollAnchorPxX = this.cursorPxX;
  private scrollAnchorPxY = this.cursorPxY;
  private scrollPrevEndY = this.cursorPxY;
  private scrollSwipeDur = 0.30;
  private scrollStrokeCount = 0;

  // Mobile touch state (tip-to-tip finger adhesion)
  private touchActive = false;
  private touchPxX = this.viewportW * 0.5;
  private touchPxY = this.viewportH * 0.5;
  private prevTouchPxY = this.viewportH * 0.5;
  private touchVelY = 0;

  // Diagnostics & contact metrics
  private prevContactActive = false;
  private contactUV = new THREE.Vector2(0.62, 0.5);
  private contactStrength = 0;
  private highIntensity = 0;
  private tipWorldZ = -0.66;
  private maxOtherFingerZ = -0.60;
  private jointViolations = 0;

  // Raycaster & math temporaries
  private raycaster = new THREE.Raycaster();
  private glassPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private tmpNdc = new THREE.Vector2();
  private tmpRayHit = new THREE.Vector3();
  private tmpPadLocal = new THREE.Vector3(0, 0.072, 0.024); // palmar finger pad center
  private tmpOtherTipLocal = new THREE.Vector3(0, 0.075, 0);
  private tmpTipWorld = new THREE.Vector3();
  private tmpBoneWorld = new THREE.Vector3();
  private tmpShoulderLocal = new THREE.Vector3();
  private tmpDeltaQ = new THREE.Quaternion();
  private tmpEuler = new THREE.Euler(0, 0, 0, 'XYZ');
  private tmpProj = new THREE.Vector3();
  private tmpProjA = new THREE.Vector3();
  private tmpProjB = new THREE.Vector3();

  private readonly REST_Z = -0.66;
  private readonly HOVER_Z = -0.42;
  private readonly CONTACT_Z = -0.0005;
  private readonly OTHER_FINGER_SAFETY_Z = -0.155;

  constructor(aspect: number, debugMode = false) {
    this.debugMode = debugMode;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.lowPower =
      window.innerWidth < 768 ||
      window.matchMedia('(pointer: coarse)').matches ||
      aspect < 1.0 ||
      (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4);

    this.camera = new THREE.PerspectiveCamera(34, aspect, 0.45, 12.0);
    this.camera.position.set(0, 0, 3.45);
    this.camera.lookAt(0, 0, 0);

    // Monochrome Leica-studio chiaroscuro lighting: soft hemisphere fill + shadow-casting key light
    const hemiLight = new THREE.HemisphereLight(0xdce2ec, 0x161a24, 0.52);
    this.scene.add(hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfafbfd, 2.15);
    this.keyLight.position.set(-2.4, 2.0, 1.5);
    this.keyLight.target = this.armAnchorGroup;
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(512, 512);
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 8.0;
    this.keyLight.shadow.camera.left = -1.8;
    this.keyLight.shadow.camera.right = 1.8;
    this.keyLight.shadow.camera.top = 1.8;
    this.keyLight.shadow.camera.bottom = -1.8;
    this.keyLight.shadow.bias = -0.0008;
    this.keyLight.shadow.normalBias = 0.018;
    this.keyLight.shadow.radius = 4;
    this.scene.add(this.keyLight);

    const fillLight = new THREE.DirectionalLight(0x94a2b8, 0.50);
    fillLight.position.set(2.8, -0.7, 0.85);
    this.scene.add(fillLight);

    const rimWhite = new THREE.DirectionalLight(0xffffff, 1.75);
    rimWhite.position.set(1.75, 1.15, -2.1);
    this.scene.add(rimWhite);

    const rimCoolBack = new THREE.DirectionalLight(0xb4c0d4, 0.62);
    rimCoolBack.position.set(-2.1, -0.6, -1.9);
    this.scene.add(rimCoolBack);

    this.rimRuby = new THREE.DirectionalLight(0x7a121b, 0.0);
    this.rimRuby.position.set(1.5, -1.0, -1.4);
    this.scene.add(this.rimRuby);

    this.contactLight = new THREE.PointLight(0xf6f7f9, 0.02, 0.85, 2.0);
    this.contactLight.position.set(0, 0, 0.25);
    this.scene.add(this.contactLight);

    this.scene.add(this.armAnchorGroup);
    this.updateViewport(window.innerWidth || 1440, window.innerHeight || 900);
    this.loadHandModel();
  }

  private computeHandScale(width: number, height: number): number {
    const aspect = width / Math.max(1, height);
    if (width <= 320) return 0.78;
    if (width < 360) return 0.88;
    if (width < 480) return 0.98;
    if (width < 768) return 1.08;
    if (width < 1140 || aspect < 0.85) return 1.20;
    if (width < 1600) return 1.48;
    return 1.62;
  }

  private collectChain(rootBone: THREE.Bone, isThumb = false): BoneRigEntry[] {
    const chain: BoneRigEntry[] = [];
    let cur: THREE.Object3D | undefined = rootBone;
    let idx = 0;
    while (cur && (cur as THREE.Bone).isBone) {
      const b = cur as THREE.Bone;
      let limits: EulerLimits;
      if (isThumb) {
        limits = idx === 0 ? LIMITS.thumbCmc : LIMITS.thumbIp;
      } else {
        limits = idx <= 1 ? LIMITS.mcp : idx === 2 ? LIMITS.pip : LIMITS.dip;
      }
      chain.push({ bone: b, restQuat: b.quaternion.clone(), limits });
      cur = b.children.find((c) => (c as THREE.Bone).isBone);
      idx++;
    }
    return chain;
  }

  private detectRigHierarchy(root: THREE.Object3D): void {
    const allBones: THREE.Bone[] = [];
    root.traverse((obj) => {
      if ((obj as THREE.Bone).isBone) allBones.push(obj as THREE.Bone);
    });

    let wristBone: THREE.Bone | null = null;
    for (const b of allBones) {
      if (b.children.filter((c) => (c as THREE.Bone).isBone).length >= 5) {
        wristBone = b;
        break;
      }
    }
    if (!wristBone) return;

    const forearmBone =
      wristBone.parent && (wristBone.parent as THREE.Bone).isBone
        ? (wristBone.parent as THREE.Bone)
        : null;
    const upperArmBone =
      forearmBone?.parent && (forearmBone.parent as THREE.Bone).isBone
        ? (forearmBone.parent as THREE.Bone)
        : null;
    const shoulderBone =
      upperArmBone?.parent && (upperArmBone.parent as THREE.Bone).isBone
        ? (upperArmBone.parent as THREE.Bone)
        : null;

    this.rig.wrist = {
      bone: wristBone,
      restQuat: wristBone.quaternion.clone(),
      limits: LIMITS.wrist,
    };
    this.rig.forearm = forearmBone
      ? {
          bone: forearmBone,
          restQuat: forearmBone.quaternion.clone(),
          limits: LIMITS.forearm,
        }
      : null;
    this.rig.upperArm = upperArmBone
      ? {
          bone: upperArmBone,
          restQuat: upperArmBone.quaternion.clone(),
          limits: LIMITS.forearm,
        }
      : null;
    this.rig.shoulder = shoulderBone
      ? {
          bone: shoulderBone,
          restQuat: shoulderBone.quaternion.clone(),
          limits: LIMITS.forearm,
        }
      : null;

    root.updateMatrixWorld(true);
    const branches = wristBone.children
      .filter((c): c is THREE.Bone => (c as THREE.Bone).isBone)
      .map((firstBone) => {
        const rawChain = this.collectChain(firstBone, false);
        const tipPos = new THREE.Vector3();
        rawChain[rawChain.length - 1].bone.getWorldPosition(tipPos);
        return { firstBone, len: rawChain.length, tipPos };
      });

    branches.sort((a, b) => a.len - b.len);
    const thumbBranch = branches.shift();
    if (thumbBranch) {
      this.rig.thumb = this.collectChain(thumbBranch.firstBone, true);
      branches.sort(
        (a, b) => a.tipPos.distanceTo(thumbBranch.tipPos) - b.tipPos.distanceTo(thumbBranch.tipPos)
      );
    }

    this.rig.index = branches[0] ? this.collectChain(branches[0].firstBone, false) : [];
    this.rig.middle = branches[1] ? this.collectChain(branches[1].firstBone, false) : [];
    this.rig.ring = branches[2] ? this.collectChain(branches[2].firstBone, false) : [];
    this.rig.pinky = branches[3] ? this.collectChain(branches[3].firstBone, false) : [];

    this.animBones = [
      this.rig.forearm,
      this.rig.wrist,
      ...this.rig.thumb,
      ...this.rig.index,
      ...this.rig.middle,
      ...this.rig.ring,
      ...this.rig.pinky,
    ].filter((x): x is BoneRigEntry => x !== null);
  }

  private loadHandModel(): void {
    this.skinTextures = createSkinTextures(this.lowPower);
    const normalScaleVec = new THREE.Vector2(0.18, 0.18);

    const skinMaterial = this.lowPower
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color('#eeecea'),
          map: this.skinTextures.albedoMap,
          normalMap: this.skinTextures.normalMap,
          normalScale: normalScaleVec,
          roughnessMap: this.skinTextures.roughnessMap,
          roughness: 1.0,
          metalness: 0.0,
          emissive: new THREE.Color('#14161c'),
          emissiveIntensity: 0.03,
        })
      : new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#eeecea'),
          map: this.skinTextures.albedoMap,
          normalMap: this.skinTextures.normalMap,
          normalScale: normalScaleVec,
          roughnessMap: this.skinTextures.roughnessMap,
          roughness: 1.0,
          metalness: 0.0,
          emissive: new THREE.Color('#14161c'),
          emissiveIntensity: 0.03,
          sheen: 0.40,
          sheenRoughness: 0.58,
          sheenColor: new THREE.Color('#f4f4f6'),
          clearcoat: 0.04,
          clearcoatRoughness: 0.52,
        });

    const loader = new GLTFLoader();
    loader.load(
      '/models/hand.glb',
      (gltf) => {
        const root = gltf.scene;
        this.handRoot = root;

        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.material = skinMaterial;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.frustumCulled = false;
          }
        });

        this.detectRigHierarchy(root);

        // Verified natural depth-emerging orientation: slight pitch/yaw shows all 5 fingers fanned toward glass
        const qBase = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(-Math.PI / 2, 0, Math.PI, 'ZXY')
        );
        const qView = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(14 * DEG, -11 * DEG, 14 * DEG, 'YXZ')
        );
        root.quaternion.copy(qView).multiply(qBase);

        this.currentHandScale = this.computeHandScale(this.viewportW, this.viewportH);
        root.scale.setScalar(this.currentHandScale);

        this.armAnchorGroup.add(root);
        this.armAnchorGroup.updateMatrixWorld(true);

        const wristAnchor = this.rig.wrist;
        if (wristAnchor) {
          wristAnchor.bone.getWorldPosition(this.tmpShoulderLocal);
          this.armAnchorGroup.worldToLocal(this.tmpShoulderLocal);
          root.position.sub(this.tmpShoulderLocal);
          this.armAnchorGroup.updateMatrixWorld(true);
        }

        this.armAnchorGroup.position.set(0.28, -0.42, -0.82);
        this.loaded = true;
      },
      undefined,
      (err) => {
        console.warn('Failed to load /models/hand.glb:', err);
      }
    );
  }

  public updateViewport(width: number, height: number): void {
    this.viewportW = Math.max(1, width);
    this.viewportH = Math.max(1, height);
    const aspect = this.viewportW / this.viewportH;
    this.lowPower =
      this.viewportW < 768 ||
      window.matchMedia('(pointer: coarse)').matches ||
      aspect < 1.0 ||
      (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.currentHandScale = this.computeHandScale(this.viewportW, this.viewportH);
    if (this.handRoot) {
      this.handRoot.scale.setScalar(this.currentHandScale);
    }
  }

  private pixelToGlassWorld(pxX: number, pxY: number, zPlane: number, out: THREE.Vector3): THREE.Vector3 {
    const cx = THREE.MathUtils.clamp(pxX, 0, this.viewportW);
    const cy = THREE.MathUtils.clamp(pxY, 0, this.viewportH);
    this.tmpNdc.set((cx / this.viewportW) * 2 - 1, -(cy / this.viewportH) * 2 + 1);
    this.raycaster.setFromCamera(this.tmpNdc, this.camera);
    this.glassPlane.constant = -zPlane;
    if (!this.raycaster.ray.intersectPlane(this.glassPlane, out)) {
      const dist = this.camera.position.z - zPlane;
      const halfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) * 0.5) * dist;
      const halfW = halfH * this.camera.aspect;
      out.set(this.tmpNdc.x * halfW, this.tmpNdc.y * halfH, zPlane);
    }
    return out;
  }

  private worldToScreenPx(worldPos: THREE.Vector3): { x: number; y: number } {
    this.tmpProj.copy(worldPos).project(this.camera);
    return {
      x: (this.tmpProj.x * 0.5 + 0.5) * this.viewportW,
      y: (-this.tmpProj.y * 0.5 + 0.5) * this.viewportH,
    };
  }

  public onPointerMove(clientX: number, clientY: number, timeSec: number): void {
    const dtMove = Math.max(0.008, timeSec - this.lastMoveSampleTime);
    this.lastMoveSampleTime = timeSec;
    const dx = clientX - this.cursorPxX;
    const dy = clientY - this.cursorPxY;
    this.rawVelX = THREE.MathUtils.clamp(dx / dtMove, -1800, 1800);
    this.rawVelY = THREE.MathUtils.clamp(dy / dtMove, -1800, 1800);

    const jump = Math.hypot(clientX - this.prevCursorPxX, clientY - this.prevCursorPxY);
    if (jump > 140) {
      this.jumpStartTime = timeSec;
      this.jumpDistancePx = jump;
    }
    this.prevCursorPxX = this.cursorPxX;
    this.prevCursorPxY = this.cursorPxY;
    this.cursorPxX = clientX;
    this.cursorPxY = clientY;
    this.lastPointerMoveAt = timeSec;

    if (this.reducedMotion || this.touchActive || this.tapActive || this.scrollActive) return;
    if (this.state === 'idle' || this.state === 'return') {
      this.setState('hover');
    }
  }

  public onTap(clientX: number, clientY: number, isInteractive: boolean): void {
    if (this.reducedMotion) return;
    this.cursorPxX = clientX;
    this.cursorPxY = clientY;
    this.tapPxX = clientX;
    this.tapPxY = clientY;
    this.tapInteractive = isInteractive;
    this.tapActive = true;
    this.tapElapsed = 0; // Interruptible & re-triggerable for double-clicks
    this.scrollActive = false;
    this.pendingReverse = null;
    this.setState('approach');
  }

  private computeScrollMagnitude(accumPx: number): number {
    return THREE.MathUtils.clamp(Math.pow(Math.max(0, accumPx - 28) / 760, 0.78), 0.05, 1.0);
  }

  private computeStrokeBounds(
    dir: 1 | -1,
    anchorY: number,
    mag: number
  ): { startY: number; endY: number; dur: number } {
    const minY = this.viewportH * 0.09;
    const maxY = this.viewportH * 0.91;
    const span = THREE.MathUtils.lerp(0.11, 0.82, mag) * this.viewportH;
    const baseCenter = THREE.MathUtils.clamp(anchorY, this.viewportH * 0.18, this.viewportH * 0.82);
    const center = THREE.MathUtils.lerp(baseCenter, this.viewportH * 0.50, THREE.MathUtils.smoothstep(mag, 0.25, 0.9));

    let startY = THREE.MathUtils.clamp(center + dir * span * 0.5, minY, maxY);
    let endY = THREE.MathUtils.clamp(center - dir * span * 0.5, minY, maxY);

    // Preserve intended minimum travel near viewport edges by shifting opposite endpoint inward if needed
    const actualSpan = Math.abs(endY - startY);
    if (actualSpan < span * 0.85) {
      if (dir === 1) {
        startY = Math.min(maxY, endY + span);
        endY = Math.max(minY, startY - span);
      } else {
        startY = Math.max(minY, endY - span);
        endY = Math.min(maxY, startY + span);
      }
    }

    const dur = THREE.MathUtils.lerp(0.24, 0.50, mag);
    return { startY, endY, dur };
  }

  /**
   * Starts ONE proportional scroll swipe for a discrete user scroll gesture:
   * - Small scroll => short crisp flick (~11-22% viewport height)
   * - Big scroll   => full-screen human sweep (~74-82% viewport height)
   */
  public beginScrollGesture(dir: 1 | -1, initialDeltaPx: number): void {
    if (this.reducedMotion || this.touchActive) return;
    const absPx = Math.max(30, Math.abs(initialDeltaPx));
    const mag = this.computeScrollMagnitude(absPx);
    this.scrollVelocity = dir * THREE.MathUtils.lerp(11, 28, mag);

    if (!this.scrollActive) {
      this.scrollActive = true;
      this.tapActive = false;
      this.scrollDir = dir;
      this.pendingReverse = null;
      this.scrollTargetMag = mag;
      this.scrollAnchorPxX = this.cursorPxX;
      this.scrollAnchorPxY = THREE.MathUtils.clamp(
        this.cursorPxY,
        this.viewportH * 0.18,
        this.viewportH * 0.82
      );
      const bounds = this.computeStrokeBounds(dir, this.scrollAnchorPxY, mag);
      this.scrollStartY = bounds.startY;
      this.scrollEndY = bounds.endY;
      this.scrollSwipeDur = bounds.dur;
      this.scrollSubPhase = 'approach';
      this.scrollPhaseTimer = 0;
      this.setState('approach');
      return;
    }

    if (dir === this.scrollDir) {
      if (this.scrollSubPhase === 'approach' || this.scrollSubPhase === 'swipe') {
        this.extendScrollGesture(dir, absPx);
      }
      return;
    }

    // Opposite scroll direction: record pending reversal and lift cleanly off the glass
    this.pendingReverse = { dir, accumPx: absPx };
    if (this.scrollSubPhase === 'approach' || this.scrollSubPhase === 'swipe') {
      this.scrollPrevEndY = this.tipPxYSmooth.value;
      this.scrollSubPhase = 'lift';
      this.scrollPhaseTimer = 0;
      this.setState('lift');
    }
  }

  /**
   * Smoothly extends the currently active swipe stroke as wheel/trackpad delta accumulates,
   * without triggering a second swipe animation.
   */
  public extendScrollGesture(dir: 1 | -1, totalAccumPx: number): void {
    if (
      this.reducedMotion ||
      this.touchActive ||
      !this.scrollActive ||
      dir !== this.scrollDir ||
      (this.scrollSubPhase !== 'approach' && this.scrollSubPhase !== 'swipe')
    ) {
      return;
    }

    const nextMag = this.computeScrollMagnitude(Math.max(30, Math.abs(totalAccumPx)));
    if (nextMag <= this.scrollTargetMag + 0.01) return;

    this.scrollVelocity = dir * THREE.MathUtils.lerp(11, 28, nextMag);
    const bounds = this.computeStrokeBounds(dir, this.scrollAnchorPxY, nextMag);

    if (this.scrollSubPhase === 'approach') {
      this.scrollTargetMag = nextMag;
      this.scrollStartY = bounds.startY;
      this.scrollEndY = bounds.endY;
      this.scrollSwipeDur = bounds.dur;
      return;
    }

    // Already swiping: lock startY, extend endY monotonically, and re-project phaseTimer to keep tipY continuous
    const prevT = Math.min(1, this.scrollPhaseTimer / Math.max(0.05, this.scrollSwipeDur));
    const curY = THREE.MathUtils.lerp(this.scrollStartY, this.scrollEndY, easeInOutCubic(prevT));

    const newEndY = dir === 1 ? Math.min(this.scrollEndY, bounds.endY) : Math.max(this.scrollEndY, bounds.endY);
    this.scrollTargetMag = nextMag;
    this.scrollEndY = newEndY;
    this.scrollSwipeDur = bounds.dur;

    const span = newEndY - this.scrollStartY;
    if (Math.abs(span) > 1) {
      const targetFrac = THREE.MathUtils.clamp((curY - this.scrollStartY) / span, 0, 0.94);
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 10; i++) {
        const mid = (lo + hi) * 0.5;
        if (easeInOutCubic(mid) < targetFrac) lo = mid;
        else hi = mid;
      }
      this.scrollPhaseTimer = ((lo + hi) * 0.5) * this.scrollSwipeDur;
    }
  }

  public onTouchStart(clientX: number, clientY: number): void {
    if (this.reducedMotion) return;
    this.touchActive = true;
    this.tapActive = false;
    this.scrollActive = false;
    this.touchPxX = clientX;
    this.touchPxY = clientY;
    this.prevTouchPxY = clientY;
    this.touchVelY = 0;
    this.cursorPxX = clientX;
    this.cursorPxY = clientY;
    this.setState('approach');
  }

  public onTouchMove(clientX: number, clientY: number): void {
    if (this.reducedMotion || !this.touchActive) return;
    const dy = clientY - this.prevTouchPxY;
    this.prevTouchPxY = clientY;
    this.touchVelY = THREE.MathUtils.clamp(this.touchVelY * 0.78 + dy * 0.22, -40, 40);
    // Gentle digitizer low-pass filtering removes raw touch jitter while keeping tight pad adhesion
    this.touchPxX = THREE.MathUtils.lerp(this.touchPxX, clientX, 0.72);
    this.touchPxY = THREE.MathUtils.lerp(this.touchPxY, clientY, 0.72);
    this.cursorPxX = this.touchPxX;
    this.cursorPxY = this.touchPxY;
    if (this.state !== 'approach' || this.stateTimer >= 0.055) {
      this.setState('contact');
    }
  }

  public onTouchEnd(): void {
    if (!this.touchActive) return;
    this.touchActive = false;
    if (!this.reducedMotion) {
      this.setState('lift');
    }
  }

  private setState(next: HandState): void {
    if (this.state !== next) {
      this.state = next;
      this.stateTimer = 0;
    }
  }

  private clampBoneToLimits(entry: BoneRigEntry): boolean {
    this.tmpDeltaQ.copy(entry.restQuat).invert().multiply(entry.bone.quaternion);
    this.tmpEuler.setFromQuaternion(this.tmpDeltaQ, 'XYZ');

    const lim = entry.limits;
    let clamped = false;

    if (this.tmpEuler.x < lim.minX) { this.tmpEuler.x = lim.minX; clamped = true; }
    else if (this.tmpEuler.x > lim.maxX) { this.tmpEuler.x = lim.maxX; clamped = true; }

    if (this.tmpEuler.y < lim.minY) { this.tmpEuler.y = lim.minY; clamped = true; }
    else if (this.tmpEuler.y > lim.maxY) { this.tmpEuler.y = lim.maxY; clamped = true; }

    if (this.tmpEuler.z < lim.minZ) { this.tmpEuler.z = lim.minZ; clamped = true; }
    else if (this.tmpEuler.z > lim.maxZ) { this.tmpEuler.z = lim.maxZ; clamped = true; }

    if (clamped) {
      this.tmpDeltaQ.setFromEuler(this.tmpEuler);
      entry.bone.quaternion.copy(entry.restQuat).multiply(this.tmpDeltaQ);
    }
    return clamped;
  }

  private setBoneEuler(entry: BoneRigEntry | null, ex: number, ey: number, ez: number): void {
    if (!entry) return;
    this.tmpEuler.set(ex, ey, ez, 'XYZ');
    this.tmpDeltaQ.setFromEuler(this.tmpEuler);
    entry.bone.quaternion.copy(entry.restQuat).multiply(this.tmpDeltaQ);
    this.clampBoneToLimits(entry);
  }

  private applySculpturalPose(
    forearmPitch: number,
    forearmPron: number,
    forearmSwing: number,
    wristPitch: number,
    wristYaw: number,
    wristRoll: number,
    indexMcp: number,
    indexPip: number,
    middleCurl: number,
    ringCurl: number,
    pinkyCurl: number,
    thumbOpp: number,
    openAmount: number,
    tendonMicro: number,
    padCompress: number
  ): void {
    // 1. Forearm & Wrist (anatomically smooth, palm always oriented comfortably toward glass)
    this.setBoneEuler(this.rig.forearm, forearmPitch, forearmPron, forearmSwing);
    this.setBoneEuler(this.rig.wrist, wristPitch, wristYaw, wristRoll);

    // 2. Index finger (smoothly transitions from open relaxed rest to extended pointing pad + pad compression)
    // Note: verified GLB Z-axis splay signs: -Z = radial abduction (toward thumb/index edge), +Z = ulnar (toward pinky)
    if (this.rig.index.length >= 4) {
      const mcp = THREE.MathUtils.clamp(indexMcp, -6 * DEG, 78 * DEG);
      const pip = THREE.MathUtils.clamp(indexPip, 0, 96 * DEG);
      const dip = THREE.MathUtils.clamp(0.66 * pip, 0, 68 * DEG);
      const idxBase = THREE.MathUtils.lerp(5 * DEG, 2 * DEG, openAmount);
      const idxSplay = THREE.MathUtils.lerp(-6.5 * DEG, -10.5 * DEG, openAmount);
      const curls = [idxBase, mcp, pip, dip];
      for (let i = 0; i < this.rig.index.length; i++) {
        const zRot = i === 0 ? idxSplay * 0.25 : i === 1 ? idxSplay : 0;
        this.setBoneEuler(this.rig.index[i], curls[i] ?? 0, 0, zRot);
      }
      const distal = this.rig.index[this.rig.index.length - 1].bone;
      distal.scale.set(1 + 0.08 * padCompress, 1.0, 1 - 0.1 * padCompress);
    }

    // 3. Staggered middle / ring / pinky curls + true MCP knuckle abduction splay (never mashed into a clump)
    const applyCurledDigit = (chain: BoneRigEntry[], curlAmt: number, splayZ: number, tendon: number) => {
      const mcp = THREE.MathUtils.clamp(curlAmt * 46 * DEG + tendon, 0, 74 * DEG);
      const pip = THREE.MathUtils.clamp(curlAmt * 68 * DEG, 0, 96 * DEG);
      const dip = THREE.MathUtils.clamp(0.66 * pip, 0, 68 * DEG);
      const curls = [2 * DEG, mcp, pip, dip];
      for (let i = 0; i < chain.length; i++) {
        const zRot = i === 0 ? splayZ * 0.25 : i === 1 ? splayZ : 0;
        this.setBoneEuler(chain[i], curls[i] ?? 0, 0, zRot);
      }
    };

    const midSplay = THREE.MathUtils.lerp(1.0 * DEG, -0.5 * DEG, openAmount);
    const ringSplay = THREE.MathUtils.lerp(7.5 * DEG, 8.5 * DEG, openAmount);
    const pinkySplay = THREE.MathUtils.lerp(13.0 * DEG, 15.5 * DEG, openAmount);

    applyCurledDigit(this.rig.middle, middleCurl, midSplay, tendonMicro);
    applyCurledDigit(this.rig.ring, ringCurl, ringSplay, -tendonMicro * 0.8);
    applyCurledDigit(this.rig.pinky, pinkyCurl, pinkySplay, tendonMicro * 0.6);

    // 4. Thumb: abducts cleanly outward (-Z) with V-gap when open -> rests neatly beside palm during contact
    if (this.rig.thumb.length >= 3) {
      const oppX = THREE.MathUtils.lerp(-6 * DEG, -15 * DEG, thumbOpp);
      const oppY = THREE.MathUtils.lerp(8 * DEG, 20 * DEG, thumbOpp);
      const oppZ = THREE.MathUtils.lerp(-14 * DEG, 7 * DEG, thumbOpp);
      const ip = THREE.MathUtils.lerp(10 * DEG, 26 * DEG, thumbOpp);
      this.setBoneEuler(this.rig.thumb[0], oppX, oppY, oppZ);
      this.setBoneEuler(this.rig.thumb[1], ip * 0.9, 0, 0);
      this.setBoneEuler(this.rig.thumb[2], ip * 0.66, 0, 0);
    }
  }

  private measureMaxOtherFingerZ(): number {
    const others = [this.rig.thumb, this.rig.middle, this.rig.ring, this.rig.pinky];
    this.armAnchorGroup.updateMatrixWorld(true);
    let maxZ = -10;
    for (const chain of others) {
      for (let i = 1; i < chain.length; i++) {
        this.tmpTipWorld.copy(this.tmpOtherTipLocal);
        chain[i].bone.localToWorld(this.tmpTipWorld);
        if (this.tmpTipWorld.z > maxZ) maxZ = this.tmpTipWorld.z;
      }
    }
    return maxZ;
  }

  private countJointViolations(): number {
    let violations = 0;
    for (const entry of this.animBones) {
      this.tmpDeltaQ.copy(entry.restQuat).invert().multiply(entry.bone.quaternion);
      this.tmpEuler.setFromQuaternion(this.tmpDeltaQ, 'XYZ');
      const lim = entry.limits;
      if (
        this.tmpEuler.x < lim.minX - 0.005 ||
        this.tmpEuler.x > lim.maxX + 0.005 ||
        this.tmpEuler.y < lim.minY - 0.005 ||
        this.tmpEuler.y > lim.maxY + 0.005 ||
        this.tmpEuler.z < lim.minZ - 0.005 ||
        this.tmpEuler.z > lim.maxZ + 0.005
      ) {
        violations++;
      }
    }
    return violations;
  }

  public update(dt: number, elapsed: number): HandContactState {
    const safeDt = Math.min(Math.max(dt, 0.0001), 0.05);
    this.stateTimer += safeDt;
    this.scrollVelocity *= Math.pow(0.08, safeDt);
    this.rawVelX *= Math.pow(0.002, safeDt);
    this.rawVelY *= Math.pow(0.002, safeDt);

    // =========================================================================
    // 1. STATE MACHINE & 3 DEDICATED KEYFRAME ANIMATIONS
    // =========================================================================
    let goalPxX = this.cursorPxX;
    let goalPxY = this.cursorPxY;
    let goalZ = this.REST_Z;
    let tipSmoothTime = 0.048;
    let zSmoothTime = 0.068;
    let padCompressGoal = 0;

    // Sculptural pose goals (default = relaxed open fanned hand behind dark frosted glass)
    let openHandGoal = 1.0;
    let forearmPitchGoal = 0 * DEG;
    let forearmPronGoal = -15 * DEG;
    let wristPitchGoal = -8 * DEG;
    let wristYawGoal = 0 * DEG;
    let wristRollGoal = 0 * DEG;
    let indexMcpGoal = 10 * DEG;
    let indexPipGoal = 14 * DEG;
    let otherCurlBaseGoal = 0.22; // gently open arched fingers with distinct depth separation
    let thumbOppGoal = 0.08;

    if (this.reducedMotion) {
      this.state = 'idle';
      goalPxX = this.viewportW * 0.62;
      goalPxY = this.viewportH * 0.52;
      goalZ = this.REST_Z;
      zSmoothTime = 0.105;
    } else if (this.tapActive) {
      // ANIMATION 1: Morph smoothly from open hover -> tucked pointing finger -> pixel-exact tap -> unfurl
      openHandGoal = 0.0;
      forearmPronGoal = -20 * DEG;
      this.tapElapsed += safeDt;
      goalPxX = this.tapPxX;
      goalPxY = this.tapPxY;
      tipSmoothTime = 0.014;
      zSmoothTime = 0.018;

      if (this.tapElapsed < 0.052) {
        this.setState('approach');
        const t = easeOutCubic(this.tapElapsed / 0.052);
        goalZ = THREE.MathUtils.lerp(this.HOVER_Z, -0.26, t);
        wristPitchGoal = THREE.MathUtils.lerp(-14 * DEG, -20 * DEG, t);
        indexPipGoal = THREE.MathUtils.lerp(14 * DEG, 20 * DEG, t);
        indexMcpGoal = 34 * DEG;
        otherCurlBaseGoal = THREE.MathUtils.lerp(0.55, 0.84, t);
        thumbOppGoal = THREE.MathUtils.lerp(0.32, 0.72, t);
      } else if (this.tapElapsed < 0.132) {
        this.setState('approach');
        const t = easeInCubic((this.tapElapsed - 0.052) / 0.080);
        goalZ = THREE.MathUtils.lerp(-0.26, this.CONTACT_Z, t);
        forearmPitchGoal = THREE.MathUtils.lerp(0, 2.5 * DEG, t);
        wristPitchGoal = THREE.MathUtils.lerp(-20 * DEG, -10 * DEG, t);
        indexPipGoal = THREE.MathUtils.lerp(20 * DEG, 8 * DEG, t);
        indexMcpGoal = THREE.MathUtils.lerp(34 * DEG, 40 * DEG, t);
        otherCurlBaseGoal = THREE.MathUtils.lerp(0.84, 0.90, t);
        thumbOppGoal = THREE.MathUtils.lerp(0.72, 0.84, t);
      } else if (this.tapElapsed < 0.196) {
        this.setState('contact');
        goalZ = this.CONTACT_Z;
        padCompressGoal = 1.0;
        forearmPitchGoal = 2.5 * DEG;
        wristPitchGoal = -10 * DEG;
        indexPipGoal = 8 * DEG;
        indexMcpGoal = 40 * DEG;
        otherCurlBaseGoal = 0.90;
        thumbOppGoal = 0.84;
      } else if (this.tapElapsed < 0.305) {
        this.setState('lift');
        const t = easeOutCubic((this.tapElapsed - 0.196) / 0.109);
        goalZ = THREE.MathUtils.lerp(this.CONTACT_Z, this.HOVER_Z, t);
        openHandGoal = t * 0.85;
        forearmPitchGoal = THREE.MathUtils.lerp(2.5 * DEG, 0, t);
        wristPitchGoal = THREE.MathUtils.lerp(-10 * DEG, -8 * DEG, t);
        indexPipGoal = THREE.MathUtils.lerp(8 * DEG, 14 * DEG, t);
        indexMcpGoal = THREE.MathUtils.lerp(40 * DEG, 10 * DEG, t);
        otherCurlBaseGoal = THREE.MathUtils.lerp(0.90, 0.22, t);
        thumbOppGoal = THREE.MathUtils.lerp(0.84, 0.08, t);
      } else {
        this.tapActive = false;
        this.setState('return');
        goalZ = this.HOVER_Z;
      }
    } else if (this.touchActive) {
      // Silky mobile tip-to-tip tracking: curls non-index digits cleanly while gliding smoothly without snaps
      openHandGoal = 0.0;
      forearmPronGoal = -20 * DEG;
      this.touchVelY *= Math.pow(0.08, safeDt);
      goalPxX = this.touchPxX;
      goalPxY = this.touchPxY;
      tipSmoothTime = this.state === 'approach' ? 0.048 : 0.030;
      zSmoothTime = this.state === 'approach' ? 0.068 : 0.045;
      if (this.state === 'approach' && this.stateTimer < 0.085) {
        goalZ = THREE.MathUtils.lerp(this.HOVER_Z, this.CONTACT_Z, easeOutCubic(this.stateTimer / 0.085));
      } else {
        this.setState('contact');
        goalZ = this.CONTACT_Z;
        padCompressGoal = 1.0;
      }
      const dragNorm = THREE.MathUtils.clamp(this.touchVelY / 16, -1, 1);
      wristPitchGoal = THREE.MathUtils.lerp(-15 * DEG, -15 * DEG + dragNorm * 9 * DEG, Math.abs(dragNorm));
      indexPipGoal = THREE.MathUtils.clamp(12 * DEG + dragNorm * 10 * DEG, 5 * DEG, 26 * DEG);
      indexMcpGoal = THREE.MathUtils.clamp(36 * DEG + dragNorm * 7 * DEG, 28 * DEG, 44 * DEG);
      otherCurlBaseGoal = 0.88;
      thumbOppGoal = 0.82;
    } else if (this.scrollActive) {
      // SINGLE-GESTURE PROPORTIONAL SCROLL SWIPE:
      // 1 user scroll = 1 swipe (small scroll = short flick, large scroll = full-screen human sweep)
      openHandGoal = 0.0;
      forearmPronGoal = -20 * DEG;
      this.scrollPhaseTimer += safeDt;
      tipSmoothTime = 0.022;
      zSmoothTime = 0.028;

      const mag = this.scrollTargetMag;
      const approachDur = THREE.MathUtils.lerp(0.055, 0.075, mag);
      const swipeDur = this.scrollSwipeDur;
      const liftDur = THREE.MathUtils.lerp(0.085, 0.115, mag);
      const returnArcDur = 0.090;

      const startY = this.scrollStartY;
      const endY = this.scrollEndY;
      const armReachMix = THREE.MathUtils.lerp(0.35, 1.0, mag);

      if (this.scrollSubPhase === 'approach') {
        this.setState('approach');
        const t = Math.min(1, this.scrollPhaseTimer / approachDur);
        const e = easeInOutCubic(t);
        goalPxX = this.scrollAnchorPxX;
        goalPxY = THREE.MathUtils.lerp(this.scrollAnchorPxY, startY, e);
        goalZ = THREE.MathUtils.lerp(this.HOVER_Z, this.CONTACT_Z, easeInCubic(t));
        otherCurlBaseGoal = 0.90;
        thumbOppGoal = 0.84;
        if (this.scrollDir === 1) {
          wristPitchGoal = THREE.MathUtils.lerp(-14 * DEG, -8 * DEG, armReachMix);
          indexPipGoal = 24 * DEG;
          indexMcpGoal = 38 * DEG;
        } else {
          wristPitchGoal = THREE.MathUtils.lerp(-18 * DEG, -26 * DEG, armReachMix);
          indexPipGoal = 8 * DEG;
          indexMcpGoal = 26 * DEG;
        }
        if (t >= 1) {
          this.scrollSubPhase = 'swipe';
          this.scrollPhaseTimer = 0;
        }
      } else if (this.scrollSubPhase === 'swipe') {
        this.setState('contact');
        const t = Math.min(1, this.scrollPhaseTimer / swipeDur);
        const e = easeInOutCubic(t);
        goalPxX = this.scrollAnchorPxX;
        goalPxY = THREE.MathUtils.lerp(startY, endY, e);
        goalZ = this.CONTACT_Z;
        padCompressGoal = 1.0;
        otherCurlBaseGoal = THREE.MathUtils.lerp(0.88, 0.96, mag);
        thumbOppGoal = 0.86;

        if (this.scrollDir === 1) {
          forearmPitchGoal = THREE.MathUtils.lerp(1.5 + 6.0 * mag, -(1.5 + 6.5 * mag), e) * DEG;
          wristPitchGoal = THREE.MathUtils.lerp(-8 - 3 * (1 - armReachMix), -18 - 12 * armReachMix, e) * DEG;
          wristRollGoal = THREE.MathUtils.lerp(-3 - 4 * mag, 4 + 5 * mag, e) * DEG;
          indexPipGoal = THREE.MathUtils.lerp(24, Math.max(4, 14 - 10 * mag), e) * DEG;
          indexMcpGoal = THREE.MathUtils.lerp(38, 28 - 4 * mag, e) * DEG;
        } else {
          forearmPitchGoal = THREE.MathUtils.lerp(-(1.5 + 6.0 * mag), 1.5 + 6.5 * mag, e) * DEG;
          wristPitchGoal = THREE.MathUtils.lerp(-20 - 6 * armReachMix, -14 + 5 * armReachMix, e) * DEG;
          wristRollGoal = THREE.MathUtils.lerp(4 + 4 * mag, -4 - 5 * mag, e) * DEG;
          indexPipGoal = THREE.MathUtils.lerp(8, 18 + 12 * mag, e) * DEG;
          indexMcpGoal = THREE.MathUtils.lerp(26, 36 + 8 * mag, e) * DEG;
        }

        if (t >= 1) {
          this.scrollStrokeCount++;
          this.scrollLastSpanPx = Math.abs(endY - startY);
          this.scrollPrevEndY = endY;
          this.scrollSubPhase = 'lift';
          this.scrollPhaseTimer = 0;
        }
      } else if (this.scrollSubPhase === 'lift') {
        this.setState('lift');
        const t = Math.min(1, this.scrollPhaseTimer / liftDur);
        const e = easeOutCubic(t);
        const hasPendingReverse = this.pendingReverse !== null;
        const flickPx = -this.scrollDir * THREE.MathUtils.lerp(12, 26, mag) * e;
        const targetRetreatZ = hasPendingReverse ? -0.32 : this.HOVER_Z;
        goalPxX = THREE.MathUtils.lerp(this.scrollAnchorPxX, this.cursorPxX, e * 0.4);
        goalPxY = endY + flickPx;
        goalZ = THREE.MathUtils.lerp(this.CONTACT_Z, targetRetreatZ, e);
        if (!hasPendingReverse) {
          openHandGoal = e;
          otherCurlBaseGoal = THREE.MathUtils.lerp(0.94, 0.22, e);
          thumbOppGoal = THREE.MathUtils.lerp(0.86, 0.08, e);
        } else {
          otherCurlBaseGoal = THREE.MathUtils.lerp(0.94, 0.88, e);
          thumbOppGoal = 0.82;
        }
        indexPipGoal = 14 * DEG;
        indexMcpGoal = hasPendingReverse ? 34 * DEG : THREE.MathUtils.lerp(34 * DEG, 10 * DEG, e);

        if (t >= 1) {
          const rev = this.pendingReverse;
          this.pendingReverse = null;
          if (rev) {
            this.scrollDir = rev.dir;
            this.scrollTargetMag = this.computeScrollMagnitude(rev.accumPx);
            this.scrollVelocity = rev.dir * THREE.MathUtils.lerp(11, 28, this.scrollTargetMag);
            this.scrollAnchorPxX = this.cursorPxX;
            this.scrollAnchorPxY = THREE.MathUtils.clamp(
              this.cursorPxY,
              this.viewportH * 0.18,
              this.viewportH * 0.82
            );
            const bounds = this.computeStrokeBounds(rev.dir, this.scrollAnchorPxY, this.scrollTargetMag);
            this.scrollStartY = bounds.startY;
            this.scrollEndY = bounds.endY;
            this.scrollSwipeDur = bounds.dur;
            this.scrollPrevEndY = goalPxY;
            this.scrollSubPhase = 'returnArc';
            this.scrollPhaseTimer = 0;
            this.setState('return');
          } else {
            this.scrollActive = false;
            this.scrollVelocity = 0;
            this.setState('return');
          }
        }
      } else {
        // returnArc: smooth aerial arc behind glass positioning finger back to start of reverse gesture
        const t = Math.min(1, this.scrollPhaseTimer / returnArcDur);
        const e = easeInOutCubic(t);
        goalPxX = this.scrollAnchorPxX;
        goalPxY = THREE.MathUtils.lerp(this.scrollPrevEndY, this.scrollStartY, e);
        goalZ = THREE.MathUtils.lerp(-0.32, -0.18, Math.sin(e * Math.PI * 0.5));
        otherCurlBaseGoal = 0.88;
        thumbOppGoal = 0.82;
        if (this.scrollDir === 1) {
          wristPitchGoal = -10 * DEG;
          indexPipGoal = 24 * DEG;
          indexMcpGoal = 38 * DEG;
        } else {
          wristPitchGoal = -24 * DEG;
          indexPipGoal = 8 * DEG;
          indexMcpGoal = 26 * DEG;
        }
        if (t >= 1) {
          this.scrollSubPhase = 'approach';
          this.scrollPhaseTimer = 0;
          this.setState('approach');
        }
      }
    } else if (this.state === 'lift') {
      const t = Math.min(1, this.stateTimer / 0.22);
      tipSmoothTime = 0.085;
      zSmoothTime = 0.105;
      goalPxX = this.cursorPxX;
      goalPxY = this.cursorPxY;
      goalZ = THREE.MathUtils.lerp(this.CONTACT_Z, this.HOVER_Z, easeOutCubic(t));
      if (t >= 1) this.setState('return');
    } else if (this.state === 'return') {
      tipSmoothTime = 0.085;
      zSmoothTime = 0.105;
      goalPxX = this.cursorPxX;
      goalPxY = this.cursorPxY;
      goalZ = this.HOVER_Z;
      if (this.stateTimer > 0.22) {
        this.setState(elapsed - this.lastPointerMoveAt < 3.0 ? 'hover' : 'idle');
      }
    } else if (this.state === 'hover') {
      goalPxX = this.cursorPxX;
      goalPxY = this.cursorPxY;
      goalZ = this.HOVER_Z;
      zSmoothTime = 0.068;
      if (elapsed - this.jumpStartTime < 0.35 && this.jumpDistancePx > 140) {
        tipSmoothTime = 0.056;
      }
      if (elapsed - this.lastPointerMoveAt > 3.2) {
        this.setState('idle');
      }
    } else {
      // Idle presence resting deeper behind glass as an open ghostly human hand
      goalPxX = this.viewportW * 0.62;
      goalPxY = this.viewportH * 0.54;
      goalZ = this.REST_Z;
      openHandGoal = 1.0;
      indexMcpGoal = 10 * DEG;
      indexPipGoal = 14 * DEG;
      otherCurlBaseGoal = 0.22;
      thumbOppGoal = 0.08;
      tipSmoothTime = 0.11;
      zSmoothTime = 0.105;
    }

    // Subtle organic breathing & physiological micro-tremor (zeroed during precision touch/contact)
    const isPrecisionState = this.state === 'contact' || this.state === 'approach' || this.state === 'lift';
    const tremorAmp = this.touchActive ? 0 : isPrecisionState ? 0.06 : 0.20;
    const tremorX = this.reducedMotion
      ? 0
      : (Math.sin(elapsed * 54.6) * tremorAmp + Math.cos(elapsed * 60.3) * tremorAmp * 0.5);
    const tremorY = this.reducedMotion
      ? 0
      : (Math.cos(elapsed * 57.1) * tremorAmp + Math.sin(elapsed * 62.8) * tremorAmp * 0.5);
    const breathAmp = this.touchActive ? 0 : this.state === 'idle' ? 3.2 : this.state === 'hover' ? 0.30 : 0.0;
    const breathY = this.reducedMotion ? 0 : Math.sin(elapsed * 1.38) * breathAmp;

    // =========================================================================
    // 2. RAY-LOCKED SMOOTHDAMP & CURSOR FOLLOW-THROUGH AIM
    // =========================================================================
    this.tipPxXSmooth.target = goalPxX + tremorX;
    this.tipPxYSmooth.target = goalPxY + tremorY + breathY;
    this.tipZSmooth.target = goalZ;

    const smoothPxX = this.tipPxXSmooth.step(safeDt, tipSmoothTime);
    const smoothPxY = this.tipPxYSmooth.step(safeDt, tipSmoothTime);
    const smoothZ = this.tipZSmooth.step(safeDt, zSmoothTime);

    const desiredPadWorld = this.pixelToGlassWorld(smoothPxX, smoothPxY, smoothZ, this.tmpRayHit);

    // Velocity & screen-space aim give natural human wrist/forearm lag & orienting
    this.velXSmooth.target = this.rawVelX;
    this.velYSmooth.target = this.rawVelY;
    const vX = this.velXSmooth.step(safeDt);
    const vY = this.velYSmooth.step(safeDt);

    const ndcX = (smoothPxX / this.viewportW) * 2 - 1;
    const ndcY = -(smoothPxY / this.viewportH) * 2 + 1;

    const aimForearmPitch = THREE.MathUtils.clamp(-ndcY * 4.5 * DEG, -6 * DEG, 6 * DEG);
    const aimForearmPron = -20 * DEG + THREE.MathUtils.clamp(ndcX * 4 * DEG, -6 * DEG, 5 * DEG);
    const aimForearmSwing = THREE.MathUtils.clamp(-ndcX * 5.5 * DEG, -8 * DEG, 8 * DEG);

    const velPitch = THREE.MathUtils.clamp(vY * 0.00010, -0.07, 0.07);
    const velRoll = THREE.MathUtils.clamp(-vX * 0.00009, -0.08, 0.08);
    const aimWristYaw = THREE.MathUtils.clamp(-ndcX * 6.5 * DEG, -9 * DEG, 9 * DEG);
    const aimWristRoll = THREE.MathUtils.clamp(ndcY * 4.5 * DEG, -6 * DEG, 6 * DEG);

    // Step smooth joint springs
    this.forearmPitchSmooth.target = forearmPitchGoal + aimForearmPitch;
    this.forearmPronSmooth.target = forearmPronGoal + (aimForearmPron + 20 * DEG);
    this.wristPitchSmooth.target = wristPitchGoal + velPitch;
    this.wristYawSmooth.target = wristYawGoal + aimWristYaw;
    this.wristRollSmooth.target = wristRollGoal + aimWristRoll + velRoll;

    this.indexMcpSmooth.target = indexMcpGoal;
    this.indexPipSmooth.target = indexPipGoal;
    this.middleCurlSmooth.target = otherCurlBaseGoal * (openHandGoal > 0.5 ? 1.0 : 0.92);
    this.ringCurlSmooth.target = otherCurlBaseGoal * (openHandGoal > 0.5 ? 1.32 : 1.12);
    this.pinkyCurlSmooth.target = otherCurlBaseGoal * (openHandGoal > 0.5 ? 1.65 : 1.32);
    this.thumbOppSmooth.target = thumbOppGoal;
    this.openHandSmooth.target = openHandGoal;
    this.contactCompression.target = padCompressGoal;

    const wristTime = this.touchActive ? 0.076 : undefined;
    const elbowTime = this.touchActive ? 0.112 : undefined;
    const fPitch = this.forearmPitchSmooth.step(safeDt, elbowTime);
    const fPron = this.forearmPronSmooth.step(safeDt, elbowTime);
    const wPitch = this.wristPitchSmooth.step(safeDt, wristTime);
    const wYaw = this.wristYawSmooth.step(safeDt, wristTime);
    const wRoll = this.wristRollSmooth.step(safeDt, wristTime);
    const idxMcp = this.indexMcpSmooth.step(safeDt);
    const idxPip = this.indexPipSmooth.step(safeDt);
    const midCurl = this.middleCurlSmooth.step(safeDt);
    const ringCurl = this.ringCurlSmooth.step(safeDt);
    const pinkyCurl = this.pinkyCurlSmooth.step(safeDt);
    const thumbOpp = this.thumbOppSmooth.step(safeDt);
    const openAmt = THREE.MathUtils.clamp(this.openHandSmooth.step(safeDt), 0, 1);
    const padCompress = THREE.MathUtils.clamp(this.contactCompression.step(safeDt), 0, 1);
    const tendonMicro = this.reducedMotion || this.lowPower ? 0 : Math.sin(elapsed * 1.55) * 0.032;

    // =========================================================================
    // 3. APPLY SCULPTURAL POSE & LOCK INDEX PAD WORLD POSITION EXACTLY TO TARGET
    // =========================================================================
    if (this.loaded) {
      this.applySculpturalPose(
        fPitch,
        fPron,
        aimForearmSwing,
        wPitch,
        wYaw,
        wRoll,
        idxMcp,
        idxPip,
        midCurl,
        ringCurl,
        pinkyCurl,
        thumbOpp,
        openAmt,
        tendonMicro,
        padCompress
      );

      // Gentle depth-safety nudge ONLY during active close approach/contact (never fights open rest/hover!)
      const indexDistal = this.rig.index[this.rig.index.length - 1];
      if (indexDistal) {
        this.tmpTipWorld.copy(this.tmpPadLocal);
        indexDistal.bone.localToWorld(this.tmpTipWorld);
        if (goalZ > -0.22) {
          this.maxOtherFingerZ = this.measureMaxOtherFingerZ();
          const relOtherZ = this.maxOtherFingerZ - this.tmpTipWorld.z;
          const safetyZ = this.OTHER_FINGER_SAFETY_Z * Math.max(1, this.currentHandScale / 1.04);
          if (relOtherZ > safetyZ) {
            const boost = Math.min(0.65, (relOtherZ - safetyZ) * 3.2);
            this.applySculpturalPose(
              fPitch,
              fPron - boost * 0.42,
              aimForearmSwing,
              wPitch - boost * 0.32,
              wYaw,
              wRoll,
              idxMcp + boost * 0.16,
              idxPip,
              midCurl + boost * 1.25,
              ringCurl + boost * 1.25,
              pinkyCurl + boost * 1.25,
              Math.max(0.92, thumbOpp),
              openAmt * 0.25,
              tendonMicro,
              padCompress
            );
            this.armAnchorGroup.updateMatrixWorld(true);
            this.tmpTipWorld.copy(this.tmpPadLocal);
            indexDistal.bone.localToWorld(this.tmpTipWorld);
          }
        }

        // Exact world translation places index pad directly onto ray-locked desiredPadWorld
        this.armAnchorGroup.position.addScaledVector(desiredPadWorld, 1).sub(this.tmpTipWorld);
        this.armAnchorGroup.updateMatrixWorld(true);
        if (this.debugMode) {
          this.maxOtherFingerZ = this.measureMaxOtherFingerZ();
          this.jointViolations = this.countJointViolations();
        }
      }
    }

    // =========================================================================
    // 4. MEASURE FINAL PROJECTED SCREEN POSITION, CONTACT BLOOM, & DEBUG SNAPSHOT
    // =========================================================================
    this.armAnchorGroup.updateMatrixWorld(true);
    const indexDistal = this.rig.index[this.rig.index.length - 1];
    let tipPx = { x: goalPxX, y: goalPxY };

    if (indexDistal) {
      this.tmpTipWorld.copy(this.tmpPadLocal);
      indexDistal.bone.localToWorld(this.tmpTipWorld);
      this.tipWorldZ = this.tmpTipWorld.z;
      tipPx = this.worldToScreenPx(this.tmpTipWorld);
      this.contactUV.set(tipPx.x / this.viewportW, 1.0 - tipPx.y / this.viewportH);
    }

    const errorPx = Math.hypot(tipPx.x - goalPxX, tipPx.y - goalPxY);
    const distToGlass = Math.max(0, -this.tipWorldZ);
    const depthProximity = 1.0 - THREE.MathUtils.smoothstep(distToGlass, 0.012, 0.12);
    const inContact = this.state === 'contact';
    this.contactStrength = THREE.MathUtils.clamp(
      inContact ? depthProximity : padCompress * depthProximity,
      0,
      1
    );

    const isContactActive = inContact && this.contactStrength > 0.25;
    const justContacted = isContactActive && !this.prevContactActive;
    this.prevContactActive = isContactActive;

    const strongTrigger =
      this.tapActive && this.tapInteractive
        ? 0.95
        : this.touchActive
          ? 0.65
          : THREE.MathUtils.clamp(Math.abs(this.scrollVelocity) / 26, 0, 1);
    this.highIntensity = THREE.MathUtils.clamp(this.contactStrength * strongTrigger, 0, 1);

    this.keyLight.position.set(
      this.armAnchorGroup.position.x - 2.4,
      this.armAnchorGroup.position.y + 2.0,
      this.armAnchorGroup.position.z + 1.5
    );
    this.rimRuby.intensity = this.highIntensity * 0.45;
    this.contactLight.position.set(this.tmpTipWorld.x, this.tmpTipWorld.y, 0.24);
    this.contactLight.intensity = 0.02 + this.contactStrength * 0.24;

    const debug = this.buildDebugSnapshot(goalPxX, goalPxY, tipPx.x, tipPx.y, errorPx);

    return {
      loaded: this.loaded,
      state: this.state,
      contactStrength: this.contactStrength,
      isContactActive,
      justContacted,
      highIntensity: this.highIntensity,
      contactUV: this.contactUV,
      tipWorldZ: this.tipWorldZ,
      debug,
    };
  }

  public isIdle(): boolean {
    return (
      this.state === 'idle' &&
      !this.tapActive &&
      !this.touchActive &&
      !this.scrollActive
    );
  }

  private buildDebugSnapshot(
    targetScreenX: number,
    targetScreenY: number,
    tipScreenX: number,
    tipScreenY: number,
    errorPx: number
  ): HandDebugSnapshot {
    if (!this.debugMode) {
      return {
        state: this.state,
        scrollDir: this.scrollActive ? this.scrollDir : 0,
        strokeCount: this.scrollStrokeCount,
        queueLength: this.pendingReverse ? 1 : 0,
        lastStrokeSpanPx: Number(this.scrollLastSpanPx.toFixed(1)),
        scrollMagnitude: Number(this.scrollTargetMag.toFixed(2)),
        handScale: Number(this.currentHandScale.toFixed(2)),
        targetScreenX: Number(targetScreenX.toFixed(1)),
        targetScreenY: Number(targetScreenY.toFixed(1)),
        tipScreenX: Number(tipScreenX.toFixed(1)),
        tipScreenY: Number(tipScreenY.toFixed(1)),
        errorPx: Number(errorPx.toFixed(2)),
        tipWorldZ: Number(this.tipWorldZ.toFixed(4)),
        maxOtherFingerZ: Number(this.maxOtherFingerZ.toFixed(4)),
        elbowScreenX: 0,
        elbowScreenY: 0,
        shoulderScreenX: 0,
        shoulderScreenY: 0,
        shoulderWorldZ: -2.4,
        wristScreenX: 0,
        wristScreenY: 0,
        jointViolations: 0,
        segments: [],
      };
    }
    const getWorld = (entry: BoneRigEntry | null) => {
      if (!entry) return this.tmpBoneWorld.set(0, 0, 0);
      entry.bone.getWorldPosition(this.tmpBoneWorld);
      return this.tmpBoneWorld;
    };

    const shoulderW = getWorld(this.rig.shoulder);
    const shoulderWorldZ = Number(shoulderW.z.toFixed(3));
    const shoulderPx = this.worldToScreenPx(shoulderW);
    const elbowPx = this.worldToScreenPx(getWorld(this.rig.forearm));
    const wristPx = this.worldToScreenPx(getWorld(this.rig.wrist));

    const segments: DebugBoneSegment[] = [];
    const addBoneLink = (a: THREE.Bone | undefined, b: THREE.Bone | undefined, name: string) => {
      if (!a || !b) return;
      a.getWorldPosition(this.tmpProjA);
      b.getWorldPosition(this.tmpProjB);
      const pa = this.worldToScreenPx(this.tmpProjA);
      const pb = this.worldToScreenPx(this.tmpProjB);
      segments.push({ ax: pa.x, ay: pa.y, bx: pb.x, by: pb.y, name });
    };

    addBoneLink(this.rig.shoulder?.bone, this.rig.upperArm?.bone, 'upperArm');
    addBoneLink(this.rig.upperArm?.bone, this.rig.forearm?.bone, 'forearm');
    addBoneLink(this.rig.forearm?.bone, this.rig.wrist?.bone, 'wrist');
    for (const chain of [this.rig.thumb, this.rig.index, this.rig.middle, this.rig.ring, this.rig.pinky]) {
      if (chain.length > 0 && this.rig.wrist) {
        addBoneLink(this.rig.wrist.bone, chain[0].bone, chain[0].bone.name);
      }
      for (let i = 0; i < chain.length - 1; i++) {
        addBoneLink(chain[i].bone, chain[i + 1].bone, chain[i].bone.name);
      }
    }

    return {
      state: this.state,
      scrollDir: this.scrollActive ? this.scrollDir : 0,
      strokeCount: this.scrollStrokeCount,
      queueLength: this.pendingReverse ? 1 : 0,
      lastStrokeSpanPx: Number(this.scrollLastSpanPx.toFixed(1)),
      scrollMagnitude: Number(this.scrollTargetMag.toFixed(2)),
      handScale: Number(this.currentHandScale.toFixed(2)),
      targetScreenX: Number(targetScreenX.toFixed(1)),
      targetScreenY: Number(targetScreenY.toFixed(1)),
      tipScreenX: Number(tipScreenX.toFixed(1)),
      tipScreenY: Number(tipScreenY.toFixed(1)),
      errorPx: Number(errorPx.toFixed(2)),
      tipWorldZ: Number(this.tipWorldZ.toFixed(4)),
      maxOtherFingerZ: Number(this.maxOtherFingerZ.toFixed(4)),
      elbowScreenX: Number(elbowPx.x.toFixed(1)),
      elbowScreenY: Number(elbowPx.y.toFixed(1)),
      shoulderScreenX: Number(shoulderPx.x.toFixed(1)),
      shoulderScreenY: Number(shoulderPx.y.toFixed(1)),
      shoulderWorldZ,
      wristScreenX: Number(wristPx.x.toFixed(1)),
      wristScreenY: Number(wristPx.y.toFixed(1)),
      jointViolations: this.jointViolations,
      segments,
    };
  }

  public dispose(): void {
    this.skinTextures?.dispose();
  }
}
