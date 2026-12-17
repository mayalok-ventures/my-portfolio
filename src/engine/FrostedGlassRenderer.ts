import * as THREE from 'three';
import {
  HandController,
  type HandDebugSnapshot,
  type HandState,
} from './HandController';
import type { PhaseId } from '../data/portfolioData';

const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const WATER_WAVE_VERT = /* glsl */ `
  attribute vec2 iOffset;
  attribute vec2 iScale;
  attribute float iOpacity;
  varying vec2 vUv;
  varying float vOpacity;
  void main() {
    vUv = uv;
    vOpacity = iOpacity;
    gl_Position = vec4(iOffset + position.xy * iScale, 0.0, 1.0);
  }
`;

const WATER_WAVE_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  varying float vOpacity;
  const float PI = 3.141592653589793;
  const float EDGE = 0.006737947;

  void main() {
    if (vOpacity <= 0.002) discard;
    vec2 p = vUv * 2.0 - 1.0;
    float r = dot(p, p);
    if (r > 1.0) discard;
    float brush = (exp(-r * 5.0) - EDGE) / (1.0 - EDGE);
    brush *= 0.74 + 0.26 * cos(sqrt(r) * PI * 2.0 * 2.2);
    gl_FragColor = vec4(vec3(brush * vOpacity * vOpacity), 1.0);
  }
`;

const BLUR_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D tDiffuse;
  uniform vec2 uTexelSize;
  uniform float uSpread;
  varying vec2 vUv;

  void main() {
    vec2 o = uTexelSize * uSpread;
    vec4 sum = texture2D(tDiffuse, vUv) * 0.20;
    sum += texture2D(tDiffuse, vUv + vec2(-o.x, -o.y)) * 0.20;
    sum += texture2D(tDiffuse, vUv + vec2( o.x, -o.y)) * 0.20;
    sum += texture2D(tDiffuse, vUv + vec2(-o.x,  o.y)) * 0.20;
    sum += texture2D(tDiffuse, vUv + vec2( o.x,  o.y)) * 0.20;
    gl_FragColor = sum;
  }
`;

/**
 * Full-Screen Living Obsidian Water + Depth-Based Frosted Glass Hand Composite Shader:
 * - Full-viewport instanced RippleDistortion displacement field + subtle ambient water swells
 * - Refracts both the deep obsidian water plane AND the open ghostly 3D hand behind the surface
 * - Pad-only clarity sharpens cleanly at true fingertip contact
 */
