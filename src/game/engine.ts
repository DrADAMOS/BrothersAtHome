import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { LEVELS, type Brother, type LevelConfig, type RectCollider, type SpillDef } from './levels';
import {
  useGameStore,
  type BanterBubble,
  type FloatingPopup,
  type ItemPrompt,
  type LightingMode,
} from './store';
import { t, trItem, trSpill, trZone, type Lang } from './i18n';
import { sound } from './audio';
import {
  createContactShadowTexture,
  createOwnerHaloTexture,
  createSpillTexture,
} from './textures';
import { applyBrotherWardrobe, createBrotherRig, type BrotherRig } from './models/brothers';
import {
  createDropOffZoneRig,
  createItemRig,
  createSpillRig,
  type DropOffZoneRig,
  type ItemRig,
  type SpillRig,
} from './models/items';
import {
  createAtmosphereMotes,
  createCatRig,
  createChoreStationRig,
  createMomRig,
  createPowerStarRig,
  type CatRig,
  type ChoreStationRig,
  type MomRig,
  type PowerStarRig,
} from './models/family';
import { buildRoom, type RoomBuildResult } from './models/rooms';
import { findPath, type Point } from './pathfinding';

const _projVec = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _colorTmp = new THREE.Color();

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  rotSpeed: number;
  active: boolean;
}

interface WorldPopup {
  id: number;
  wx: number;
  wy: number;
  wz: number;
  text: string;
  color: FloatingPopup['color'];
  life: number;
  maxLife: number;
}

interface RushItemRig extends ItemRig {
  respawnTimer: number;
}

interface ActorState {
  x: number;
  z: number;
  rot: number;
  walkPhase: number;
  blinkTimer: number;
  blinkPhase: number;
  squash: number;
  waveTimer: number;
  sweepTimer: number;
  moving: boolean;
  carriedItemId: string | null;
  aiCooldown: number;
  banterText: string;
  banterTimer: number;
  banterId: number;
  dashTimer: number;
  dashCooldown: number;
}

const PLAYER_RADIUS = 0.48;
const BASE_SPEED = 5.4;
const BASE_REACH = 2.05;
const DROP_REACH = 2.05;
const AUTO_DROP_DIST = 1.55;
const SPILL_REACH = 1.9;
const CHORE_REACH = 2.15;
const CAT_REACH = 1.9;
const HIGHFIVE_REACH = 1.85;
const CHALLENGE_MESS_INTERVAL = 12.5;
const DASH_DURATION = 0.85;
const DASH_COOLDOWN = 3.0;
const DASH_SPEED_MULT = 1.65;
const RAINBOW_COLORS = ['#ef4444', '#f59e0b', '#facc15', '#22c55e', '#3b82f6', '#a855f7'];
const POWERUP_DURATION = 6.0;
const POWERUP_SPAWN_INTERVAL = 20.0;
const SURPRISE_EVENT_INTERVAL = 28.0;
const TEAM_COMBO_WINDOW = 12.0;

const BANTER_AR = {
  zainStart: ['هيا يا ياسر!', 'لنرتّب بسرعة!'],
  yasserStart: ['أنا جاهز يا زين!', 'بروح الفريق!'],
  pickup: ['أخذتها!', 'إلى الصندوق!', 'خفيفة وسهلة!'],
  drop: ['ممتاز!', 'في مكانها!', 'يا سلام!'],
  sweep: ['نظيفة تمامًا!', 'لمعان رهيب!', 'بسرعة!'],
  wrong: ['هذا ليس لي!', 'هذا خاص بأخي!'],
  bump: ['آسف يا بطل!', 'انتبه!'],
  aiHelp: ['سأساعدك الآن!', 'اترك هذه لي!'],
  mess: ['بقعة جديدة!', 'سأنظفها!'],
  highfive: ['كفّك يا بطل!', 'أحلى تعاون!'],
  pass: ['إلى منطقتك يا بطل!', 'هيا معًا!'],
  pet: ['مشمش لطيف!', 'مياو جميل!'],
  chore: ['أنهيت المهمة!', 'ماما ستفرح!'],
};

const BANTER_EN = {
  zainStart: ["Let's go, Yasser!", 'Speed tidy time!'],
  yasserStart: ["I'm ready, Zain!", 'Teamwork power!'],
  pickup: ['Got it!', 'To the bin!', 'Easy peasy!'],
  drop: ['Awesome!', 'Right in place!', 'Nice!'],
  sweep: ['Spotless!', 'So shiny!', 'Zip zip!'],
  wrong: ['Not mine!', "That's my brother's!"],
  bump: ['Oops, sorry!', 'Watch out!'],
  aiHelp: ["I'll grab this!", 'Got it covered!'],
  mess: ['New spill!', 'On it!'],
  highfive: ['High-five!', 'Best team!'],
  pass: ['Take it home!', 'Go team!'],
  pet: ['Good kitty!', 'Sweet Mishmish!'],
  chore: ['Chore done!', 'Mom will love it!'],
};

function getBanter(lang: Lang) {
  return lang === 'en' ? BANTER_EN : BANTER_AR;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function resolveCircleAABB(
  x: number,
  z: number,
  radius: number,
  box: RectCollider,
): [number, number] {
  const closestX = Math.max(box.minX, Math.min(x, box.maxX));
  const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
  const dx = x - closestX;
  const dz = z - closestZ;
  const distSq = dx * dx + dz * dz;
  if (distSq >= radius * radius) return [x, z];

  if (distSq > 0.00001) {
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    return [x + (dx / dist) * push, z + (dz / dist) * push];
  }
  const left = Math.abs(x - box.minX);
  const right = Math.abs(box.maxX - x);
  const top = Math.abs(z - box.minZ);
  const bottom = Math.abs(box.maxZ - z);
  const minPen = Math.min(left, right, top, bottom);
  if (minPen === left) return [box.minX - radius, z];
  if (minPen === right) return [box.maxX + radius, z];
  if (minPen === top) return [x, box.minZ - radius];
  return [x, box.maxZ + radius];
}

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh || (child as THREE.Points).isPoints) {
      const m = child as THREE.Mesh;
      m.geometry?.dispose();
      if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
      else m.material?.dispose();
    }
  });
}

export class BrothersGameEngine {
  private container: HTMLElement;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private bounceLight: THREE.PointLight;
  private contactShadowTex: THREE.CanvasTexture;
  private haloZainTex: THREE.CanvasTexture;
  private haloYasserTex: THREE.CanvasTexture;
  private haloGoldTex: THREE.CanvasTexture;
  private spillTexCache = new Map<string, THREE.CanvasTexture>();
  private maxAniso: number;

  private roomBuild: RoomBuildResult | null = null;
  private roomLevelId: string | null = null;
  private prevCustomSig = '';
  private itemRigs: RushItemRig[] = [];
  private dropZones: Record<Brother, DropOffZoneRig> | null = null;
  private spillRigs: SpillRig[] = [];
  private brothers: Record<Brother, BrotherRig>;
  private actorState: Record<Brother, ActorState>;
  private aiNav: Partial<Record<Brother, { path: Point[]; goal: Point; level: string; age: number; stuck: number; last: Point }>> = {};

  private catRig: CatRig;
  private momRig: MomRig;
  private choreRig: ChoreStationRig | null = null;
  private powerStar: PowerStarRig;
  private motes: { points: THREE.Points; speeds: Float32Array } | null = null;

  private particles: Particle[] = [];
  private particleGroup = new THREE.Group();
  private worldPopups: WorldPopup[] = [];
  private popupSeq = 1;

  private heldKeys = new Set<string>();
  private virtualMove = { x: 0, z: 0 };
  private actionQueue: Record<Brother, boolean> = { zain: false, yasser: false };
  private dashQueue: Record<Brother, boolean> = { zain: false, yasser: false };
  private wrongCooldown: Record<Brother, number> = { zain: 0, yasser: 0 };

  private frameId = 0;
  private disposed = false;
  private lastFrameTime = performance.now();
  private totalTime = 0;
  private hitstopTimer = 0;
  private shakeStrength = 0;
  private currentLook = new THREE.Vector3(0, 1.0, 0);
  private currentCamPos = new THREE.Vector3(0, 9.5, 13.5);
  private lastPromptsKey = '';
  private lastBanterKey = '';
  private lastMomKey = '';
  private lastPopupsKey = '';
  private lastDashKey = '';
  private lastElapsedPush = 0;
  private lastRushTickPush = 0;
  private unsubStore: () => void;
  private resizeObserver: ResizeObserver | null = null;