const COMPOSITE_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D tSharp;
  uniform sampler2D tBlurSoft;
  uniform sampler2D tBlurMed;
  uniform sampler2D tBlurHeavy;
  uniform sampler2D tBlurUltra;
  uniform sampler2D tDepth;
  uniform sampler2D tWaterField;

  uniform vec2 uResolution;
  uniform vec2 uWaterTexel;
  uniform float uCameraNear;
  uniform float uCameraFar;
  uniform float uGlassDistance;
  uniform float uTime;
  uniform float uReducedMotion;
  uniform float uContactStrength;
  uniform float uHighIntensity;
  uniform vec2 uContactUV;
  uniform vec3 uPhaseTint;
  uniform vec4 uContacts[14]; // xy = uv, z = ageNorm (0..1), w = strength

  varying vec2 vUv;

  const float TAU = 6.283185307179586;

  float linearizeDepth(float d) {
    float zNdc = d * 2.0 - 1.0;
    return (2.0 * uCameraNear * uCameraFar) /
           (uCameraFar + uCameraNear - zNdc * (uCameraFar - uCameraNear));
  }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    float aspect = uResolution.x / max(1.0, uResolution.y);
    float animTime = uTime * (1.0 - uReducedMotion);

    // 1. Full-screen GPU Water Displacement Field + Gentle Living Currents
    float waterH = texture2D(tWaterField, vUv).r;
    float ex = texture2D(tWaterField, vUv + vec2(uWaterTexel.x, 0.0)).r
             - texture2D(tWaterField, vUv - vec2(uWaterTexel.x, 0.0)).r;
    float ey = texture2D(tWaterField, vUv + vec2(0.0, uWaterTexel.y)).r
             - texture2D(tWaterField, vUv - vec2(0.0, uWaterTexel.y)).r;

    // Gentle procedural background current across entire obsidian ocean surface
    float ambX = sin(vUv.x * 7.5 + animTime * 0.42) * cos(vUv.y * 5.2 - animTime * 0.34);
    float ambY = cos(vUv.y * 8.4 + animTime * 0.38) * sin(vUv.x * 6.0 + animTime * 0.27);
    vec2 ambientSwell = vec2(ambX, ambY) * 0.0022;

    float waterTheta = waterH * TAU * 0.34;
    vec2 waterDir = vec2(sin(waterTheta), cos(waterTheta));
    vec2 tipDeltaPre = (vUv - uContactUV) * vec2(aspect, 1.0);
    float distPre = length(tipDeltaPre);
    // Keep the pressing finger pad crisp & anatomically undistorted while radiating ripples outward around it
    float tipClearZone = mix(0.20, 1.0, smoothstep(0.016, 0.056, distPre));
    vec2 waterPush = (waterDir * waterH * 0.011 + vec2(-ex, -ey) * 0.010 + ambientSwell) * tipClearZone;

    vec3 waterNormal = normalize(vec3(-ex * 16.0 - ambX * 0.34, -ey * 16.0 - ambY * 0.34, 1.0));
    vec3 waterLight = normalize(vec3(-0.32, 0.54, 1.0));
    float rawSpec = pow(max(dot(waterNormal, waterLight), 0.0), 26.0);
    float flatSpec = pow(max(waterLight.z, 0.0), 26.0);
    float waterGlint = clamp((rawSpec - flatSpec) / max(1.0 - flatSpec, 0.0001), 0.0, 1.0) * tipClearZone;

    // 2. Semi-liquid frost fingertip contact distortion & oval fingerprint smudge
    vec2 liquidWarp = waterPush;
    float smudgeBloom = 0.0;
    float rippleRing = 0.0;

    for (int i = 0; i < 14; i++) {
      vec4 cp = uContacts[i];
      if (cp.w > 0.01 && cp.z < 1.0) {
        vec2 delta = (vUv - cp.xy) * vec2(aspect, 1.0);
        vec2 ovalDelta = vec2(delta.x * 1.18 - delta.y * 0.35, delta.y * 0.85 + delta.x * 0.35);
        float dOval = length(ovalDelta);
        float d = length(delta);

        float life = 1.0 - cp.z;
        float lifeFade = life * life;

        float spreadRadius = mix(0.014, 0.068, smoothstep(0.0, 1.0, cp.z));
        float band = exp(-pow((d - spreadRadius) / 0.016, 2.0));

        vec2 dir = delta / max(d, 0.0005);
        liquidWarp += dir * (band * sin((d - spreadRadius) * 72.0) * 0.0022 * lifeFade * cp.w) * tipClearZone;

        float ridges = 0.86 + 0.14 * sin(dOval * 420.0);
        float ovalMask = smoothstep(0.028, 0.004, dOval);
        smudgeBloom += cp.w * life * (ovalMask * 0.20 * ridges + smoothstep(spreadRadius * 1.1, 0.0, d) * 0.09);
        rippleRing += cp.w * lifeFade * band * 0.10;
      }
    }

    vec2 tipDelta = tipDeltaPre;
    float distToTip = distPre;
    if (uContactStrength > 0.02 && distToTip < 0.056) {
      float indent = (1.0 - smoothstep(0.0, 0.054, distToTip)) * smoothstep(0.0, 0.016, distToTip) * uContactStrength;
      liquidWarp -= tipDelta * (indent * 0.015);
    }

    vec2 refractedUv = clamp(vUv + liquidWarp, 0.001, 0.999);

    // 3. Depth behind glass & smooth distance-proportional satin frost
    float rawDepth = texture2D(tDepth, refractedUv).r;
    float linearZ = linearizeDepth(rawDepth);
    float distBehindGlass = max(0.0, linearZ - uGlassDistance);
    if (rawDepth > 0.999) {
      distBehindGlass = 2.8;
    }

    vec4 sharp = texture2D(tSharp, refractedUv);

    float tipMask = uContactStrength * (1.0 - smoothstep(0.012, 0.056, distToTip));
    float depthClose = 1.0 - smoothstep(0.004, 0.18, distBehindGlass);
    float baseFrost = mix(0.24, 0.88, smoothstep(0.04, 1.05, distBehindGlass));

    float edgeFeather = 1.0 - smoothstep(0.15, 0.85, sharp.a);
    float blurFactor = clamp(
      max(mix(baseFrost, 0.035, tipMask * depthClose), edgeFeather * 0.55),
      0.035,
      1.0
    );

    float n1 = hash12(gl_FragCoord.xy + fract(uTime * 0.01)) - 0.5;
    float n2 = hash12(gl_FragCoord.xy * 1.37 + 19.3) - 0.5;
    vec2 frostJitter = vec2(n1, n2) * (blurFactor * 0.0032);
    vec2 sampleUv = clamp(refractedUv + frostJitter, 0.001, 0.999);

    vec4 soft  = texture2D(tBlurSoft, sampleUv);
    vec4 med   = texture2D(tBlurMed, sampleUv);
    vec4 heavy = texture2D(tBlurHeavy, sampleUv);
    vec4 ultra = texture2D(tBlurUltra, sampleUv);

    vec4 frostedHand;
    if (blurFactor < 0.18) {
      frostedHand = mix(sharp, soft, blurFactor / 0.18);
    } else if (blurFactor < 0.42) {
      frostedHand = mix(soft, med, (blurFactor - 0.18) / 0.24);
    } else if (blurFactor < 0.72) {
      frostedHand = mix(med, heavy, (blurFactor - 0.42) / 0.30);
    } else {
      frostedHand = mix(heavy, ultra, (blurFactor - 0.72) / 0.28);
    }

    float depthShade = mix(1.0, 0.76, smoothstep(0.08, 1.05, distBehindGlass));
    frostedHand.rgb *= depthShade;
    frostedHand.rgb *= mix(1.0, 0.90, smoothstep(0.35, 1.0, blurFactor));
    frostedHand.a *= mix(1.0, 0.95, smoothstep(0.45, 1.0, blurFactor));

    // Spectral frosted visibility extending deeper into obsidian room while fading elbow/shoulder gracefully
    float depthFog = 1.0 - smoothstep(0.75, 2.35, distBehindGlass);
    frostedHand.rgb *= mix(0.14, 1.0, depthFog);
    frostedHand.a *= smoothstep(2.45, 0.55, distBehindGlass);

    float rightVig = 1.0 - smoothstep(0.88, 1.0, vUv.x);
    float bottomVig = 1.0 - smoothstep(0.14, 0.0, vUv.y) * 0.62;
    float armVignette = clamp(rightVig * bottomVig, 0.0, 1.0);
    frostedHand *= armVignette;

    // 4. Full-Viewport Dark Obsidian Water Caustic Pool Backdrop
    vec2 centered = (vUv - 0.5) * vec2(aspect, 1.0);
    float radial = length(centered);
    float causticBand = sin((centered.x * 5.6 + animTime * 0.32) + cos(centered.y * 4.8 - animTime * 0.26));
    float caustic = pow(0.5 + 0.5 * causticBand, 4.0) * 0.016;

    vec3 roomBg = mix(vec3(0.030, 0.033, 0.040), vec3(0.008, 0.009, 0.012), smoothstep(0.0, 1.18, radial));
    roomBg += vec3(0.016, 0.020, 0.026) * caustic;
    roomBg += uPhaseTint * clamp(waterH * 0.14, 0.0, 0.12);

    vec2 glowCenter = (uContactUV - 0.5) * vec2(aspect, 1.0);
    float handGlow = exp(-length(centered - glowCenter) * 2.3) * armVignette;
    roomBg += vec3(0.009, 0.010, 0.013) * handGlow;

    vec3 comp = roomBg * (1.0 - frostedHand.a) + frostedHand.rgb;

    // Restrained water refraction sheen (never washes out sculpted skin)
    comp += mix(vec3(0.82, 0.86, 0.94), uPhaseTint * 1.4, 0.16) * (waterGlint * 0.13);
    comp += vec3(0.03, 0.035, 0.045) * clamp(waterH * 0.16, 0.0, 0.08);

    // Physical glass-pressure shadow around pressing fingertip pad
    float contactShadow = uContactStrength * smoothstep(0.046, 0.012, distToTip) * (1.0 - smoothstep(0.0, 0.018, distToTip));
    comp *= 1.0 - contactShadow * 0.30;

    // 5. Restrained semi-liquid condensation smudge (no white spotlight halo)
    smudgeBloom = clamp(smudgeBloom, 0.0, 0.11);
    rippleRing = clamp(rippleRing, 0.0, 0.08);

    vec3 milkyFrost = vec3(0.88, 0.90, 0.92);
    vec3 rippleTint = mix(milkyFrost, uPhaseTint * 1.15, clamp(uHighIntensity * 0.4, 0.0, 0.4));

    comp += milkyFrost * (smudgeBloom * 0.065);
    comp += rippleTint * (rippleRing * 0.55);

    float activeRing = uContactStrength * smoothstep(0.038, 0.015, distToTip) * smoothstep(0.005, 0.018, distToTip);
    comp += mix(milkyFrost, uPhaseTint * 1.15, uHighIntensity * 0.35) * (activeRing * 0.045);

    float filmGrain = (hash12(gl_FragCoord.xy + fract(uTime * 0.37) * 100.0) - 0.5) * 0.014;
    comp += filmGrain;

    gl_FragColor = vec4(comp, 1.0);
  }