  private dustTimer: Record<Brother, number> = { zain: 0, yasser: 0 };
  private prevActiveBrother: Brother = 'zain';
  private prevLevelIndex = -1;
  private prevRunNonce = 0;
  private prevPhase = 'menu';
  private prevLightingMode: LightingMode = 'day';
  private lastNearKey: Record<Brother, string> = { zain: '', yasser: '' };
  private banterSeq = 1;
  private challengeMessTimer = CHALLENGE_MESS_INTERVAL;
  private challengeMessCount = 0;
  private catPetCooldown = 0;
  private highFiveCooldown = 0;
  private highFiveBoost = 0;
  private momTipText = '';
  private momTipTimer = 0;
  private momTipSeq = 1;
  private choreTickTimer = 0;
  private powerUpTimer = 0;
  private powerUpSpawnTimer = 11.0;
  private surpriseEventTimer = 18.0;
  private lastDepositor: Brother | null = null;
  private teamComboTimer = 0;
  private rainbowIdx = 0;
  private camOrbitAngle = 0;
  private camZoom = 1.0;
  private lastPowerUpHudPush = -1;
  private lastTeamComboPush = 1;

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.86;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const initW = container.clientWidth || window.innerWidth;
    const initH = Math.max(1, container.clientHeight || window.innerHeight);
    this.renderer.setSize(initW, initH);
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);

    this.maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    this.scene.environmentIntensity = 0.34;
    envScene.dispose();
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(45, initW / initH, 0.5, 140);
    this.camera.position.copy(this.currentCamPos);

    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.setSize(initW, initH);
      this.composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(initW / 2)), Math.max(1, Math.floor(initH / 2))),
        0.045, // keep highlights crisp; avoid milky bloom on pale walls
        0.22,
        1.18,
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    this.hemiLight = new THREE.HemisphereLight('#c7dff7', '#75604b', 0.76);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#ffe5c5', 2.05);
    this.keyLight.position.set(11, 18, 12);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.radius = 3.2;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 48;
    this.keyLight.shadow.camera.left = -14;
    this.keyLight.shadow.camera.right = 14;
    this.keyLight.shadow.camera.top = 14;
    this.keyLight.shadow.camera.bottom = -14;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.022;
    this.scene.add(this.keyLight);

    // Subtle cool sky fill/rim light for silhouette separation
    this.rimLight = new THREE.DirectionalLight('#a9c8e8', 0.38);
    this.rimLight.position.set(-14, 10, -14);
    this.scene.add(this.rimLight);

    // Warm indoor ceiling bounce light for cozy volumetric depth
    this.bounceLight = new THREE.PointLight('#fff0d4', 11, 26, 1.85);
    this.bounceLight.position.set(0, 5.8, -1.2);
    this.scene.add(this.bounceLight);

    this.contactShadowTex = createContactShadowTexture();
    this.haloZainTex = createOwnerHaloTexture('rgba(59,130,246,0.92)');
    this.haloYasserTex = createOwnerHaloTexture('rgba(239,68,68,0.92)');
    this.haloGoldTex = createOwnerHaloTexture('rgba(245,158,11,0.94)');

    this.brothers = {
      zain: createBrotherRig('zain', this.contactShadowTex, this.haloZainTex),
      yasser: createBrotherRig('yasser', this.contactShadowTex, this.haloYasserTex),
    };
    this.scene.add(this.brothers.zain.root, this.brothers.yasser.root);

    this.catRig = createCatRig(this.contactShadowTex);
    this.scene.add(this.catRig.root);

    this.momRig = createMomRig(this.contactShadowTex);
    this.momRig.root.position.set(this.momRig.x, 0, this.momRig.z);
    this.momRig.root.rotation.y = Math.PI;
    this.scene.add(this.momRig.root);

    this.powerStar = createPowerStarRig(this.contactShadowTex);
    this.scene.add(this.powerStar.root);

    this.actorState = {
      zain: this.makeActorState(-1.6, 1.4, 0.25),
      yasser: this.makeActorState(1.6, 2.0, -0.35),
    };

    // Pooled 3D particle system
    this.scene.add(this.particleGroup);
    const pGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    for (let i = 0; i < 72; i++) {
      const pMat = new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(pGeo, pMat);
      mesh.visible = false;
      this.particleGroup.add(mesh);
      this.particles.push({
        mesh,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        rotSpeed: 6,
        active: false,
      });
    }

    const init = useGameStore.getState();
    this.prevLightingMode = init.lightingMode;
    this.prevCustomSig = JSON.stringify(init.upgrades.roomCustom);
    sound.setConfig(init.muted, init.volume, init.ambienceEnabled, init.musicEnabled);
    this.loadLevel(init.levelIndex, true);
    this.syncUpgrades();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.unsubStore = useGameStore.subscribe((state) => {
      sound.setConfig(state.muted, state.volume, state.ambienceEnabled, state.musicEnabled);
      this.syncUpgrades();

      const level = LEVELS[state.levelIndex] ?? LEVELS[0];
      const modalOpen =
        state.shopOpen ||
        state.questsOpen ||
        state.recordsOpen ||
        state.houseMapOpen ||
        state.achievementsOpen ||
        state.storyOpen ||
        state.neighborhoodOpen ||
        state.supermarketOpen ||
        state.customizerOpen;
      sound.setRoom(level.id, state.phase === 'playing' && !modalOpen);

      if (state.lightingMode !== this.prevLightingMode) {
        this.prevLightingMode = state.lightingMode;
        this.applyLighting(level, state.lightingMode);
      }

      const customSig = JSON.stringify(state.upgrades.roomCustom);
      if (customSig !== this.prevCustomSig) {
        this.prevCustomSig = customSig;
        if (this.roomLevelId === 'bedroom' || this.roomLevelId === 'playroom') {
          if (this.roomBuild) {
            this.scene.remove(this.roomBuild.group);
            this.roomBuild.dispose();
          }
          this.roomBuild = buildRoom(level, this.maxAniso, state.upgrades.roomCustom);
          this.scene.add(this.roomBuild.group);
          this.syncUpgrades();
        }
      }

      if (state.levelIndex !== this.prevLevelIndex || state.runNonce !== this.prevRunNonce) {
        this.prevRunNonce = state.runNonce;
        this.loadLevel(state.levelIndex, true);
        if (state.phase === 'playing') {
          if (this.prevPhase === 'menu') {
            sound.unlock();
            sound.playStartGame();
          }
          const b = getBanter(state.lang);
          this.say('zain', pick(b.zainStart), 2.3);
          this.say('yasser', pick(b.yasserStart), 2.6);
          this.showMomBubble(state.lang === 'en' ? level.momTipEn : level.momTipAr, 5.2);
        }
      } else if (state.phase === 'menu' && this.prevPhase !== 'menu') {
        this.loadLevel(state.levelIndex, true);
      }

      if (state.phase === 'paused' && this.prevPhase === 'playing') {
        sound.playPauseToggle(true);
      } else if (state.phase === 'playing' && this.prevPhase === 'paused') {
        sound.playPauseToggle(false);
      }

      if (state.activeBrother !== this.prevActiveBrother) {
        this.prevActiveBrother = state.activeBrother;
        this.actorState[state.activeBrother].squash = 0.28;
        if (state.phase === 'playing') {
          sound.playSwitchBrother(state.activeBrother === 'zain');
          this.shakeStrength = Math.max(this.shakeStrength, 0.08);
        }
      }
      this.prevPhase = state.phase;
    });

    this.bindEvents();
    this.lastFrameTime = performance.now();
    this.scheduleNextFrame();
  }

  private makeActorState(x: number, z: number, rot: number): ActorState {
    return {
      x,
      z,
      rot,
      walkPhase: 0,
      blinkTimer: 2.4 + Math.random() * 2.2,
      blinkPhase: 0,
      squash: 0,
      waveTimer: 0,
      sweepTimer: 0,
      moving: false,
      carriedItemId: null,
      aiCooldown: 0.4,
      banterText: '',
      banterTimer: 0,
      banterId: 0,
      dashTimer: 0,
      dashCooldown: 0,
    };
  }

  private applyLighting(level: LevelConfig, mode: LightingMode) {
    if (mode === 'sunset') {
      const bg = level.isOutdoor ? '#f4a261' : '#e0b89c';
      this.scene.background = new THREE.Color(bg);
      this.scene.fog = new THREE.Fog(bg, level.fogNear - 3, level.fogFar);
      this.renderer.toneMappingExposure = 0.89;
      this.scene.environmentIntensity = 0.48;
      this.keyLight.color.set(level.id === 'bedroom' ? '#f6b879' : '#ff9649');
      this.keyLight.position.set(15, 11.5, 11);
      this.keyLight.intensity = level.isOutdoor ? 2.02 : level.id === 'bedroom' ? 1.72 : 2.05;
      this.hemiLight.color.set(level.id === 'bedroom' ? '#e6b99b' : '#fda4af');
      this.hemiLight.groundColor.set('#4c2e19');
      this.hemiLight.intensity = level.id === 'bedroom' ? 0.56 : 0.64;
      this.rimLight.color.set('#fdba74');
      this.rimLight.intensity = level.id === 'bedroom' ? 0.3 : 0.42;
      this.bounceLight.color.set('#ffcf96');
      this.bounceLight.intensity = level.isOutdoor ? 0 : level.id === 'bedroom' ? 8.8 : 8.5;
    } else {
      this.scene.background = new THREE.Color(level.skyColor);
      this.scene.fog = level.isOutdoor
        ? new THREE.Fog(level.fogColor, level.fogNear + 5, level.fogFar + 14)
        : new THREE.Fog(level.fogColor, Math.max(level.fogNear + 24, 52), level.fogFar + 58);
      this.renderer.toneMappingExposure = level.isOutdoor ? 0.88 : 0.82;
      const isBedroom = level.id === 'bedroom';
      this.scene.environmentIntensity = isBedroom ? 0.42 : level.id === 'storage' ? 0.32 : (level.isOutdoor ? 0.38 : 0.34);
      this.keyLight.color.set(isBedroom ? '#ffe4c7' : level.keyColor);
      // In the bedroom, the key is aligned with the rear window so shadows and
      // highlights read as one coherent daylight source rather than generic top light.
      if (isBedroom) this.keyLight.position.set(-1.5, 12, -8.5);
      else this.keyLight.position.set(11, 18, 12);
      this.keyLight.intensity = isBedroom ? 1.82 : level.keyIntensity * (level.isOutdoor ? 0.74 : 0.78);
      this.hemiLight.color.set(isBedroom ? '#d9e8f4' : level.hemiSky);
      this.hemiLight.groundColor.set(isBedroom ? '#80644d' : level.hemiGround);
      this.hemiLight.intensity = isBedroom ? 0.68 : level.hemiIntensity * (level.isOutdoor ? 0.78 : 0.70);
      this.rimLight.color.set(isBedroom ? '#b8d4ed' : '#9ec5ff');
      this.rimLight.intensity = isBedroom ? 0.26 : 0.38;
      this.bounceLight.color.set(isBedroom ? '#fff0d9' : level.id === 'storage' ? '#ffe0a8' : '#fff3dc');
      this.bounceLight.intensity = level.isOutdoor ? 0 : isBedroom ? 8.2 : level.id === 'storage' ? 6.2 : 6.8;
    }
  }

  private getSpillTexture(colorHex: string): THREE.CanvasTexture {
    let tex = this.spillTexCache.get(colorHex);
    if (!tex) {
      tex = createSpillTexture(colorHex);
      this.spillTexCache.set(colorHex, tex);
    }
    return tex;
  }

  private say(b: Brother, text: string, duration = 2.2) {
    const st = this.actorState[b];
    st.banterText = text;
    st.banterTimer = duration;
    st.banterId = this.banterSeq++;
    sound.playBanterPop();
  }

  private showMomBubble(text: string, duration = 4.2) {
    this.momTipText = text;
    this.momTipTimer = duration;
    this.momTipSeq++;
  }

  private pushPopup(
    wx: number,
    wy: number,
    wz: number,
    text: string,
    color: FloatingPopup['color'] = 'gold',
  ) {
    this.worldPopups.push({
      id: this.popupSeq++,
      wx,
      wy,
      wz,
      text,
      color,
      life: 0,
      maxLife: 1.05,
    });
    if (this.worldPopups.length > 14) {
      this.worldPopups.shift();
    }
  }

  private syncUpgrades() {
    const { upgrades } = useGameStore.getState();
    applyBrotherWardrobe(
      this.brothers.zain,
      upgrades.equippedOutfit.zain,
      upgrades.equippedHat.zain,
      upgrades.zainCape,
      false,
    );
    applyBrotherWardrobe(
      this.brothers.yasser,
      upgrades.equippedOutfit.yasser,
      upgrades.equippedHat.yasser,
      false,
      upgrades.yasserGlasses,
    );
    this.catRig.bowTieGroup.visible = upgrades.catBowTie;
    this.catRig.bellGroup.visible = upgrades.catBell;
    if (this.roomBuild) {
      this.roomBuild.trophyGroup.visible = upgrades.trophyShelf;
      this.roomBuild.buntingGroup.visible = upgrades.partyBunting;
      this.roomBuild.royalRugGroup.visible = upgrades.royalRug;
      this.roomBuild.ps5Group.visible = upgrades.ownedSupermarketItems.includes('ps5');
      this.roomBuild.pcGroup.visible = upgrades.ownedSupermarketItems.includes('gaming_pc');
      this.roomBuild.foodTrayGroup.visible = Object.values(upgrades.pantryCounts).some(
        (c) => (c ?? 0) > 0,
      );
      this.roomBuild.soccerBallGroup.visible =
        upgrades.ownedSupermarketItems.includes('soccer_ball');
    }
  }

  private detachCarriedItems() {
    (['zain', 'yasser'] as Brother[]).forEach((b) => {
      const mount = this.brothers[b].carryMount;
      while (mount.children.length > 0) {
        mount.remove(mount.children[0]);
      }
      this.actorState[b].carriedItemId = null;
    });
  }

  private loadLevel(levelIndex: number, resetSpawns: boolean) {
    const level: LevelConfig = LEVELS[levelIndex] ?? LEVELS[0];
    this.prevLevelIndex = levelIndex;
    this.aiNav = {};
    this.challengeMessTimer = CHALLENGE_MESS_INTERVAL;
    this.challengeMessCount = 0;
    this.worldPopups = [];
    this.lastPopupsKey = '';
    this.lastRushTickPush = 0;

    // Detach any carried visuals before disposing item rigs
    this.detachCarriedItems();

    // Clear previous items
    this.itemRigs.forEach((rig) => {
      this.scene.remove(rig.root);
      disposeObject3D(rig.root);
      disposeObject3D(rig.visualPivot);
    });
    this.itemRigs = [];

    // Clear previous drop zones
    if (this.dropZones) {
      this.scene.remove(this.dropZones.zain.root, this.dropZones.yasser.root);
      disposeObject3D(this.dropZones.zain.root);
      disposeObject3D(this.dropZones.yasser.root);
      this.dropZones = null;
    }

    // Clear previous spills
    this.spillRigs.forEach((sp) => {
      this.scene.remove(sp.root);
      disposeObject3D(sp.root);
    });
    this.spillRigs = [];

    // Clear previous chore station
    if (this.choreRig) {
      this.scene.remove(this.choreRig.root);
      disposeObject3D(this.choreRig.root);
      this.choreRig = null;
    }

    // Rebuild room & atmosphere motes only if id changed
    if (this.roomLevelId !== level.id) {
      if (this.roomBuild) {
        this.scene.remove(this.roomBuild.group);
        this.roomBuild.dispose();
      }
      if (this.motes) {
        this.scene.remove(this.motes.points);
        this.motes.points.geometry.dispose();
        (this.motes.points.material as THREE.Material).dispose();
        this.motes = null;
      }
      const customState = useGameStore.getState().upgrades.roomCustom;
      this.prevCustomSig = JSON.stringify(customState);
      this.roomBuild = buildRoom(level, this.maxAniso, customState);
      this.roomLevelId = level.id;
      this.scene.add(this.roomBuild.group);
      this.motes = createAtmosphereMotes(level.isOutdoor);
      this.scene.add(this.motes.points);
      this.syncUpgrades();
    }

    const state = useGameStore.getState();
    this.applyLighting(level, state.lightingMode);

    // Spawn drop-off stations
    const zZone = createDropOffZoneRig(level.dropZones[0], this.haloZainTex);
    const yZone = createDropOffZoneRig(level.dropZones[1], this.haloYasserTex);
    this.dropZones = { zain: zZone, yasser: yZone };
    this.scene.add(zZone.root, yZone.root);

    // Spawn interactive chore station
    if (level.chore) {
      this.choreRig = createChoreStationRig(level.chore);
      if (state.choreDone) {
        this.choreRig.done = true;
        this.choreRig.beaconMat.color.set('#34d399');
        this.choreRig.beaconMat.emissive.set('#059669');
        (this.choreRig.ringMesh.material as THREE.MeshBasicMaterial).color.set('#34d399');
        (this.choreRig.ringMesh.material as THREE.MeshBasicMaterial).opacity = 0.45;
      }
      this.scene.add(this.choreRig.root);
    }

    // Spawn spills
    level.spills.forEach((sp) => {
      const rig = createSpillRig(sp, this.getSpillTexture(sp.color));
      if (state.spillsCleaned[sp.id]) {
        rig.cleaned = true;
        rig.root.visible = false;
      }
      this.scene.add(rig.root);
      this.spillRigs.push(rig);
    });

    // Spawn task items
    level.items.forEach((item) => {
      const base = createItemRig(item, this.contactShadowTex, this.haloZainTex, this.haloYasserTex, {
        hardSearch: level.isHardSearch,
        competitive: level.isCompetitive,
        haloGold: this.haloGoldTex,
      });
      const rig: RushItemRig = { ...base, respawnTimer: 0 };
      if (state.collected[item.id] && !state.rushMode) {
        rig.collected = true;
        rig.root.visible = false;
      }
      this.scene.add(rig.root);
      this.itemRigs.push(rig);
    });

    // Reset cat in safe open floor area
    this.catRig.x = 0.4;
    this.catRig.z = 3.6;
    this.catRig.targetX = -2.4;
    this.catRig.targetZ = 2.4;
    this.catRig.waitTimer = 1.6;
    this.catRig.hopTimer = 0;
    this.catRig.pawCooldown = 20;
    this.catRig.root.position.set(this.catRig.x, 0, this.catRig.z);
    this.catPetCooldown = 0;
    this.highFiveCooldown = 0;
    this.highFiveBoost = 0;
    this.powerUpTimer = 0;
    this.powerUpSpawnTimer = 11.0;
    this.surpriseEventTimer = 18.0;
    this.lastDepositor = null;
    this.teamComboTimer = 0;
    this.choreTickTimer = 0;
    this.powerStar.active = false;
    this.powerStar.root.visible = false;
    if (this.lastPowerUpHudPush !== 0) {
      this.lastPowerUpHudPush = 0;
      useGameStore.getState().setPowerUpActiveSec(0);
    }
    if (this.lastTeamComboPush !== 1) {
      this.lastTeamComboPush = 1;
      useGameStore.getState().setTeamCombo(1);
    }

    if (resetSpawns) {
      this.actorState.zain = this.makeActorState(level.spawnZain[0], level.spawnZain[1], 0.25);
      this.actorState.yasser = this.makeActorState(level.spawnYasser[0], level.spawnYasser[1], -0.35);
      this.brothers.zain.root.position.set(this.actorState.zain.x, 0, this.actorState.zain.z);
      this.brothers.yasser.root.position.set(this.actorState.yasser.x, 0, this.actorState.yasser.z);
      this.actionQueue = { zain: false, yasser: false };
      this.dashQueue = { zain: false, yasser: false };
      this.lastPromptsKey = '';
      this.lastBanterKey = '';
      this.lastMomKey = '';
      this.lastDashKey = '';
      this.lastNearKey = { zain: '', yasser: '' };
    }
  }

  public setVirtualMove(x: number, z: number) {
    this.virtualMove.x = x;
    this.virtualMove.z = z;
  }

  public triggerPickupAction() {
    const active = useGameStore.getState().activeBrother;
    this.actionQueue[active] = true;
  }

  public triggerDash() {
    const state = useGameStore.getState();
    const target = state.controlMode === 'coop' ? 'zain' : state.activeBrother;
    this.dashQueue[target] = true;
  }

  public orbitCamera(delta: number) {
    this.camOrbitAngle = Math.max(-0.55, Math.min(0.55, this.camOrbitAngle + delta));
  }

  public zoomCamera(delta: number) {
    this.camZoom = Math.max(0.8, Math.min(1.35, this.camZoom + delta));
  }

  public resetCamera() {
    this.camOrbitAngle = 0;
    this.camZoom = 1.0;
  }

  public capturePostcard(roomTitle: string, stars: number, elapsedSec: number, lang: Lang) {
    try {
      this.renderer.render(this.scene, this.camera);
      const src = this.renderer.domElement;
      const cw = 1080;
      const ch = 760;
      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Warm cream polaroid frame
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 10;
      ctx.strokeRect(14, 14, cw - 28, ch - 28);

      // Fit snapshot inside upper frame
      const pad = 42;
      const imgW = cw - pad * 2;
      const imgH = 560;
      const srcRatio = src.width / Math.max(1, src.height);
      const dstRatio = imgW / imgH;
      let sx = 0;
      let sy = 0;
      let sw = src.width;
      let sh = src.height;
      if (srcRatio > dstRatio) {
        sw = src.height * dstRatio;
        sx = (src.width - sw) * 0.5;
      } else {
        sh = src.width / dstRatio;
        sy = (src.height - sh) * 0.5;
      }
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pad, pad, imgW, imgH, 20);
      ctx.clip();
      ctx.drawImage(src, sx, sy, sw, sh, pad, pad, imgW, imgH);
      ctx.restore();

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(pad, pad, imgW, imgH, 20);
      ctx.stroke();

      // Footer text
      ctx.fillStyle = '#451a03';
      ctx.font = 'bold 42px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(roomTitle, cw / 2, 656);

      const starStr = '★'.repeat(Math.max(0, Math.min(3, stars))) + '☆'.repeat(Math.max(0, 3 - stars));
      ctx.fillStyle = '#d97706';
      ctx.font = 'bold 34px system-ui, sans-serif';
      const brand = lang === 'en' ? 'Brothers at Home' : 'الأخوان في البيت';
      ctx.fillText(`${starStr}   •   ${elapsedSec.toFixed(1)}s   •   ${brand}`, cw / 2, 706);

      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `brothers-postcard-${Date.now()}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }, 'image/png');
    } catch {
      // ignore snapshot errors
    }
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: string, count = 16, speed = 4.6) {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.38 + Math.random() * 0.28;
      p.rotSpeed = (Math.random() - 0.5) * 14;
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.75) * speed;
      p.vx = Math.cos(angle) * spd;
      p.vy = 2.4 + Math.random() * 3.8;
      p.vz = Math.sin(angle) * spd;
      p.mesh.position.set(x, y, z);
      p.mesh.scale.setScalar(0.8 + Math.random() * 0.65);
      p.mesh.visible = true;
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      _colorTmp.set(spawned % 3 === 0 ? '#fde047' : colorHex);
      mat.color.copy(_colorTmp);
      mat.opacity = 1;
      spawned++;
    }
  }

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onResize);
    this.container.addEventListener('wheel', this.onWheel, { passive: true });

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.onResize());
      this.resizeObserver.observe(this.container);
    }
  }

  private onWheel = (e: WheelEvent) => {
    const state = useGameStore.getState();
    if (state.phase !== 'playing') return;
    this.zoomCamera(e.deltaY > 0 ? 0.06 : -0.06);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    const state = useGameStore.getState();

    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) {
      e.preventDefault();
    }

    if (state.phase === 'menu' && (k === 'enter' || k === ' ')) {
      sound.unlock();
      state.startGame(state.levelIndex);
      return;
    }

    if (k === 'escape' || k === 'p') {
      if (state.phase === 'playing' || state.phase === 'paused') {
        sound.playClick();
        state.togglePause();
      }
      return;
    }

    if (k === 'tab' && state.phase === 'playing' && state.controlMode !== 'coop') {
      state.toggleBrother();
      return;
    }

    if (k === 'm') {
      state.toggleMute();
      return;
    }

    if (k === 'l') {
      sound.playClick();
      state.toggleLighting();
      return;
    }

    if (k === 'h' && state.phase === 'playing') {
      state.setDockCollapsed(!state.dockCollapsed);
      return;
    }

    if (k === 'q' && state.phase === 'playing') {
      this.orbitCamera(-0.14);
      return;
    }
    if (k === 'r' && state.phase === 'playing') {
      this.orbitCamera(0.14);
      return;
    }

    if (!e.repeat) {
      if (state.phase === 'playing') {
        if (state.controlMode === 'coop') {
          if (k === 'e' || k === 'f') {
            this.actionQueue.zain = true;
          }
          if (k === 'shift' || k === 'c') {
            this.dashQueue.zain = true;
          }
          if (k === 'enter' || k === '/' || k === ' ') {
            this.actionQueue.yasser = true;
          }
          if (k === '.' || k === 'k') {
            this.dashQueue.yasser = true;
          }
        } else {
          if (k === 'e' || k === ' ' || k === 'enter') {
            this.actionQueue[state.activeBrother] = true;
          }
          if (k === 'shift' || k === 'c') {
            this.dashQueue[state.activeBrother] = true;
          }
        }
      } else if (state.phase === 'levelComplete' && (k === 'enter' || k === ' ')) {
        sound.playClick();
        state.nextLevel();
      }
    }

    this.heldKeys.add(k);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.key.toLowerCase());
  };

  private onBlur = () => {
    this.heldKeys.clear();
    this.virtualMove.x = 0;
    this.virtualMove.z = 0;
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
      this.composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
    }
  };

  private tryActivateDash(brother: Brother) {
    const st = this.actorState[brother];
    if (st.dashCooldown > 0) return;
    st.dashTimer = DASH_DURATION;
    st.dashCooldown = DASH_COOLDOWN;
    st.squash = 0.34;
    sound.playDash();
    this.spawnBurst(
      st.x,
      0.35,
      st.z,
      brother === 'zain' ? '#60a5fa' : '#f87171',
      12,
      4.4,
    );
  }

  private pickUpItemRig(brother: Brother, rig: RushItemRig, fromAI = false) {
    const store = useGameStore.getState();
    if (!store.pickUpItem(rig.data.id, brother)) return false;
    rig.carriedBy = brother;
    this.actorState[brother].carriedItemId = rig.data.id;
    this.actorState[brother].squash = 0.28;

    rig.haloMesh.visible = false;
    rig.root.visible = false;
    const carryMount = this.brothers[brother].carryMount;
    rig.visualPivot.position.set(0, 0, 0);
    rig.visualPivot.rotation.set(0, 0, 0);
    rig.visualPivot.scale.setScalar(0.82);
    carryMount.add(rig.visualPivot);

    this.spawnBurst(
      this.actorState[brother].x,
      0.8,
      this.actorState[brother].z,
      brother === 'zain' ? '#60a5fa' : '#f87171',
      10,
      3.5,
    );
    sound.playPickup(brother === 'zain', rig.data.kind);
    const bText = getBanter(store.lang);
    if (!fromAI) {
      const iName = trItem(rig.data.label, store.lang);
      store.pushToast(
        store.lang === 'en'
          ? `Carried ${iName} — bring to your zone!`
          : `📦 حملت ${iName} — ضعها في منطقتك!`,
        brother,
      );
    }
    this.say(brother, fromAI ? pick(bText.aiHelp) : pick(bText.pickup), 1.8);
    return true;
  }

  private depositCarriedItem(brother: Brother, fromAI = false) {
    const actor = this.actorState[brother];
    if (!actor.carriedItemId || !this.dropZones) return false;
    const rig = this.itemRigs.find((r) => r.data.id === actor.carriedItemId);
    if (!rig) return false;

    const store = useGameStore.getState();
    const prevRushCombo = store.rushCombo;
    const prevRushScore = store.rushScore;
    const res = store.depositItem(rig.data.id, brother);
    if (!res) return false;

    this.brothers[brother].carryMount.remove(rig.visualPivot);
    rig.carriedBy = null;
    actor.carriedItemId = null;
    actor.squash = 0.36;
    actor.waveTimer = 0.7;

    if (store.rushMode) {
      // Re-parent back into rig.root and schedule respawn so Rush wave never runs dry
      rig.visualPivot.position.set(0, rig.baseY, 0);
      rig.visualPivot.scale.setScalar(1);
      rig.root.add(rig.visualPivot);
      rig.root.visible = false;
      rig.haloMesh.visible = false;
      rig.collected = true;
      rig.respawnTimer = 2.0;
    } else {
      rig.collected = true;
    }

    const dz = this.dropZones[brother].zone;
    this.hitstopTimer = fromAI ? 0 : 0.032;
    this.shakeStrength = res.levelFinished ? 0.3 : res.brotherFinished ? 0.2 : 0.11;

    this.spawnBurst(
      dz.position[0],
      0.65,
      dz.position[1],
      brother === 'zain' ? '#60a5fa' : '#f87171',
      res.brotherFinished ? 28 : 16,
      res.brotherFinished ? 6.0 : 4.5,
    );
    sound.playDropOff(brother === 'zain');
    this.say(brother, pick(getBanter(store.lang).drop), 1.9);

    // True Co-op Combo Chain (alternating brothers within 12s window)
    let comboBonus = 0;
    let comboVal = 1;
    if (!store.rushMode) {
      if (this.teamComboTimer > 0 && this.lastDepositor && this.lastDepositor !== brother) {
        comboVal = Math.min(4, useGameStore.getState().teamCombo + 1);
        comboBonus = 3 * (comboVal - 1);
        store.addBonusCoins(comboBonus);
      }
      this.lastDepositor = brother;
      this.teamComboTimer = TEAM_COMBO_WINDOW;
      if (comboVal !== this.lastTeamComboPush) {
        this.lastTeamComboPush = comboVal;
        store.setTeamCombo(comboVal);
      }
    }

    if (store.rushMode) {
      const gained = useGameStore.getState().rushScore - prevRushScore;
      this.pushPopup(dz.position[0], 1.5, dz.position[1], `+${gained} ×${prevRushCombo} (+4s)`, 'gold');
    } else if (comboBonus > 0) {
      this.pushPopup(dz.position[0], 1.65, dz.position[1], `×${comboVal} +${res.reward + comboBonus}`, 'gold');
    } else if (res.reward > 0) {
      this.pushPopup(dz.position[0], 1.5, dz.position[1], `+${res.reward}`, brother === 'zain' ? 'blue' : 'red');
    } else {
      this.pushPopup(dz.position[0], 1.35, dz.position[1], '✓', 'green');
    }

    if (res.levelFinished) {
      const after = useGameStore.getState();
      if (after.phase === 'gameComplete') sound.playGameComplete();
      else sound.playLevelComplete(after.lastStarsEarned);
    } else if (res.brotherFinished) {
      sound.playBrotherReward();
      const bName = res.owner === 'zain' ? t(store.lang, 'zain') : t(store.lang, 'yasser');
      store.pushToast(
        store.lang === 'en'
          ? `🎉 ${bName} finished all tasks! +${res.reward} coins`
          : `🎉 أنهى ${bName} مهامه! +${res.reward} عملة`,
        res.owner,
      );
      actor.waveTimer = 1.6;
    } else if (res.questCompletedTitle) {
      sound.playBrotherReward();
      store.pushToast(`🎯 ${res.questCompletedTitle}`, 'gold');
    } else if (comboBonus > 0) {
      store.pushToast(`🤝 ${t(store.lang, 'teamCombo')} ×${comboVal}! (+${comboBonus})`, 'gold');
    } else if (!fromAI && !store.rushMode) {
      store.pushToast(`✓ ${trItem(rig.data.label, store.lang)}`, res.owner);
    }
    return true;
  }

  private cleanSpillRig(brother: Brother, sp: SpillRig, fromAI = false) {
    const store = useGameStore.getState();
    const res = store.cleanSpill(sp.data.id, sp.data.reward);
    if (!res) return false;

    sp.cleaned = true;
    sp.cleanAnim = 0.01;
    const hasVac = store.upgrades.vacuumTool;
    this.actorState[brother].sweepTimer = hasVac ? 0.45 : 0.65;
    this.actorState[brother].squash = 0.26;
    this.spawnBurst(
      sp.data.position[0],
      0.35,
      sp.data.position[1],
      sp.data.isChallenge ? '#facc15' : '#67e8f9',
      18,
      4.8,
    );
    sound.playSweep(hasVac);
    this.say(brother, pick(getBanter(store.lang).sweep), 1.8);
    this.pushPopup(
      sp.data.position[0],
      1.1,
      sp.data.position[1],
      store.rushMode ? `+${10 * store.rushCombo} (+3s)` : `+${sp.data.reward}`,
      'gold',
    );

    if (res.questCompletedTitle) {
      sound.playBrotherReward();
      store.pushToast(`🎯 ${res.questCompletedTitle}`, 'gold');
    } else if (!fromAI) {
      store.pushToast(`✨ ${trSpill(sp.data.label, store.lang)} (+${sp.data.reward})`, 'gold');
    }
    return true;
  }

  private performChore(brother: Brother) {
    if (!this.choreRig || this.choreRig.done) return false;
    const store = useGameStore.getState();
    const chore = this.choreRig.data;
    if (!store.completeChore(chore.reward)) return false;

    this.choreRig.done = true;
    this.choreRig.progress = 1;
    this.choreRig.progressArc.visible = false;
    this.choreRig.beaconMat.color.set('#34d399');
    this.choreRig.beaconMat.emissive.set('#059669');
    (this.choreRig.ringMesh.material as THREE.MeshBasicMaterial).color.set('#34d399');
    (this.choreRig.ringMesh.material as THREE.MeshBasicMaterial).opacity = 0.45;

    this.actorState[brother].squash = 0.34;
    this.actorState[brother].waveTimer = 1.2;
    this.spawnBurst(chore.position[0], 1.0, chore.position[1], '#facc15', 24, 5.4);
    sound.playChoreComplete();
    this.pushPopup(chore.position[0], 1.7, chore.position[1], `+${chore.reward}`, 'gold');
    this.say(brother, pick(getBanter(store.lang).chore), 2.2);
    const doneLabel = store.lang === 'en' ? chore.doneLabelEn : chore.doneLabelAr;
    this.showMomBubble(doneLabel, 3.8);
    store.pushToast(`✨ ${doneLabel} (+${chore.reward})`, 'gold');
    return true;
  }

  private petCat(brother: Brother) {
    if (this.catPetCooldown > 0) return false;
    const store = useGameStore.getState();
    this.catPetCooldown = 2.5;
    this.catRig.hopTimer = 0.55;
    store.recordPet(3);
    sound.playMeow();
    this.spawnBurst(this.catRig.x, 0.85, this.catRig.z, '#fb7185', 14, 3.6);
    this.pushPopup(this.catRig.x, 1.35, this.catRig.z, '♥ +3', 'red');
    this.say(brother, pick(getBanter(store.lang).pet), 1.9);
    return true;
  }

  private performHighFive() {
    if (this.highFiveCooldown > 0) return false;
    const store = useGameStore.getState();
    this.highFiveCooldown = 3.2;
    this.highFiveBoost = 1.6;
    store.recordHighFive(5);
    sound.playHighFive();

    const midX = (this.actorState.zain.x + this.actorState.yasser.x) * 0.5;
    const midZ = (this.actorState.zain.z + this.actorState.yasser.z) * 0.5;
    this.spawnBurst(midX, 1.4, midZ, '#facc15', 22, 5.0);
    this.pushPopup(midX, 2.0, midZ, '✋ +5!', 'gold');

    const b = getBanter(store.lang);
    this.say('zain', pick(b.highfive), 1.8);
    this.say('yasser', pick(b.highfive), 1.9);
    this.actorState.zain.waveTimer = 0.7;
    this.actorState.yasser.waveTimer = 0.7;
    this.actorState.zain.squash = 0.35;
    this.actorState.yasser.squash = 0.35;
    return true;
  }

  private tryAction(brother: Brother, reach: number) {
    const actor = this.actorState[brother];
    const other: Brother = brother === 'zain' ? 'yasser' : 'zain';
    const oActor = this.actorState[other];
    const store = useGameStore.getState();
    const vacBonus = store.upgrades.vacuumTool ? 0.55 : 0;
    const brothersDist = Math.hypot(actor.x - oActor.x, actor.z - oActor.z);

    // 1. If carrying an item, try dropping at own drop-off zone
    if (actor.carriedItemId && this.dropZones) {
      const dz = this.dropZones[brother].zone;
      if (Math.hypot(dz.position[0] - actor.x, dz.position[1] - actor.z) <= DROP_REACH + 0.4) {
        this.depositCarriedItem(brother, false);
        return;
      }
      // Sweep underfoot while carrying
      for (const sp of this.spillRigs) {
        if (sp.cleaned) continue;
        if (
          Math.hypot(sp.data.position[0] - actor.x, sp.data.position[1] - actor.z) <=
          SPILL_REACH + vacBonus
        ) {
          this.cleanSpillRig(brother, sp, false);
          return;
        }
      }
      // Encouraging pass moment near brother
      if (brothersDist <= HIGHFIVE_REACH) {
        this.say(brother, pick(getBanter(store.lang).pass), 1.8);
        this.pushPopup(
          (actor.x + oActor.x) * 0.5,
          1.8,
          (actor.z + oActor.z) * 0.5,
          '💪',
          'blue',
        );
        sound.playClick();
        return;
      }
      const zName = trZone(dz.label, store.lang);
      store.pushToast(
        store.lang === 'en' ? `Carry to ${zName}!` : `احمل الغرض إلى ${zName}!`,
        brother,
      );
      return;
    }

    // 2. Try cleaning a nearby spill
    for (const sp of this.spillRigs) {
      if (sp.cleaned) continue;
      if (
        Math.hypot(sp.data.position[0] - actor.x, sp.data.position[1] - actor.z) <=
        SPILL_REACH + vacBonus
      ) {
        this.cleanSpillRig(brother, sp, false);
        return;
      }
    }

    // 3. Try interactive chore station (tap adds +0.36 progress; holding finishes smoothly!)
    if (this.choreRig && !this.choreRig.done) {
      const cd = Math.hypot(
        this.choreRig.data.position[0] - actor.x,
        this.choreRig.data.position[1] - actor.z,
      );
      if (cd <= CHORE_REACH) {
        this.choreRig.progress = Math.min(1, this.choreRig.progress + 0.36);
        this.choreRig.progressArc.visible = true;
        this.choreRig.progressArc.scale.setScalar(Math.max(0.05, this.choreRig.progress));
        sound.playChoreTick(this.choreRig.progress);
        if (this.choreRig.progress >= 1) {
          this.performChore(brother);
        }
        return;
      }
    }

    // 4. Try picking up nearest loose item
    let bestRight: RushItemRig | null = null;
    let bestRightDist = Infinity;
    let bestWrong: RushItemRig | null = null;
    let bestWrongDist = Infinity;

    const curLevel = LEVELS[store.levelIndex] ?? LEVELS[0];
    for (const rig of this.itemRigs) {
      if (rig.collected || rig.carriedBy) continue;
      const dist = Math.hypot(rig.data.position[0] - actor.x, rig.data.position[2] - actor.z);
      if (dist <= reach) {
        if ((curLevel.isCompetitive || rig.data.owner === brother) && dist < bestRightDist) {
          bestRight = rig;
          bestRightDist = dist;
        } else if (!curLevel.isCompetitive && rig.data.owner !== brother && dist < bestWrongDist) {
          bestWrong = rig;
          bestWrongDist = dist;
        }
      }
    }

    if (bestRight) {
      this.pickUpItemRig(brother, bestRight, false);
      return;
    }

    // 5. High-five if brothers are close and both empty-handed
    if (brothersDist <= HIGHFIVE_REACH && !oActor.carriedItemId && this.highFiveCooldown <= 0) {
      this.performHighFive();
      return;
    }

    // 6. Pet Mishmish the cat
    if (
      Math.hypot(this.catRig.x - actor.x, this.catRig.z - actor.z) <= CAT_REACH &&
      this.catPetCooldown <= 0
    ) {
      this.petCat(brother);
      return;
    }

    if (bestWrong && this.wrongCooldown[brother] <= 0) {
      this.wrongCooldown[brother] = 0.7;
      sound.playWrongItem();
      const ownerName =
        bestWrong.data.owner === 'zain' ? t(store.lang, 'zain') : t(store.lang, 'yasser');
      store.pushToast(`${t(store.lang, 'belongsTo')} ${ownerName}`, 'warn');
      this.say(brother, pick(getBanter(store.lang).wrong), 1.6);
      actor.squash = -0.15;
    }
  }

  private moveActor(
    brother: Brother,
    mx: number,
    mz: number,
    baseSpeed: number,
    dt: number,
    level: LevelConfig,
    isHuman: boolean,
  ) {
    const actor = this.actorState[brother];
    const len = Math.hypot(mx, mz);
    if (len <= 0.08) {
      actor.moving = false;
      return;
    }
    const dashMult = actor.dashTimer > 0 ? DASH_SPEED_MULT : 1.0;
    const hfMult = this.highFiveBoost > 0 ? 1.24 : 1.0;
    const puMult = this.powerUpTimer > 0 ? 1.32 : 1.0;
    const speed = baseSpeed * dashMult * hfMult * puMult;

    actor.moving = true;
    const nx = mx / Math.max(1, len);
    const nz = mz / Math.max(1, len);

    // Sub-step fast movement to prevent tunnelling through thin colliders.
    // Resolve X and Z independently so the character naturally slides along walls.
    const moveX = nx * speed * dt;
    const moveZ = nz * speed * dt;
    const maxStep = PLAYER_RADIUS * 0.42;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(moveX), Math.abs(moveZ)) / maxStep));
    const stepX = moveX / steps;
    const stepZ = moveZ / steps;
    const lim = level.halfSize;

    for (let step = 0; step < steps; step++) {
      const oldX = actor.x;
      actor.x = Math.max(-lim, Math.min(lim, actor.x + stepX));
      for (const box of level.colliders) {
        [actor.x] = resolveCircleAABB(actor.x, actor.z, PLAYER_RADIUS, box);
      }

      const oldZ = actor.z;
      actor.z = Math.max(-lim, Math.min(lim, actor.z + stepZ));
      for (const box of level.colliders) {
        [, actor.z] = resolveCircleAABB(actor.x, actor.z, PLAYER_RADIUS, box);
      }

      // If a corner traps the actor, retain the axis that made progress.
      if (Math.abs(actor.x - oldX) < 0.0001 && Math.abs(actor.z - oldZ) < 0.0001) break;
    }

    const other: Brother = brother === 'zain' ? 'yasser' : 'zain';
    const oActor = this.actorState[other];
    const bdx = actor.x - oActor.x;
    const bdz = actor.z - oActor.z;
    const bDist = Math.hypot(bdx, bdz);
    const minSep = 1.02;
    if (bDist > 0.001 && bDist < minSep) {
      // Separate the brothers, then validate the correction against the room.
      // This prevents the separation impulse from pushing either actor through a wall.
      const push = (minSep - bDist) * 0.5;
      const pushX = (bdx / bDist) * push;
      const pushZ = (bdz / bDist) * push;
      actor.x = Math.max(-lim, Math.min(lim, actor.x + pushX));
      actor.z = Math.max(-lim, Math.min(lim, actor.z + pushZ));
      for (const box of level.colliders) {
        [actor.x, actor.z] = resolveCircleAABB(actor.x, actor.z, PLAYER_RADIUS, box);
      }
      // If a wall prevented the full correction, move the other brother by the
      // remaining overlap where possible. The next movement step revalidates it.
      const remainingX = actor.x - oActor.x;
      const remainingZ = actor.z - oActor.z;
      const remainingDist = Math.hypot(remainingX, remainingZ);
      if (remainingDist > 0.001 && remainingDist < minSep) {
        const correction = minSep - remainingDist;
        const candidateX = Math.max(-lim, Math.min(lim, oActor.x - (remainingX / remainingDist) * correction));
        const candidateZ = Math.max(-lim, Math.min(lim, oActor.z - (remainingZ / remainingDist) * correction));
        let safeX = candidateX;
        let safeZ = candidateZ;
        for (const box of level.colliders) {
          [safeX, safeZ] = resolveCircleAABB(safeX, safeZ, PLAYER_RADIUS, box);
        }
        oActor.x = safeX;
        oActor.z = safeZ;
      }
      if (isHuman) {
        sound.playBump();
        if (Math.random() < 0.04 && actor.banterTimer <= 0) {
          this.say(brother, pick(getBanter(useGameStore.getState().lang).bump), 1.4);
        }
      }
    }

    const targetRot = Math.atan2(nx, nz);
    let diff = targetRot - actor.rot;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    actor.rot += diff * (1 - Math.exp(-13 * dt));

    const speedLvl = useGameStore.getState().upgrades.speedLevel;
    actor.walkPhase += dt * (11 + speedLvl * 1.4) * dashMult;

    const onStone = level.id === 'garden' && Math.abs(actor.x) < 1.85;
    if (isHuman) {
      sound.playStep(level.id, brother === 'zain', speedLvl, onStone);
    }

    this.dustTimer[brother] += dt;
    const dustInterval = actor.dashTimer > 0 ? 0.05 : 0.22;
    if (this.dustTimer[brother] > dustInterval) {
      this.dustTimer[brother] = 0;
      const hasRainbow = useGameStore.getState().upgrades.rainbowDash;
      let pColor = level.isOutdoor ? (onStone ? '#e7e5e4' : '#d9f99d') : '#f5ebd4';
      if (actor.dashTimer > 0 || this.powerUpTimer > 0) {
        if (hasRainbow) {
          pColor = RAINBOW_COLORS[this.rainbowIdx % RAINBOW_COLORS.length];
          this.rainbowIdx++;
        } else if (this.powerUpTimer > 0) {
          pColor = '#fde047';
        } else {
          pColor = brother === 'zain' ? '#60a5fa' : '#f87171';
        }
      }
      this.spawnBurst(
        actor.x,
        0.12,
        actor.z,
        pColor,
        1,
        actor.dashTimer > 0 ? 2.4 : 1.0,
      );
    }
  }

  private navigateTo(brother: Brother, x: number, z: number, speed: number, dt: number, level: LevelConfig) {
    const actor = this.actorState[brother];
    let nav = this.aiNav[brother];
    const moved = nav ? Math.hypot(actor.x - nav.last[0], actor.z - nav.last[1]) : 1;
    const stuck = nav && moved < speed * dt * 0.25 ? nav.stuck + dt : 0;
    const targetMoved = !nav || Math.hypot(x - nav.goal[0], z - nav.goal[1]) > 0.2;
    if (!nav || nav.level !== level.id || nav.age > 0.75 || stuck > 0.4 || targetMoved) {
      const boxes = [...level.colliders];
      if (stuck > 0.4) {
        const other = this.actorState[brother === 'zain' ? 'yasser' : 'zain'];
        boxes.push({ minX: other.x - 0.5, maxX: other.x + 0.5, minZ: other.z - 0.5, maxZ: other.z + 0.5 });
      }
      nav = { path: findPath([actor.x, actor.z], [x, z], level.halfSize, PLAYER_RADIUS, boxes), goal: [x, z], level: level.id, age: 0, stuck: 0, last: [actor.x, actor.z] };
      this.aiNav[brother] = nav;
    } else {
      nav.age += dt;
      nav.stuck = stuck;
      nav.last = [actor.x, actor.z];
    }
    while (nav.path.length && Math.hypot(nav.path[0][0] - actor.x, nav.path[0][1] - actor.z) < 0.2) nav.path.shift();
    const next = nav.path[0];
    if (!next) { actor.moving = false; return; }
    const len = Math.hypot(next[0] - actor.x, next[1] - actor.z);
    if (len <= 0.001) { actor.moving = false; return; }
    this.moveActor(brother, (next[0] - actor.x) / len, (next[1] - actor.z) / len, speed, dt, level, false);
  }

  private stepAIHelper(brother: Brother, speed: number, dt: number, level: LevelConfig) {
    const actor = this.actorState[brother];
    if (actor.aiCooldown > 0) {
      actor.aiCooldown -= dt;
      actor.moving = false;
      return;
    }

    const aiSpeed = level.isCompetitive ? speed * 0.78 : speed * 0.72;

    if (actor.carriedItemId && this.dropZones) {
      const dz = this.dropZones[brother].zone;
      const dx = dz.position[0] - actor.x;
      const dzOff = dz.position[1] - actor.z;
      const dist = Math.hypot(dx, dzOff);
      if (dist <= AUTO_DROP_DIST) {
        this.depositCarriedItem(brother, true);
        actor.aiCooldown = level.isCompetitive ? 0.35 : 0.55;
      } else {
        this.navigateTo(brother, dz.position[0], dz.position[1], aiSpeed, dt, level);
      }
      return;
    }

    let targetItem: RushItemRig | null = null;
    let bestDist = Infinity;
    for (const rig of this.itemRigs) {
      if (rig.collected || rig.carriedBy || (!level.isCompetitive && rig.data.owner !== brother)) continue;
      const d = Math.hypot(rig.data.position[0] - actor.x, rig.data.position[2] - actor.z);
      if (d < bestDist) {
        bestDist = d;
        targetItem = rig;
      }
    }

    if (targetItem) {
      const dx = targetItem.data.position[0] - actor.x;
      const dz = targetItem.data.position[2] - actor.z;
      if (bestDist <= 1.45) {
        this.pickUpItemRig(brother, targetItem, true);
        actor.aiCooldown = 0.35;
      } else {
        this.navigateTo(brother, targetItem.data.position[0], targetItem.data.position[2], aiSpeed, dt, level);
      }
      return;
    }

    let targetSpill: SpillRig | null = null;
    let bestSpDist = Infinity;
    for (const sp of this.spillRigs) {
      if (sp.cleaned) continue;
      const d = Math.hypot(sp.data.position[0] - actor.x, sp.data.position[1] - actor.z);
      if (d < bestSpDist) {
        bestSpDist = d;
        targetSpill = sp;
      }
    }
    if (targetSpill) {
      const dx = targetSpill.data.position[0] - actor.x;
      const dz = targetSpill.data.position[1] - actor.z;
      if (bestSpDist <= 1.35) {
        this.cleanSpillRig(brother, targetSpill, true);
        actor.aiCooldown = 0.6;
      } else {
        this.navigateTo(brother, targetSpill.data.position[0], targetSpill.data.position[1], aiSpeed, dt, level);
      }
      return;
    }

    actor.moving = false;
  }

  private maybeSpawnChallengeMess(dt: number, level: LevelConfig) {
    const state = useGameStore.getState();
    const difficultyInterval =
      state.difficulty === 'expert' ? 15 :
      state.difficulty === 'hard' ? 22 : CHALLENGE_MESS_INTERVAL;
    const hazardsEnabled = state.challengeMode || state.rushMode || state.difficulty === 'hard' || state.difficulty === 'expert';
    if (!hazardsEnabled || !level.challengeMessSpots.length) return;
    this.challengeMessTimer -= dt;
    if (this.challengeMessTimer > 0) return;
    this.challengeMessTimer = state.rushMode ? 9.5 : state.challengeMode ? CHALLENGE_MESS_INTERVAL : difficultyInterval;

    const activeSpills = this.spillRigs.filter((s) => !s.cleaned).length;
    const spillLimit = state.difficulty === 'expert' ? 4 : 3;
    if (activeSpills >= spillLimit) return;

    const spot = level.challengeMessSpots[this.challengeMessCount % level.challengeMessSpots.length];
    this.challengeMessCount++;
    const spillId = `ch-${level.id}-${Date.now()}-${this.challengeMessCount}`;
    const def: SpillDef = {
      id: spillId,
      position: spot,
      color: '#eab308',
      label: state.lang === 'en' ? 'Golden mess' : 'فوضى التحدي الذهبية',
      reward: 15,
      isChallenge: true,
    };
    const rig = createSpillRig(def, this.getSpillTexture('#eab308'));
    this.scene.add(rig.root);
    this.spillRigs.push(rig);

    this.spawnBurst(spot[0], 0.3, spot[1], '#facc15', 14, 4.0);
    sound.playMessSpawn();
    state.pushToast(
      state.lang === 'en'
        ? '⚡ Golden mess! Sweep for +15 coins!'
        : '⚡ فوضى تحدٍّ جديدة! نظّفها لـ +15 عملة!',
      'gold',
    );
    this.say(state.activeBrother, pick(getBanter(state.lang).mess), 1.8);
  }

  private spawnPowerPickup(kind: 'star' | 'cookie', level: LevelConfig) {
    const spots = level.challengeMessSpots.length > 0 ? level.challengeMessSpots : [[0, 0.5], [-2.5, 2.2], [2.5, 2.2]];
    const spot = spots[Math.floor(Math.random() * spots.length)];
    this.powerStar.kind = kind;
    this.powerStar.x = spot[0];
    this.powerStar.z = spot[1];
    this.powerStar.life = 13.0;
    this.powerStar.active = true;
    this.powerStar.root.position.set(spot[0], 0, spot[1]);
    this.powerStar.root.visible = true;
    const mat = this.powerStar.star.material as THREE.MeshStandardMaterial;
    if (kind === 'cookie') {
      mat.color.set('#d97706');
      mat.emissive.set('#b45309');
    } else {
      mat.color.set('#fde047');
      mat.emissive.set('#f59e0b');
    }
    this.spawnBurst(spot[0], 0.85, spot[1], kind === 'cookie' ? '#f59e0b' : '#fde047', 12, 3.8);
  }

  private stepEventsAndPowerUp(dt: number, level: LevelConfig) {
    const state = useGameStore.getState();

    // Power-up countdown
    if (this.powerUpTimer > 0) {
      this.powerUpTimer = Math.max(0, this.powerUpTimer - dt);
      const secCeil = Math.ceil(this.powerUpTimer);
      if (secCeil !== this.lastPowerUpHudPush) {
        this.lastPowerUpHudPush = secCeil;
        state.setPowerUpActiveSec(secCeil);
      }
    }

    // Team combo window decay
    if (this.teamComboTimer > 0) {
      this.teamComboTimer = Math.max(0, this.teamComboTimer - dt);
      if (this.teamComboTimer <= 0 && this.lastTeamComboPush !== 1) {
        this.lastTeamComboPush = 1;
        this.lastDepositor = null;
        state.setTeamCombo(1);
      }
    }

    // Periodic Power Star spawn
    if (!this.powerStar.active) {
      this.powerUpSpawnTimer -= dt;
      if (this.powerUpSpawnTimer <= 0) {
        this.powerUpSpawnTimer = POWERUP_SPAWN_INTERVAL;
        this.spawnPowerPickup('star', level);
      }
    } else {
      this.powerStar.life -= dt;
      this.powerStar.star.rotation.y += dt * 3.0;
      this.powerStar.star.position.y = 0.92 + Math.sin(this.totalTime * 4.5) * 0.14;
      this.powerStar.ring.rotation.z += dt * 1.8;
      if (this.powerStar.life <= 0) {
        this.powerStar.active = false;
        this.powerStar.root.visible = false;
      } else {
        for (const b of ['zain', 'yasser'] as Brother[]) {
          const st = this.actorState[b];
          if (Math.hypot(st.x - this.powerStar.x, st.z - this.powerStar.z) <= 1.45) {
            const isCookie = this.powerStar.kind === 'cookie';
            this.powerStar.active = false;
            this.powerStar.root.visible = false;
            this.powerUpTimer = POWERUP_DURATION;
            this.lastPowerUpHudPush = Math.ceil(POWERUP_DURATION);
            state.setPowerUpActiveSec(this.lastPowerUpHudPush);
            state.addBonusCoins(12);
            sound.playPowerUp();
            this.spawnBurst(this.powerStar.x, 0.9, this.powerStar.z, '#fde047', 22, 5.2);
            this.pushPopup(this.powerStar.x, 1.5, this.powerStar.z, isCookie ? '🍪 +12!' : '★ +12!', 'gold');
            state.pushToast(
              isCookie
                ? state.lang === 'en'
                  ? "🍪 Mom's Cookie! Speed boost +12!"
                  : '🍪 بسكويت ماما! سرعة إضافية +12!'
                : state.lang === 'en'
                  ? '⭐ Power Star! Speed + Magnet +12!'
                  : '⭐ نجمة القوة! سرعة ومغناطيس +12!',
              'gold',
            );
            break;
          }
        }
      }
    }

    // Random Surprise Family Events
    this.surpriseEventTimer -= dt;
    if (this.surpriseEventTimer <= 0) {
      this.surpriseEventTimer = SURPRISE_EVENT_INTERVAL + Math.random() * 8;
      const roll = Math.random();
      if (roll < 0.34) {
        sound.playDoorbell();
        state.addBonusCoins(10);
        if (state.rushMode) state.recordRushPoint(15, 5);
        this.showMomBubble(
          state.lang === 'en' ? 'Doorbell gift! +10 coins!' : 'هدية عند الباب! +10 عملات!',
          3.6,
        );
        state.pushToast(
          state.lang === 'en' ? '🔔 Doorbell Surprise! +10 coins' : '🔔 مفاجأة الجرس! +10 عملات',
          'gold',
        );
      } else if (roll < 0.68) {
        this.highFiveBoost = Math.max(this.highFiveBoost, 5.5);
        sound.playPowerUp();
        this.showMomBubble(
          state.lang === 'en' ? 'Sparkle breeze! Super speed!' : 'نسيم النشاط! سرعة مضاعفة!',
          3.6,
        );
        state.pushToast(
          state.lang === 'en' ? '✨ Sparkle Breeze! Team speed up!' : '✨ نسيم النشاط! سرعة للفريق!',
          'gold',
        );
      } else if (!this.powerStar.active) {
        this.spawnPowerPickup('cookie', level);
        this.showMomBubble(
          state.lang === 'en' ? 'Baked warm cookies for you!' : 'خبزت لكم بسكويتًا دافئًا!',
          3.6,
        );
      }
    }
  }

  private stepCat(dt: number, level: LevelConfig, isPlaying: boolean) {
    const cat = this.catRig;
    if (this.catPetCooldown > 0) this.catPetCooldown -= dt;

    cat.tail.rotation.z = Math.sin(this.totalTime * 4.5) * 0.38;
    if (cat.hopTimer > 0) {
      cat.hopTimer = Math.max(0, cat.hopTimer - dt);
      cat.body.position.y = Math.sin((cat.hopTimer / 0.55) * Math.PI) * 0.58;
    } else {
      cat.body.position.y = 0;
    }

    if (cat.waitTimer > 0) {
      cat.waitTimer -= dt;
      cat.head.rotation.y = Math.sin(this.totalTime * 1.8) * 0.25;
    } else {
      const dx = cat.targetX - cat.x;
      const dz = cat.targetZ - cat.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.3) {
        cat.waitTimer = 1.8 + Math.random() * 2.2;
        cat.targetX = (Math.random() - 0.5) * 10.5;
        cat.targetZ = -3.8 + Math.random() * 8.4;
      } else {
        const spd = 1.45;
        cat.x += (dx / dist) * spd * dt;
        cat.z += (dz / dist) * spd * dt;
        for (const box of level.colliders) {
          [cat.x, cat.z] = resolveCircleAABB(cat.x, cat.z, 0.45, box);
        }
        cat.x = Math.max(-7.0, Math.min(7.0, cat.x));
        cat.z = Math.max(-4.5, Math.min(5.2, cat.z));
        const targetRot = Math.atan2(dx, dz);
        let diff = targetRot - cat.rot;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        cat.rot += diff * (1 - Math.exp(-6 * dt));
      }
    }

    cat.root.position.set(cat.x, 0, cat.z);
    cat.root.rotation.y = cat.rot;

    // Occasionally drop cute paw prints to sweep!
    if (isPlaying) {
      cat.pawCooldown -= dt;
      if (cat.pawCooldown <= 0) {
        const state = useGameStore.getState();
        cat.pawCooldown = state.challengeMode || state.rushMode ? 17 : 24;
        const activeSpills = this.spillRigs.filter((s) => !s.cleaned).length;
        if (activeSpills < 4) {
          const spillId = `paw-${level.id}-${Date.now()}`;
          const def: SpillDef = {
            id: spillId,
            position: [cat.x, cat.z],
            color: '#92400e',
            label: state.lang === 'en' ? 'Paw prints' : 'آثار أقدام مشمش',
            reward: 6,
          };
          const rig = createSpillRig(def, this.getSpillTexture('#92400e'));
          this.scene.add(rig.root);
          this.spillRigs.push(rig);
        }
      }
    }
  }

  private computePrompt(
    b: Brother,
    reach: number,
    vacBonus: number,
    lang: Lang,
    coop: boolean,
  ): {
    id: string;
    label: string;
    owner: Brother;
    kind: ItemPrompt['kind'];
    actionKey: string;
    canCollect: boolean;
    wx: number;
    wy: number;
    wz: number;
  } | null {
    const actPos = this.actorState[b];
    const other: Brother = b === 'zain' ? 'yasser' : 'zain';
    const oPos = this.actorState[other];
    const keyCap = coop ? (b === 'zain' ? 'E' : 'Enter') : 'E';

    if (actPos.carriedItemId && this.dropZones) {
      const dz = this.dropZones[b].zone;
      if (Math.hypot(dz.position[0] - actPos.x, dz.position[1] - actPos.z) <= DROP_REACH + 0.65) {
        return {
          id: `drop-${b}`,
          label: `${t(lang, 'placeIn')} ${trZone(dz.label, lang)}`,
          owner: b,
          kind: 'drop',
          actionKey: keyCap,
          canCollect: true,
          wx: dz.position[0],
          wy: 1.45,
          wz: dz.position[1],
        };
      }
    }

    for (const sp of this.spillRigs) {
      if (sp.cleaned) continue;
      if (Math.hypot(sp.data.position[0] - actPos.x, sp.data.position[1] - actPos.z) <= SPILL_REACH + vacBonus) {
        return {
          id: sp.data.id,
          label: `${t(lang, 'clean')} ${trSpill(sp.data.label, lang)}`,
          owner: b,
          kind: 'spill',
          actionKey: keyCap,
          canCollect: true,
          wx: sp.data.position[0],
          wy: 1.0,
          wz: sp.data.position[1],
        };
      }
    }

    if (this.choreRig && !this.choreRig.done) {
      const ch = this.choreRig.data;
      if (Math.hypot(ch.position[0] - actPos.x, ch.position[1] - actPos.z) <= CHORE_REACH) {
        const chLabel = lang === 'en' ? ch.labelEn : ch.labelAr;
        return {
          id: ch.id,
          label: `${chLabel} · ${t(lang, 'holdChore')}`,
          owner: b,
          kind: 'chore',
          actionKey: keyCap,
          canCollect: true,
          wx: ch.position[0],
          wy: 1.55,
          wz: ch.position[1],
        };
      }
    }

    if (!actPos.carriedItemId) {
      let best: RushItemRig | null = null;
      let bestDist = Infinity;
      for (const rig of this.itemRigs) {
        if (rig.collected || rig.carriedBy) continue;
        const d = Math.hypot(rig.data.position[0] - actPos.x, rig.data.position[2] - actPos.z);
        if (d <= reach && d < bestDist) {
          best = rig;
          bestDist = d;
        }
      }
      if (best) {
        const level = LEVELS[useGameStore.getState().levelIndex] ?? LEVELS[0];
        const canCollect = Boolean(level.isCompetitive) || best.data.owner === b;
        return {
          id: best.data.id,
          label: trItem(best.data.label, lang),
          owner: level.isCompetitive ? b : best.data.owner,
          kind: canCollect ? 'item' : 'wrong',
          actionKey: keyCap,
          canCollect,
          wx: best.data.position[0],
          wy: 1.65,
          wz: best.data.position[2],
        };
      }
    }

    const bDist = Math.hypot(actPos.x - oPos.x, actPos.z - oPos.z);
    if (bDist <= HIGHFIVE_REACH && !actPos.carriedItemId && !oPos.carriedItemId && this.highFiveCooldown <= 0) {
      return {
        id: `hf-${b}`,
        label: t(lang, 'highFive'),
        owner: b,
        kind: 'highfive',
        actionKey: keyCap,
        canCollect: true,
        wx: (actPos.x + oPos.x) * 0.5,
        wy: 1.85,
        wz: (actPos.z + oPos.z) * 0.5,
      };
    }

    if (bDist <= HIGHFIVE_REACH && actPos.carriedItemId) {
      return {
        id: `pass-${b}`,
        label: t(lang, 'passItem'),
        owner: b,
        kind: 'pass',
        actionKey: keyCap,
        canCollect: true,
        wx: (actPos.x + oPos.x) * 0.5,
        wy: 1.8,
        wz: (actPos.z + oPos.z) * 0.5,
      };
    }

    if (
      Math.hypot(this.catRig.x - actPos.x, this.catRig.z - actPos.z) <= CAT_REACH &&
      this.catPetCooldown <= 0
    ) {
      return {
        id: 'cat-mishmish',
        label: t(lang, 'petCat'),
        owner: b,
        kind: 'cat',
        actionKey: keyCap,
        canCollect: true,
        wx: this.catRig.x,
        wy: 1.15,
        wz: this.catRig.z,
      };
    }

    return null;
  }

  private stepSimulation(dt: number) {
    this.totalTime += dt;
    if (this.highFiveCooldown > 0) this.highFiveCooldown -= dt;
    if (this.highFiveBoost > 0) this.highFiveBoost -= dt;
    if (this.momTipTimer > 0) this.momTipTimer -= dt;

    (['zain', 'yasser'] as Brother[]).forEach((b) => {
      if (this.wrongCooldown[b] > 0) this.wrongCooldown[b] -= dt;
      if (this.actorState[b].banterTimer > 0) this.actorState[b].banterTimer -= dt;
      if (this.actorState[b].sweepTimer > 0) this.actorState[b].sweepTimer -= dt;
      if (this.actorState[b].dashTimer > 0) this.actorState[b].dashTimer -= dt;
      if (this.actorState[b].dashCooldown > 0) this.actorState[b].dashCooldown -= dt;
    });

    if (this.roomBuild?.clouds.length) {
      this.roomBuild.clouds.forEach((c, i) => {
        c.position.x += dt * (0.45 + i * 0.12);
        if (c.position.x > 26) c.position.x = -26;
      });
    }

    // Living atmosphere dust motes / garden pollen
    if (this.motes) {
      const attr = this.motes.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < this.motes.speeds.length; i++) {
        const sp = this.motes.speeds[i];
        arr[i * 3] += Math.sin(this.totalTime * 0.7 + i) * dt * 0.18;
        arr[i * 3 + 1] += dt * sp * 0.35;
        if (arr[i * 3 + 1] > 5.0) arr[i * 3 + 1] = 0.7;
      }
      attr.needsUpdate = true;
    }

    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 11.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.08, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.rotSpeed * dt;
      p.mesh.rotation.y += p.rotSpeed * 0.8 * dt;
      const tProg = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(tProg * 1.15);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = tProg;
    }

    const state = useGameStore.getState();
    const level = LEVELS[state.levelIndex] ?? LEVELS[0];
    const modalOpen =
      state.shopOpen ||
      state.questsOpen ||
      state.recordsOpen ||
      state.houseMapOpen ||
      state.achievementsOpen ||
      state.storyOpen ||
      state.neighborhoodOpen ||
      state.supermarketOpen ||
      state.customizerOpen;
    const isPlaying = state.phase === 'playing' && !modalOpen;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    if (isPlaying) {
      this.lastElapsedPush += dt;
      if (this.lastElapsedPush >= 0.25) {
        state.setLevelElapsed(state.levelElapsed + this.lastElapsedPush);
        this.lastElapsedPush = 0;
      }
      if (state.rushMode) {
        this.lastRushTickPush += dt;
        if (this.lastRushTickPush >= 0.15) {
          state.tickRushTime(this.lastRushTickPush);
          this.lastRushTickPush = 0;
        }
      }
      this.maybeSpawnChallengeMess(dt, level);
      this.stepEventsAndPowerUp(dt, level);
    }

    // Respawn collected items in Endless Rush Mode
    if (isPlaying && state.rushMode) {
      for (const rig of this.itemRigs) {
        if (rig.collected && !rig.carriedBy && rig.respawnTimer > 0) {
          rig.respawnTimer -= dt;
          if (rig.respawnTimer <= 0) {
            rig.collected = false;
            rig.root.visible = true;
            rig.haloMesh.visible = true;
            this.spawnBurst(
              rig.data.position[0],
              0.6,
              rig.data.position[2],
              rig.data.owner === 'zain' ? '#60a5fa' : '#f87171',
              8,
              2.8,
            );
          }
        }
      }
    }

    const speed = BASE_SPEED + state.upgrades.speedLevel * 1.15;
    const reach = BASE_REACH + state.upgrades.reachLevel * 0.45 + (this.powerUpTimer > 0 ? 1.0 : 0);
    const active: Brother = state.activeBrother;
    const mode = state.controlMode;

    if (isPlaying) {
      if (this.dashQueue.zain) {
        this.dashQueue.zain = false;
        this.tryActivateDash('zain');
      }
      if (this.dashQueue.yasser) {
        this.dashQueue.yasser = false;
        this.tryActivateDash('yasser');
      }

      if (mode === 'coop') {
        let zmx = 0;
        let zmz = 0;
        if (this.heldKeys.has('w')) zmz -= 1;
        if (this.heldKeys.has('s')) zmz += 1;
        if (this.heldKeys.has('a')) zmx -= 1;
        if (this.heldKeys.has('d')) zmx += 1;
        this.moveActor('zain', zmx, zmz, speed, dt, level, true);

        let ymx = 0;
        let ymz = 0;
        if (this.heldKeys.has('arrowup')) ymz -= 1;
        if (this.heldKeys.has('arrowdown')) ymz += 1;
        if (this.heldKeys.has('arrowleft')) ymx -= 1;
        if (this.heldKeys.has('arrowright')) ymx += 1;
        this.moveActor('yasser', ymx, ymz, speed, dt, level, true);

        if (this.actionQueue.zain) {
          this.actionQueue.zain = false;
          this.tryAction('zain', reach);
        }
        if (this.actionQueue.yasser) {
          this.actionQueue.yasser = false;
          this.tryAction('yasser', reach);
        }
      } else {
        let mx = this.virtualMove.x;
        let mz = this.virtualMove.z;
        if (this.heldKeys.has('w') || this.heldKeys.has('arrowup')) mz -= 1;
        if (this.heldKeys.has('s') || this.heldKeys.has('arrowdown')) mz += 1;
        if (this.heldKeys.has('a') || this.heldKeys.has('arrowleft')) mx -= 1;
        if (this.heldKeys.has('d') || this.heldKeys.has('arrowright')) mx += 1;
        this.moveActor(active, mx, mz, speed, dt, level, true);

        if (this.actionQueue[active]) {
          this.actionQueue[active] = false;
          this.tryAction(active, reach);
        }
        const other: Brother = active === 'zain' ? 'yasser' : 'zain';
        this.actionQueue[other] = false;

        if (mode === 'ai') {
          this.stepAIHelper(other, speed, dt, level);
        } else {
          this.actorState[other].moving = false;
        }
      }

      (['zain', 'yasser'] as Brother[]).forEach((b) => {
        const actor = this.actorState[b];
        if (actor.carriedItemId && this.dropZones) {
          const dz = this.dropZones[b].zone;
          if (Math.hypot(dz.position[0] - actor.x, dz.position[1] - actor.z) <= AUTO_DROP_DIST) {
            this.depositCarriedItem(b, false);
          }
        }
        if (state.upgrades.vacuumTool) {
          for (const sp of this.spillRigs) {
            if (sp.cleaned) continue;
            if (
              Math.hypot(sp.data.position[0] - actor.x, sp.data.position[1] - actor.z) <= 1.25
            ) {
              this.cleanSpillRig(b, sp, false);
            }
          }
        }
      });

      // Hold-progress ring for interactive chore stations
      if (this.choreRig && !this.choreRig.done) {
        const holdingZ =
          (mode === 'coop' ? this.heldKeys.has('e') || this.heldKeys.has('f') : active === 'zain' && (this.heldKeys.has('e') || this.heldKeys.has(' ') || this.heldKeys.has('enter')));
        const holdingY =
          (mode === 'coop' ? this.heldKeys.has('enter') || this.heldKeys.has('/') || this.heldKeys.has(' ') : active === 'yasser' && (this.heldKeys.has('e') || this.heldKeys.has(' ') || this.heldKeys.has('enter')));
        const zNear = Math.hypot(this.choreRig.data.position[0] - this.actorState.zain.x, this.choreRig.data.position[1] - this.actorState.zain.z) <= CHORE_REACH;
        const yNear = Math.hypot(this.choreRig.data.position[0] - this.actorState.yasser.x, this.choreRig.data.position[1] - this.actorState.yasser.z) <= CHORE_REACH;
        const who: Brother | null = holdingZ && zNear ? 'zain' : holdingY && yNear ? 'yasser' : null;
        if (who) {
          this.choreRig.progress = Math.min(1, this.choreRig.progress + dt / 0.85);
          this.choreRig.progressArc.visible = true;
          this.choreRig.progressArc.scale.setScalar(Math.max(0.05, this.choreRig.progress));
          this.choreTickTimer -= dt;
          if (this.choreTickTimer <= 0) {
            this.choreTickTimer = 0.18;
            sound.playChoreTick(this.choreRig.progress);
          }
          if (this.choreRig.progress >= 1) {
            this.performChore(who);
          }
        } else if (this.choreRig.progress > 0) {
          this.choreRig.progress = Math.max(0, this.choreRig.progress - dt * 0.45);
          if (this.choreRig.progress <= 0.01) {
            this.choreRig.progress = 0;
            this.choreRig.progressArc.visible = false;
          } else {
            this.choreRig.progressArc.scale.setScalar(this.choreRig.progress);
          }
        }
      }
    } else {
      this.actionQueue.zain = false;
      this.actionQueue.yasser = false;
      this.dashQueue.zain = false;
      this.dashQueue.yasser = false;
      this.actorState.zain.moving = false;
      this.actorState.yasser.moving = false;
    }

    // Update dash readiness HUD bar
    const zPct = Math.round((1 - this.actorState.zain.dashCooldown / DASH_COOLDOWN) * 100) / 100;
    const yPct = Math.round((1 - this.actorState.yasser.dashCooldown / DASH_COOLDOWN) * 100) / 100;
    const dKey = `${zPct.toFixed(2)}:${yPct.toFixed(2)}`;
    if (dKey !== this.lastDashKey) {
      this.lastDashKey = dKey;
      state.setDashReadyPct({
        zain: Math.max(0, Math.min(1, zPct)),
        yasser: Math.max(0, Math.min(1, yPct)),
      });
    }

    // Animate cat & Mom NPC
    this.stepCat(dt, level, isPlaying);

    const momCelebrating =
      state.phase === 'levelComplete' ||
      state.phase === 'gameComplete' ||
      this.momTipTimer > 0;
    this.momRig.waveArm.rotation.x = THREE.MathUtils.damp(
      this.momRig.waveArm.rotation.x,
      momCelebrating ? -2.4 : -0.5,
      8,
      dt,
    );
    this.momRig.waveArm.rotation.z = momCelebrating
      ? Math.sin(this.totalTime * 10) * 0.35 - 0.3
      : Math.sin(this.totalTime * 2) * 0.08;
    const focusActor = this.actorState[active];
    this.momRig.head.rotation.y = Math.max(
      -0.6,
      Math.min(0.6, Math.atan2(focusActor.x - this.momRig.x, this.momRig.z - focusActor.z) * 0.6),
    );

    // Animate chore station
    if (this.choreRig) {
      this.choreRig.beaconMesh.rotation.y += dt * (this.choreRig.done ? 0.6 : 2.1);
      this.choreRig.beaconMesh.position.y =
        (this.choreRig.done ? 0.95 : 1.18) + Math.sin(this.totalTime * 3.8) * 0.1;
      const rScale = this.choreRig.done ? 0.92 : 1.0 + Math.sin(this.totalTime * 5) * 0.08;
      this.choreRig.ringMesh.scale.setScalar(rScale);
    }

    // Animate both brother rigs + directional guide arrow
    (['zain', 'yasser'] as Brother[]).forEach((b) => {
      const rig = this.brothers[b];
      const st = this.actorState[b];
      const isAct = mode === 'coop' || b === active;
      const walking = st.moving && isPlaying;
      const carrying = Boolean(st.carriedItemId);

      rig.root.position.set(st.x, 0, st.z);
      rig.root.rotation.y = st.rot;

      st.squash = THREE.MathUtils.damp(st.squash, 0, 12, dt);
      const sy = 1 + st.squash * 0.25;
      const sxz = 1 / Math.sqrt(Math.max(0.6, sy));
      const baseSc = b === 'zain' ? 1.04 : 0.91;
      rig.bodyTilt.scale.set(sxz * baseSc, sy * baseSc, sxz * baseSc);

      if (st.waveTimer > 0) st.waveTimer -= dt;
      rig.vacuumGroup.visible = state.upgrades.vacuumTool && st.sweepTimer > 0;

      if (walking) {
        const swing = Math.sin(st.walkPhase) * 0.68;
        const stride = Math.abs(Math.sin(st.walkPhase));
        rig.leftLeg.rotation.x = swing;
        rig.rightLeg.rotation.x = -swing;
        rig.bodyTilt.position.y = stride * 0.105;
        rig.bodyTilt.rotation.z = Math.sin(st.walkPhase * 2) * 0.025;
        rig.headGroup.rotation.z = Math.sin(st.walkPhase * 0.5) * 0.045;
        if (carrying) {
          rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -2.55, 14, dt);
          rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -2.55, 14, dt);
          rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0.12, 10, dt);
          rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, -0.12, 10, dt);
        } else {
          rig.leftArm.rotation.x = -swing * 0.78;
          rig.rightArm.rotation.x = swing * 0.78;
          rig.leftArm.rotation.z = 0;
          rig.rightArm.rotation.z = 0;
        }
      } else {
        const idleBob = Math.sin(this.totalTime * 2.5 + (b === 'zain' ? 0 : 1.7)) * 0.03;
        rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 12, dt);
        rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0, 12, dt);
        rig.bodyTilt.position.y = Math.max(0, idleBob);
        rig.bodyTilt.rotation.z = THREE.MathUtils.damp(rig.bodyTilt.rotation.z, 0, 8, dt);
        rig.headGroup.rotation.z = Math.sin(this.totalTime * 1.3 + (b === 'zain' ? 0 : 2)) * 0.035;

        if (carrying) {
          rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -2.55, 12, dt);
          rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -2.55, 12, dt);
          rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0.12, 10, dt);
          rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, -0.12, 10, dt);
        } else if (
          st.waveTimer > 0 ||
          state.phase === 'levelComplete' ||
          state.phase === 'gameComplete'
        ) {
          rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -2.55, 10, dt);
          rig.rightArm.rotation.z = Math.sin(this.totalTime * 12) * 0.35 - 0.3;
          rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -0.45, 10, dt);
          rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0, 10, dt);
        } else {
          rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, 0, 10, dt);
          rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, 0, 10, dt);
          rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0, 10, dt);
          rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, 0, 10, dt);
        }
      }

      // Natural eye blinks: short, staggered intervals keep the brothers from feeling frozen.
      if (st.blinkPhase > 0) {
        st.blinkPhase = Math.max(0, st.blinkPhase - dt);
      } else {
        st.blinkTimer -= dt;
        if (st.blinkTimer <= 0) {
          st.blinkPhase = 0.17;
          st.blinkTimer = 3.1 + Math.random() * 2.4;
        }
      }
      const blinkScale = st.blinkPhase > 0
        ? 0.12 + 0.88 * Math.min(1, Math.abs(st.blinkPhase - 0.085) / 0.085)
        : 1;
      rig.eyeGroups.forEach((eye) => { eye.scale.y = blinkScale; });

      // Look toward nearby points of interest, then ease back to a relaxed forward gaze.
      const other: Brother = b === 'zain' ? 'yasser' : 'zain';
      const candidates: Array<[number, number, number]> = [
        [this.actorState[other].x, this.actorState[other].z, 3.2],
        [this.catRig.x, this.catRig.z, 2.8],
      ];
      if (carrying && this.dropZones) {
        const zone = this.dropZones[b].zone.position;
        candidates.push([zone[0], zone[1], 7]);
      } else {
        let nearest: RushItemRig | null = null;
        let nearestDist = 4.2;
        for (const item of this.itemRigs) {
          if (item.collected || item.carriedBy) continue;
          const d = Math.hypot(item.data.position[0] - st.x, item.data.position[2] - st.z);
          if (d < nearestDist) { nearest = item; nearestDist = d; }
        }
        if (nearest) candidates.push([nearest.data.position[0], nearest.data.position[2], 4.2]);
      }
      let lookYaw = 0;
      let bestLookDist = Infinity;
      for (const [tx, tz, range] of candidates) {
        const dx = tx - st.x;
        const dz = tz - st.z;
        const dist = Math.hypot(dx, dz);
        if (dist < range && dist < bestLookDist) {
          bestLookDist = dist;
          let angle = Math.atan2(dx, dz) - st.rot;
          while (angle > Math.PI) angle -= Math.PI * 2;
          while (angle < -Math.PI) angle += Math.PI * 2;
          lookYaw = THREE.MathUtils.clamp(angle, -0.48, 0.48);
        }
      }
      rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, lookYaw, 5.5, dt);

      if (carrying && this.dropZones) {
        rig.carryMount.position.y = 1.82 + Math.sin(this.totalTime * 6.5) * 0.05;
        rig.carryMount.rotation.y += dt * 1.4;
        const dz = this.dropZones[b].zone;
        rig.guideArrow.visible = isPlaying;
        rig.guideArrow.rotation.y = Math.atan2(dz.position[0] - st.x, dz.position[1] - st.z) - st.rot;
      } else {
        rig.guideArrow.visible = false;
      }

      const ringMat = rig.activeRing.material as THREE.MeshBasicMaterial;
      const targetRingOp = state.phase === 'playing' && isAct ? 0.92 : 0.0;
      ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, targetRingOp, 10, dt);
      rig.activeRing.rotation.z += dt * 0.9;

      rig.pointerArrow.visible = state.phase === 'playing' && isAct && !carrying;
      rig.pointerArrow.position.y = (b === 'zain' ? 2.22 : 2.02) + Math.sin(this.totalTime * 4.5) * 0.1;
      rig.pointerArrow.rotation.y += dt * 2.2;
    });

    // Animate drop-off zones
    if (this.dropZones) {
      (['zain', 'yasser'] as Brother[]).forEach((b) => {
        const dz = this.dropZones![b];
        const waiting = Boolean(this.actorState[b].carriedItemId) && isPlaying;
        dz.ringMesh.rotation.z += dt * (waiting ? 2.2 : 0.6);
        const pulse = waiting ? 1.18 + Math.sin(this.totalTime * 7) * 0.1 : 1.0;
        dz.ringMesh.scale.setScalar(pulse);
        (dz.ringMesh.material as THREE.MeshBasicMaterial).opacity = waiting ? 1.0 : 0.52;
        dz.padMat.emissiveIntensity = waiting ? 0.55 : 0.14;
        dz.beaconMats.forEach((bm) => {
          bm.emissiveIntensity = waiting ? 1.15 : 0.4;
        });
      });
    }

    // Animate spills
    for (const sp of this.spillRigs) {
      if (sp.cleaned) {
        if (sp.cleanAnim > 0 && sp.cleanAnim < 1) {
          sp.cleanAnim = Math.min(1, sp.cleanAnim + dt * 5.2);
          sp.root.scale.setScalar(Math.max(0.01, 1 - sp.cleanAnim));
          if (sp.cleanAnim >= 1) sp.root.visible = false;
        }
        continue;
      }
      sp.ringMesh.rotation.z += dt * (sp.data.isChallenge ? 2.8 : 0.9);
      const sc = sp.data.isChallenge
        ? 1.06 + Math.sin(this.totalTime * 7) * 0.1
        : 1.0 + Math.sin(this.totalTime * 3) * 0.05;
      sp.ringMesh.scale.setScalar(sc);
    }

    // Animate loose items
    const vacBonus = state.upgrades.vacuumTool ? 0.55 : 0;
    const zAct = this.actorState.zain;
    const yAct = this.actorState.yasser;
    for (const rig of this.itemRigs) {
      if (rig.collected || rig.carriedBy) continue;
      const dZ = Math.hypot(rig.data.position[0] - zAct.x, rig.data.position[2] - zAct.z);
      const dY = Math.hypot(rig.data.position[0] - yAct.x, rig.data.position[2] - yAct.z);
      const minD =
        mode === 'coop'
          ? Math.min(dZ, dY)
          : active === 'zain'
            ? dZ
            : dY;
      const isRightOwner = level.isCompetitive ? true : mode === 'coop' ? true : rig.data.owner === active;
      const inReach =
        isPlaying &&
        minD <= reach &&
        !(mode === 'coop' ? false : this.actorState[active].carriedItemId);

      rig.visualPivot.rotation.y += dt * (inReach && isRightOwner ? 2.8 : level.isHardSearch ? 0.55 : 1.0);
      rig.visualPivot.position.y =
        rig.baseY +
        Math.sin(this.totalTime * (inReach && isRightOwner ? 5.2 : 2.4) + rig.data.position[0]) *
          (inReach && isRightOwner ? 0.14 : level.isHardSearch ? 0.03 : 0.06);

      const targetScale = inReach && isRightOwner ? 1.18 : 1.0;
      rig.visualPivot.scale.setScalar(THREE.MathUtils.damp(rig.visualPivot.scale.x, targetScale, 12, dt));

      const baseHalo = level.isHardSearch ? (level.isCompetitive ? 0.44 : 0.12) : isRightOwner ? 0.72 : 0.25;
      const haloTargetOp = isPlaying ? (inReach && isRightOwner ? 0.96 : baseHalo) : level.isHardSearch ? 0.12 : 0.45;
      const hm = rig.haloMesh.material as THREE.MeshBasicMaterial;
      hm.opacity = THREE.MathUtils.damp(hm.opacity, haloTargetOp, 9, dt);
      const hScale = inReach && isRightOwner ? 1.22 + Math.sin(this.totalTime * 6) * 0.07 : level.isHardSearch ? 0.85 : 1.0;
      rig.haloMesh.scale.setScalar(hScale);

      const emissiveTarget = inReach && isRightOwner ? 0.52 : level.isHardSearch ? 0.04 : 0.06;
      const emissiveHex = isRightOwner
        ? level.isCompetitive
          ? '#f59e0b'
          : rig.data.owner === 'zain'
            ? '#60a5fa'
            : '#f87171'
        : '#000000';
      for (const m of rig.glowMaterials) {
        m.emissive.set(emissiveHex);
        m.emissiveIntensity = THREE.MathUtils.damp(m.emissiveIntensity, emissiveTarget, 10, dt);
      }
    }

    // Camera choreography
    if (state.phase === 'menu') {
      const orbitA = Math.sin(this.totalTime * 0.24) * 0.55;
      _targetCamPos.set(Math.sin(orbitA) * 14.5, 9.2, Math.cos(orbitA) * 13.8 + 1.2);
      _targetLook.set(0, 1.4, -1.2);
    } else if (
      state.phase === 'levelComplete' ||
      state.phase === 'gameComplete' ||
      state.phase === 'rushOver'
    ) {
      const midX = (this.actorState.zain.x + this.actorState.yasser.x) * 0.5;
      const midZ = (this.actorState.zain.z + this.actorState.yasser.z) * 0.5;
      _targetCamPos.set(midX + Math.sin(this.totalTime * 0.5) * 6.5, 6.2, midZ + 8.5);
      _targetLook.set(midX, 1.1, midZ);
    } else if (mode === 'coop') {
      const midX = (this.actorState.zain.x + this.actorState.yasser.x) * 0.5;
      const midZ = (this.actorState.zain.z + this.actorState.yasser.z) * 0.5;
      const sep = Math.hypot(
        this.actorState.zain.x - this.actorState.yasser.x,
        this.actorState.zain.z - this.actorState.yasser.z,
      );
      const pull = Math.min(8.0, Math.max(0, sep - 4.5) * 0.85);
      _targetLook.set(midX * 0.58, 0.7, midZ * 0.65 - 0.5);
      const dist = (13.6 + pull * 0.85) * this.camZoom;
      const height = (11.4 + pull * 0.65) * this.camZoom;
      _targetCamPos.set(
        _targetLook.x + Math.sin(this.camOrbitAngle) * dist,
        height,
        _targetLook.z + Math.cos(this.camOrbitAngle) * dist,
      );
    } else {
      const focus = this.actorState[active];
      _targetLook.set(focus.x * 0.72, 0.7, focus.z * 0.8 - 0.6);
      const dist = 13.2 * this.camZoom;
      const height = 10.6 * this.camZoom;
      _targetCamPos.set(
        _targetLook.x + Math.sin(this.camOrbitAngle) * dist,
        height,
        _targetLook.z + Math.cos(this.camOrbitAngle) * dist,
      );
    }

    const camLambda = state.phase === 'menu' ? 2.5 : 5.2;
    this.currentCamPos.x = THREE.MathUtils.damp(this.currentCamPos.x, _targetCamPos.x, camLambda, dt);
    this.currentCamPos.y = THREE.MathUtils.damp(this.currentCamPos.y, _targetCamPos.y, camLambda, dt);
    this.currentCamPos.z = THREE.MathUtils.damp(this.currentCamPos.z, _targetCamPos.z, camLambda, dt);

    this.currentLook.x = THREE.MathUtils.damp(this.currentLook.x, _targetLook.x, camLambda + 1, dt);
    this.currentLook.y = THREE.MathUtils.damp(this.currentLook.y, _targetLook.y, camLambda + 1, dt);
    this.currentLook.z = THREE.MathUtils.damp(this.currentLook.z, _targetLook.z, camLambda + 1, dt);

    this.shakeStrength = THREE.MathUtils.damp(this.shakeStrength, 0, 14, dt);
    const sx = (Math.random() - 0.5) * this.shakeStrength;
    const sy = (Math.random() - 0.5) * this.shakeStrength;
    this.camera.position.set(this.currentCamPos.x + sx, this.currentCamPos.y + sy, this.currentCamPos.z);
    this.camera.lookAt(this.currentLook);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    // Dual Simultaneous Prompts in Co-op!
    if (isPlaying) {
      const actors: Brother[] = mode === 'coop' ? ['zain', 'yasser'] : [active];
      const nextPrompts: Partial<Record<Brother, ItemPrompt>> = {};
      let pKey = '';
      for (const b of actors) {
        const cand = this.computePrompt(b, reach, vacBonus, state.lang, mode === 'coop');
        if (cand) {
          _projVec.set(cand.wx, cand.wy, cand.wz).project(this.camera);
          const screenX = Math.round((_projVec.x * 0.5 + 0.5) * w);
          const screenY = Math.round((-_projVec.y * 0.5 + 0.5) * h);
          nextPrompts[b] = {
            itemId: cand.id,
            label: cand.label,
            owner: cand.owner,
            kind: cand.kind,
            actionKey: cand.actionKey,
            canCollect: cand.canCollect,
            screenX,
            screenY,
          };
          pKey += `${b}:${cand.id}:${screenX >> 1}:${screenY >> 1}:${cand.kind}|`;
          if (cand.canCollect && cand.id !== this.lastNearKey[b]) {
            this.lastNearKey[b] = cand.id;
            sound.playNearItem(b === 'zain');
          }
        } else {
          this.lastNearKey[b] = '';
        }
      }
      if (pKey !== this.lastPromptsKey) {
        this.lastPromptsKey = pKey;
        state.setPrompts(nextPrompts);
      }
    } else if (this.lastPromptsKey !== '') {
      this.lastPromptsKey = '';
      this.lastNearKey = { zain: '', yasser: '' };
      state.setPrompts({});
    }

    // Banter bubbles
    if (isPlaying) {
      const nextBanter: Partial<Record<Brother, BanterBubble>> = {};
      let bKey = '';
      (['zain', 'yasser'] as Brother[]).forEach((b) => {
        const st = this.actorState[b];
        if (st.banterTimer > 0 && st.banterText) {
          _projVec.set(st.x, b === 'zain' ? 2.72 : 2.52, st.z).project(this.camera);
          const bx = Math.round((_projVec.x * 0.5 + 0.5) * w);
          const by = Math.round((-_projVec.y * 0.5 + 0.5) * h);
          nextBanter[b] = { id: st.banterId, text: st.banterText, screenX: bx, screenY: by };
          bKey += `${b}:${st.banterId}:${bx >> 2}:${by >> 2}|`;
        }
      });
      if (bKey !== this.lastBanterKey) {
        this.lastBanterKey = bKey;
        state.setBanter(nextBanter);
      }
    } else if (this.lastBanterKey !== '') {
      this.lastBanterKey = '';
      state.setBanter({});
    }

    // Mom NPC tip bubble
    if (isPlaying && this.momTipTimer > 0 && this.momTipText) {
      _projVec.set(this.momRig.x, 2.38, this.momRig.z).project(this.camera);
      const mx = Math.round((_projVec.x * 0.5 + 0.5) * w);
      const my = Math.round((-_projVec.y * 0.5 + 0.5) * h);
      const mKey = `${this.momTipSeq}:${mx >> 2}:${my >> 2}`;
      if (mKey !== this.lastMomKey) {
        this.lastMomKey = mKey;
        state.setMomBubble({ id: this.momTipSeq, text: this.momTipText, screenX: mx, screenY: my });
      }
    } else if (this.lastMomKey !== '') {
      this.lastMomKey = '';
      state.setMomBubble(null);
    }

    // Floating coin/score popups
    if (this.worldPopups.length > 0) {
      const nextPops: FloatingPopup[] = [];
      let popKey = '';
      for (let i = this.worldPopups.length - 1; i >= 0; i--) {
        const pop = this.worldPopups[i];
        pop.life += dt;
        pop.wy += dt * 1.45;
        if (pop.life >= pop.maxLife) {
          this.worldPopups.splice(i, 1);
          continue;
        }
        _projVec.set(pop.wx, pop.wy, pop.wz).project(this.camera);
        const px = Math.round((_projVec.x * 0.5 + 0.5) * w);
        const py = Math.round((-_projVec.y * 0.5 + 0.5) * h);
        nextPops.push({ id: pop.id, text: pop.text, color: pop.color, screenX: px, screenY: py });
        popKey += `${pop.id}:${px >> 2}:${py >> 2}|`;
      }
      if (popKey !== this.lastPopupsKey) {
        this.lastPopupsKey = popKey;
        state.setPopups(nextPops);
      }
    } else if (this.lastPopupsKey !== '') {
      this.lastPopupsKey = '';
      state.setPopups([]);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) this.afterDraw(this.tick);
    else this.frameId = requestAnimationFrame(this.tick);
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 1 / 30);

    if (useGameStore.getState().neighborhoodOpen) {
      this.scheduleNextFrame();
      return;
    }

    this.stepSimulation(dt);
    if (this.composer && !this.isSoftwareGl) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unsubStore();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    this.container.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.resizeObserver?.disconnect();

    this.detachCarriedItems();
    if (this.roomBuild) this.roomBuild.dispose();
    if (this.motes) {
      this.motes.points.geometry.dispose();
      (this.motes.points.material as THREE.Material).dispose();
    }
    sound.dispose();
    this.contactShadowTex.dispose();
    this.haloZainTex.dispose();
    this.haloYasserTex.dispose();
    this.haloGoldTex.dispose();
    this.spillTexCache.forEach((tex) => tex.dispose());
    this.spillTexCache.clear();

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
        else m.material?.dispose();
      }
    });

    this.bloomPass?.dispose();
    this.composer?.dispose();
    // The PMREM environment texture is owned by this engine instance.
    // Release it explicitly so restarting a game does not retain GPU memory.
    this.scene.environment?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