`;

const MAX_WATER_WAVES = 44;
const WATER_LIFE_K = Math.log(500);

interface WaterWave {
  x: number;
  y: number;
  scale: number;
  target: number;
  size: number;
  opacity: number;
}

export interface GlassDiagnosticState {
  loaded: boolean;
  enabled: boolean;
  state: HandState;
  fps: number;
  contactStrength: number;
  tipWorldZ: number;
  phase: PhaseId;
  debug: HandDebugSnapshot;
}

declare global {
  interface Window {
    __GLASS_HAND__?: GlassDiagnosticState;
  }
}

export class FrostedGlassRenderer {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private handController: HandController;

  private sceneRT!: THREE.WebGLRenderTarget;
  private blur1RT!: THREE.WebGLRenderTarget;
  private blur2RT!: THREE.WebGLRenderTarget;
  private blur3RT!: THREE.WebGLRenderTarget;
  private blur4RT: THREE.WebGLRenderTarget | null = null;
  private blurDeepRT: THREE.WebGLRenderTarget | null = null;
  private waterFieldRT!: THREE.WebGLRenderTarget;
  private depthTexture!: THREE.DepthTexture;

  private quadScene = new THREE.Scene();
  private quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quadMesh!: THREE.Mesh;

  // Full-screen GPU Ripple Water Wave field
  private waterScene = new THREE.Scene();
  private waterWaves: WaterWave[] = Array.from({ length: MAX_WATER_WAVES }, () => ({
    x: 0,
    y: 0,
    scale: 1.4,
    target: 5.0,
    size: 140,
    opacity: 0,
  }));
  private waterWaveCursor = 0;
  private waterOffsets = new Float32Array(MAX_WATER_WAVES * 2);
  private waterScales = new Float32Array(MAX_WATER_WAVES * 2);
  private waterOpacities = new Float32Array(MAX_WATER_WAVES);
  private waterOffsetAttr!: THREE.InstancedBufferAttribute;
  private waterScaleAttr!: THREE.InstancedBufferAttribute;
  private waterOpacityAttr!: THREE.InstancedBufferAttribute;
  private waterWaveMesh!: THREE.Mesh;
  private lastWaterMoveX = -999;
  private lastWaterMoveY = -999;
  private viewW = window.innerWidth || 1440;
  private viewH = window.innerHeight || 900;
  private reducedMotion = false;

  private blurMaterial!: THREE.ShaderMaterial;
  private compositeMaterial!: THREE.ShaderMaterial;

  private contacts: { x: number; y: number; age: number; strength: number }[] = [];
  private contactUniformArray: THREE.Vector4[] = Array.from(
    { length: 14 },
    () => new THREE.Vector4(0.5, 0.5, 1, 0)
  );
  private contactSpawnCooldown = 0;

  private debugCanvas: HTMLCanvasElement | null = null;
  private debugCtx: CanvasRenderingContext2D | null = null;
  private debugEnabled = false;

  private phase: PhaseId = 'person';
  private rafId = 0;
  private lastTime = performance.now();
  private lastRenderMs = 0;
  private elapsed = 0;
  private fpsFrames = 0;
  private fpsTimer = 0;
  private currentFps = 60;
  private enabled = true;
  private paused = false;
  private lowPower = false;
  private ultraCompact = false;
  private activeWaterWaveCount = 0;
  private waterFieldDirty = true;

  private detectLowPower(w: number): boolean {
    return (
      w < 768 ||
      window.matchMedia('(pointer: coarse)').matches ||
      (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4)
    );
  }

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;
    this.ultraCompact = w <= 300;
    this.lowPower = this.detectLowPower(w);

    this.debugEnabled = new URLSearchParams(window.location.search).get('debug') === 'hand';
    this.handController = new HandController(aspect, this.debugEnabled);

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: false,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch (e) {
      console.warn('WebGL initialization failed, using static obsidian backdrop:', e);
      this.enabled = false;
      return;
    }

    const dpr = this.ultraCompact || this.lowPower ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.6);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.initTargets();
    this.initWaterSystem();
    this.initPostMaterials();
    if (this.debugEnabled) {
      this.initDebugOverlay();
    }
    this.bindEvents();
    this.startLoop();
  }

  private initWaterSystem(): void {
    const baseGeom = new THREE.PlaneGeometry(2, 2);
    const instGeom = new THREE.InstancedBufferGeometry();
    instGeom.index = baseGeom.index;
    instGeom.attributes.position = baseGeom.attributes.position;
    instGeom.attributes.uv = baseGeom.attributes.uv;

    this.waterOffsetAttr = new THREE.InstancedBufferAttribute(this.waterOffsets, 2);
    this.waterScaleAttr = new THREE.InstancedBufferAttribute(this.waterScales, 2);
    this.waterOpacityAttr = new THREE.InstancedBufferAttribute(this.waterOpacities, 1);
    instGeom.setAttribute('iOffset', this.waterOffsetAttr);
    instGeom.setAttribute('iScale', this.waterScaleAttr);
    instGeom.setAttribute('iOpacity', this.waterOpacityAttr);
    instGeom.instanceCount = MAX_WATER_WAVES;

    const waveMat = new THREE.ShaderMaterial({
      vertexShader: WATER_WAVE_VERT,
      fragmentShader: WATER_WAVE_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.waterWaveMesh = new THREE.Mesh(instGeom, waveMat);
    this.waterWaveMesh.frustumCulled = false;
    this.waterScene.add(this.waterWaveMesh);
  }

  private spawnWaterRipple(clientX: number, clientY: number, power = 1.0): void {
    if (this.reducedMotion || !this.enabled) return;
    const wave = this.waterWaves[this.waterWaveCursor];
    this.waterWaveCursor = (this.waterWaveCursor + 1) % MAX_WATER_WAVES;
    wave.x = clientX;
    wave.y = this.viewH - clientY;
    wave.scale = 1.45 * power;
    wave.target = 5.2 * power;
    wave.size = this.lowPower ? 105 : 145;
    wave.opacity = 1.0;
    this.waterFieldDirty = true;
  }

  private updateWaterWaves(dt: number): void {
    const hadActive = this.activeWaterWaveCount > 0;
    const growth = this.reducedMotion ? 0 : 1 - Math.exp(-dt * 1.15);
    const decay = this.reducedMotion ? 1 : Math.exp((-dt * WATER_LIFE_K) / 2.5);

    let activeCount = 0;
    for (let i = 0; i < MAX_WATER_WAVES; i++) {
      const wave = this.waterWaves[i];
      if (wave.opacity <= 0) {
        this.waterOpacities[i] = 0;
        continue;
      }
      wave.opacity *= decay;
      wave.scale += (wave.target - wave.scale) * growth;
      if (wave.opacity < 0.002) {
        wave.opacity = 0;
        this.waterOpacities[i] = 0;
        continue;
      }
      activeCount++;
      const half = (wave.scale * wave.size) * 0.5;
      this.waterOffsets[i * 2] = (wave.x / Math.max(1, this.viewW)) * 2 - 1;
      this.waterOffsets[i * 2 + 1] = (wave.y / Math.max(1, this.viewH)) * 2 - 1;
      this.waterScales[i * 2] = (half / Math.max(1, this.viewW)) * 2;
      this.waterScales[i * 2 + 1] = (half / Math.max(1, this.viewH)) * 2;
      this.waterOpacities[i] = wave.opacity;
    }

    this.activeWaterWaveCount = activeCount;
    if (activeCount > 0 || hadActive) {
      this.waterOffsetAttr.needsUpdate = true;
      this.waterScaleAttr.needsUpdate = true;
      this.waterOpacityAttr.needsUpdate = true;
      this.waterFieldDirty = true;
    }
  }

  private initDebugOverlay(): void {
    const c = document.createElement('canvas');
    c.id = 'hand-debug-overlay';
    c.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;z-index:9999;pointer-events:none;';
    c.width = window.innerWidth;
    c.height = window.innerHeight;
    document.body.appendChild(c);
    this.debugCanvas = c;
    this.debugCtx = c.getContext('2d');
  }

  private drawDebugOverlay(d: HandDebugSnapshot): void {
    if (!this.debugCanvas || !this.debugCtx) return;
    const ctx = this.debugCtx;
    const w = this.debugCanvas.width;
    const h = this.debugCanvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.lineWidth = 1.5;
    for (const seg of d.segments) {
      ctx.strokeStyle =
        seg.name.startsWith('Bone.015') ||
        seg.name.startsWith('Bone.016') ||
        seg.name.startsWith('Bone.017') ||
        seg.name.startsWith('Bone.018')
          ? 'rgba(110, 231, 183, 0.8)'
          : 'rgba(255, 255, 255, 0.42)';
      ctx.beginPath();
      ctx.moveTo(seg.ax, seg.ay);
      ctx.lineTo(seg.bx, seg.by);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.arc(seg.bx, seg.by, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(d.targetScreenX - 10, d.targetScreenY);
    ctx.lineTo(d.targetScreenX + 10, d.targetScreenY);
    ctx.moveTo(d.targetScreenX, d.targetScreenY - 10);
    ctx.lineTo(d.targetScreenX, d.targetScreenY + 10);
    ctx.stroke();

    const errColor = d.errorPx <= 3 ? '#22c55e' : d.errorPx <= 8 ? '#f59e0b' : '#ef4444';
    ctx.strokeStyle = errColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(d.tipScreenX, d.tipScreenY, 6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(8, 10, 14, 0.82)';
    ctx.fillRect(14, h - 106, 420, 92);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.strokeRect(14, h - 106, 420, 92);

    ctx.fillStyle = '#f5f3ee';
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `STATE: ${d.state.toUpperCase()}  |  DIR: ${d.scrollDir}  |  STROKES: ${d.strokeCount}  |  SPAN: ${d.lastStrokeSpanPx}px (MAG:${d.scrollMagnitude})  |  FPS: ${this.currentFps}`,
      24,
      h - 84
    );
    ctx.fillStyle = errColor;
    ctx.fillText(
      `TIP ERROR: ${d.errorPx.toFixed(2)} px  (target: ${d.targetScreenX}, ${d.targetScreenY} -> tip: ${d.tipScreenX}, ${d.tipScreenY})`,
      24,
      h - 65
    );
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(
      `TIP Z: ${d.tipWorldZ.toFixed(4)}  |  OTHER MAX Z: ${d.maxOtherFingerZ.toFixed(4)}  |  VIOLATIONS: ${d.jointViolations}`,
      24,
      h - 46
    );
    ctx.fillText(
      `ELBOW PX: (${d.elbowScreenX}, ${d.elbowScreenY})  |  SH Z: ${d.shoulderWorldZ.toFixed(2)}`,
      24,
      h - 27
    );
  }

  private initTargets(): void {
    if (!this.renderer) return;
    const size = new THREE.Vector2();
    this.renderer.getDrawingBufferSize(size);
    const scale = this.ultraCompact ? 0.55 : this.lowPower ? 0.8 : 1.0;
    const w = Math.max(64, Math.floor(size.x * scale));
    const h = Math.max(64, Math.floor(size.y * scale));

    this.depthTexture = new THREE.DepthTexture(w, h);
    this.depthTexture.type = THREE.UnsignedIntType;
    this.depthTexture.format = THREE.DepthFormat;

    const rtOpts: THREE.RenderTargetOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      samples: 0,
    };

    this.sceneRT = new THREE.WebGLRenderTarget(w, h, {
      ...rtOpts,
      depthBuffer: true,
      depthTexture: this.depthTexture,
    });
    this.blur1RT = new THREE.WebGLRenderTarget(Math.max(32, w >> 1), Math.max(32, h >> 1), {
      ...rtOpts,
      depthBuffer: false,
    });
    this.blur2RT = new THREE.WebGLRenderTarget(Math.max(16, w >> 2), Math.max(16, h >> 2), {
      ...rtOpts,
      depthBuffer: false,
    });
    this.blur3RT = new THREE.WebGLRenderTarget(
      this.lowPower ? Math.max(48, Math.round(w / 6)) : Math.max(8, w >> 3),
      this.lowPower ? Math.max(48, Math.round(h / 6)) : Math.max(8, h >> 3),
      {
        ...rtOpts,
        depthBuffer: false,
      }
    );

    if (!this.lowPower) {
      this.blur4RT = new THREE.WebGLRenderTarget(Math.max(8, w >> 4), Math.max(8, h >> 4), {
        ...rtOpts,
        depthBuffer: false,
      });
      this.blurDeepRT = new THREE.WebGLRenderTarget(Math.max(8, w >> 4), Math.max(8, h >> 4), {
        ...rtOpts,
        depthBuffer: false,
      });
    } else {
      this.blur4RT = null;
      this.blurDeepRT = null;
    }

    const wfScale = this.lowPower ? 0.18 : 0.30;
    const wfW = Math.max(64, Math.round(this.viewW * wfScale));
    const wfH = Math.max(48, Math.round(this.viewH * wfScale));
    this.waterFieldRT = new THREE.WebGLRenderTarget(wfW, wfH, {
      ...rtOpts,
      depthBuffer: false,
    });
    this.waterFieldDirty = true;
  }

  private disposeTargets(): void {
    this.sceneRT?.dispose();
    this.blur1RT?.dispose();
    this.blur2RT?.dispose();
    this.blur3RT?.dispose();
    this.blur4RT?.dispose();
    this.blurDeepRT?.dispose();
    this.blur4RT = null;
    this.blurDeepRT = null;
    this.waterFieldRT?.dispose();
  }

  private initPostMaterials(): void {
    this.blurMaterial = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: BLUR_FRAG,
      uniforms: {
        tDiffuse: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / 512, 1 / 512) },
        uSpread: { value: 1.5 },
      },
      depthTest: false,
      depthWrite: false,
    });

    this.compositeMaterial = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: COMPOSITE_FRAG,
      uniforms: {
        tSharp: { value: this.sceneRT.texture },
        tBlurSoft: { value: this.blur1RT.texture },
        tBlurMed: { value: this.blur2RT.texture },
        tBlurHeavy: { value: this.blur3RT.texture },
        tBlurUltra: { value: (this.blurDeepRT ?? this.blur3RT).texture },
        tDepth: { value: this.depthTexture },
        tWaterField: { value: this.waterFieldRT.texture },
        uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
        uWaterTexel: {
          value: new THREE.Vector2(1 / this.waterFieldRT.width, 1 / this.waterFieldRT.height),
        },
        uCameraNear: { value: this.handController.camera.near },
        uCameraFar: { value: this.handController.camera.far },
        uGlassDistance: { value: this.handController.camera.position.z },
        uTime: { value: 0 },
        uReducedMotion: { value: this.reducedMotion ? 1.0 : 0.0 },
        uContactStrength: { value: 0 },
        uHighIntensity: { value: 0 },
        uContactUV: { value: new THREE.Vector2(0.62, 0.5) },
        uPhaseTint: { value: new THREE.Color('#6b1820') },
        uContacts: { value: this.contactUniformArray },
      },
      depthTest: false,
      depthWrite: false,
    });

    this.quadMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.compositeMaterial);
    this.quadScene.add(this.quadMesh);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize, { passive: true });
    document.addEventListener('visibilitychange', this.handleVisibility);
  }

  private handleVisibility = (): void => {
    this.paused = document.hidden;
    if (!this.paused) {
      this.lastTime = performance.now();
    }
  };

  private handleResize = (): void => {
    if (!this.renderer) return;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.viewW = w;
    this.viewH = h;
    this.ultraCompact = w <= 300;
    this.lowPower = this.detectLowPower(w);
    const dpr = this.ultraCompact || this.lowPower ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.6);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.handController.updateViewport(w, h);

    if (this.debugCanvas) {
      this.debugCanvas.width = w;
      this.debugCanvas.height = h;
    }

    this.disposeTargets();
    this.initTargets();

    const size = new THREE.Vector2();
    this.renderer.getDrawingBufferSize(size);
    this.compositeMaterial.uniforms.tSharp.value = this.sceneRT.texture;
    this.compositeMaterial.uniforms.tBlurSoft.value = this.blur1RT.texture;
    this.compositeMaterial.uniforms.tBlurMed.value = this.blur2RT.texture;
    this.compositeMaterial.uniforms.tBlurHeavy.value = this.blur3RT.texture;
    this.compositeMaterial.uniforms.tBlurUltra.value = (this.blurDeepRT ?? this.blur3RT).texture;
    this.compositeMaterial.uniforms.tDepth.value = this.depthTexture;
    this.compositeMaterial.uniforms.tWaterField.value = this.waterFieldRT.texture;
    this.compositeMaterial.uniforms.uWaterTexel.value.set(
      1 / this.waterFieldRT.width,
      1 / this.waterFieldRT.height
    );
    this.compositeMaterial.uniforms.uResolution.value.set(size.x, size.y);
  };

  public setPhase(phase: PhaseId, _accentHex?: string): void {
    this.phase = phase;
    if (this.compositeMaterial?.uniforms?.uPhaseTint) {
      const tint =
        phase === 'architect'
          ? new THREE.Color('#134e2a')
          : new THREE.Color('#6b1820');
      this.compositeMaterial.uniforms.uPhaseTint.value.copy(tint);
    }
  }

  public setPointerClient(clientX: number, clientY: number): void {
    this.handController.onPointerMove(clientX, clientY, this.elapsed);
    if (Math.hypot(clientX - this.lastWaterMoveX, clientY - this.lastWaterMoveY) >= 22) {
      this.lastWaterMoveX = clientX;
      this.lastWaterMoveY = clientY;
      this.spawnWaterRipple(clientX, clientY, 0.85);
    }
  }

  public setTouchStart(clientX: number, clientY: number): void {
    this.handController.onTouchStart(clientX, clientY);
    this.spawnWaterRipple(clientX, clientY, 1.45);
    this.lastWaterMoveX = clientX;
    this.lastWaterMoveY = clientY;
  }

  public setTouchMove(clientX: number, clientY: number): void {
    this.handController.onTouchMove(clientX, clientY);
    if (Math.hypot(clientX - this.lastWaterMoveX, clientY - this.lastWaterMoveY) >= 18) {
      this.lastWaterMoveX = clientX;
      this.lastWaterMoveY = clientY;
      this.spawnWaterRipple(clientX, clientY, 0.95);
    }
  }

  public setTouchEnd(): void {
    this.handController.onTouchEnd();
  }

  public beginScrollGesture(dir: 1 | -1, initialDeltaPx: number): void {
    this.handController.beginScrollGesture(dir, initialDeltaPx);
    const snap = this.handController.update(0.0001, this.elapsed);
    const power = THREE.MathUtils.clamp(0.65 + Math.abs(initialDeltaPx) / 450, 0.7, 1.45);
    this.spawnWaterRipple(
      snap.contactUV.x * this.viewW,
      (1 - snap.contactUV.y) * this.viewH,
      power
    );
  }

  public extendScrollGesture(dir: 1 | -1, totalAccumPx: number): void {
    this.handController.extendScrollGesture(dir, totalAccumPx);
  }

  public triggerTap(clientX: number, clientY: number, isInteractive = false): void {
    this.handController.onTap(clientX, clientY, isInteractive);
    this.spawnWaterRipple(clientX, clientY, isInteractive ? 1.85 : 1.35);
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.canvas.style.opacity = enabled ? '1' : '0.25';
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private spawnContactRipple(uvX: number, uvY: number, strength: number): void {
    this.contacts.unshift({ x: uvX, y: uvY, age: 0, strength });
    if (this.contacts.length > 14) this.contacts.pop();
  }

  private runBlurPass(
    source: THREE.Texture,
    target: THREE.WebGLRenderTarget,
    spread: number
  ): void {
    if (!this.renderer) return;
    this.quadMesh.material = this.blurMaterial;
    this.blurMaterial.uniforms.tDiffuse.value = source;
    this.blurMaterial.uniforms.uTexelSize.value.set(1 / target.width, 1 / target.height);
    this.blurMaterial.uniforms.uSpread.value = spread;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.quadCamera);
  }

  private updateContacts(
    dt: number,
    isContactActive: boolean,
    justContacted: boolean,
    contactStrength: number,
    contactUV: THREE.Vector2
  ): void {
    const maxAge = 0.95;
    for (let i = this.contacts.length - 1; i >= 0; i--) {
      this.contacts[i].age += dt;
      if (this.contacts[i].age >= maxAge) {
        this.contacts.splice(i, 1);
      }
    }

    this.contactSpawnCooldown -= dt;
    if (justContacted || (isContactActive && this.contactSpawnCooldown <= 0)) {
      this.spawnContactRipple(contactUV.x, contactUV.y, contactStrength);
      if (isContactActive) {
        this.spawnWaterRipple(
          contactUV.x * this.viewW,
          (1 - contactUV.y) * this.viewH,
          0.75 * contactStrength
        );
      }
      this.contactSpawnCooldown = 0.065;
    }

    for (let i = 0; i < 14; i++) {
      const p = this.contacts[i];
      if (p) {
        this.contactUniformArray[i].set(p.x, p.y, p.age / maxAge, p.strength);
      } else {
        this.contactUniformArray[i].set(0.5, 0.5, 1, 0);
      }
    }
  }

  private startLoop(): void {
    const tick = (now: number) => {
      this.rafId = requestAnimationFrame(tick);
      if (this.paused || !this.renderer) return;

      const dt = Math.min((now - this.lastTime) * 0.001, 0.05);
      this.lastTime = now;

      const idleUltraCompact =
        this.ultraCompact &&
        this.handController.isIdle() &&
        this.activeWaterWaveCount === 0 &&
        this.contacts.length === 0;
      if (idleUltraCompact && now - this.lastRenderMs < 34) {
        return;
      }
      this.lastRenderMs = now;
      if (dt <= 0) return;

      this.elapsed += dt;
      this.fpsFrames++;
      this.fpsTimer += dt;
      if (this.fpsTimer >= 0.5) {
        this.currentFps = Math.round(this.fpsFrames / this.fpsTimer);
        this.fpsFrames = 0;
        this.fpsTimer = 0;
      }

      const handState = this.handController.update(this.enabled ? dt : 0.0001, this.elapsed);
      this.updateContacts(
        dt,
        handState.isContactActive,
        handState.justContacted,
        handState.contactStrength,
        handState.contactUV
      );
      this.updateWaterWaves(dt);

      // 1. Render full-screen water ripple heightfield only when ripples exist or clearing
      if (this.activeWaterWaveCount > 0 || this.waterFieldDirty) {
        this.renderer.setRenderTarget(this.waterFieldRT);
        this.renderer.setClearColor(0x000000, 1.0);
        this.renderer.clear(true, false, false);
        if (this.enabled && this.activeWaterWaveCount > 0) {
          this.renderer.render(this.waterScene, this.quadCamera);
        }
        this.waterFieldDirty = this.activeWaterWaveCount > 0;
      }

      // 2. Render 3D spectral hand + depth buffer
      this.renderer.setRenderTarget(this.sceneRT);
      this.renderer.setClearColor(0x000000, 0.0);
      this.renderer.clear(true, true, false);
      if (this.enabled) {
        this.renderer.render(this.handController.scene, this.handController.camera);
      }

      this.runBlurPass(this.sceneRT.texture, this.blur1RT, 1.5);
      this.runBlurPass(this.blur1RT.texture, this.blur2RT, 2.2);
      this.runBlurPass(this.blur2RT.texture, this.blur3RT, this.lowPower ? 3.4 : 2.8);
      if (!this.lowPower && this.blur4RT && this.blurDeepRT) {
        this.runBlurPass(this.blur3RT.texture, this.blur4RT, 2.6);
        this.runBlurPass(this.blur4RT.texture, this.blurDeepRT, 2.2);
      }

      // 3. Final water-refracted frosted glass composite
      this.quadMesh.material = this.compositeMaterial;
      this.compositeMaterial.uniforms.uTime.value = this.elapsed;
      this.compositeMaterial.uniforms.uContactStrength.value = handState.contactStrength;
      this.compositeMaterial.uniforms.uHighIntensity.value = handState.highIntensity;
      this.compositeMaterial.uniforms.uContactUV.value.copy(handState.contactUV);

      this.renderer.setRenderTarget(null);
      this.renderer.render(this.quadScene, this.quadCamera);

      if (this.debugEnabled) {
        this.drawDebugOverlay(handState.debug);
      }

      window.__GLASS_HAND__ = {
        loaded: handState.loaded,
        enabled: this.enabled,
        state: handState.state,
        fps: this.currentFps,
        contactStrength: Number(handState.contactStrength.toFixed(3)),
        tipWorldZ: Number(handState.tipWorldZ.toFixed(4)),
        phase: this.phase,
        debug: handState.debug,
      };
    };

    this.rafId = requestAnimationFrame(tick);
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.debugCanvas?.remove();
    this.handController.dispose();
    this.disposeTargets();
    this.renderer?.dispose();
  }
}
