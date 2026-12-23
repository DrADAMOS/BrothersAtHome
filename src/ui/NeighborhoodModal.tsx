import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Building2,
  GraduationCap,
  Home,
  MapPin,
  RotateCcw,
  RotateCw,
  ShoppingCart,
  Trees,
  X,
} from 'lucide-react';
import {
  BLOCK_FOCUS_TARGETS,
  buildNeighborhoodScene,
  type NeighborhoodBlockId,
} from '../game/models/neighborhood';
import { t } from '../game/i18n';
import { useGameStore } from '../game/store';
import { sound } from '../game/audio';
import { CoinIcon } from './Icons';
import { createBrotherRig, type BrotherRig } from '../game/models/brothers';
import { createContactShadowTexture, createOwnerHaloTexture } from '../game/textures';

interface NeighborhoodWalker {
  rig: BrotherRig;
  points: THREE.Vector3[];
  segment: number;
  progress: number;
  phase: number;
  destination: 'market' | 'school' | null;
}

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 0, 4);

const BLOCK_META: Record<
  NeighborhoodBlockId,
  { titleAr: string; titleEn: string; descAr: string; descEn: string }
> = {
  overview: {
    titleAr: 'الحي الكامل',
    titleEn: 'Full Neighborhood',
    descAr: 'يضم بيت زين وياسر، السوبرماركت، المدرسة، الحديقة العامة، وبلوك العمارات السكنية.',
    descEn: 'Includes Home, Supermarket, School, Public Park, and Residential Apartment Block.',
  },
  home: {
    titleAr: 'بيتنا السعيد',
    titleEn: 'Our Home',
    descAr: 'بيت زين وياسر! أي جهاز تشتريه مثل بلاي ستيشن 5 أو الكمبيوتر يظهر داخل الغرف.',
    descEn: 'Zain & Yasser’s home! Any PS5, Gaming PC, or food you buy appears live inside.',
  },
  market: {
    titleAr: 'سوبرماركت الحي',
    titleEn: 'Neighborhood Supermarket',
    descAr: 'اشترِ بالعملات المكتسبة: بلاي ستيشن 5، كمبيوتر ألعاب، أكل ومشروبات، ومستلزمات أخرى.',
    descEn: 'Spend earned coins on PlayStation 5, Gaming PC, food & groceries, and essentials.',
  },
  school: {
    titleAr: 'بلوك المدرسة',
    titleEn: 'School Block',
    descAr: 'مدرسة الحي مع برج الساعة، الساحة الرياضية، العلم، وحافلة المدرسة الصفراء.',
    descEn: 'Neighborhood school with clock tower, basketball court, flag, and yellow bus.',
  },
  park: {
    titleAr: 'بلوك الحديقة العامة',
    titleEn: 'Public Park Block',
    descAr: 'نافورة ماء، مقاعد خشبية، زهور ملونة، أرجوحة وزحليقة، وأشجار ظليلة.',
    descEn: 'Central fountain, wooden benches, flowers, playground swings & slide, and lush trees.',
  },
  apartments: {
    titleAr: 'بلوك العمارات السكنية',
    titleEn: 'Residential Apartment Block',
    descAr: 'أربع عمارات سكنية متعددة الطوابق مع شرفات، نوافذ مضيئة، وأشجار على الرصيف.',
    descEn: 'Four multi-story apartment buildings with balconies, lit windows, and street planters.',
  },
};

export default function NeighborhoodModal() {
  const neighborhoodOpen = useGameStore((s) => s.neighborhoodOpen);
  const setNeighborhoodOpen = useGameStore((s) => s.setNeighborhoodOpen);
  const setSupermarketOpen = useGameStore((s) => s.setSupermarketOpen);
  const lang = useGameStore((s) => s.lang);
  const lightingMode = useGameStore((s) => s.lightingMode);
  const money = useGameStore((s) => s.money);
  const bonusCoins = useGameStore((s) => s.bonusCoins);
  const spentCoins = useGameStore((s) => s.spentCoins);
  const ownedItems = useGameStore((s) => s.upgrades.ownedSupermarketItems);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const [focusedBlock, setFocusedBlock] = useState<NeighborhoodBlockId>('overview');
  const focusRef = useRef<NeighborhoodBlockId>('overview');
  const orbitRef = useRef<number>(0);
  const beaconVisibleRef = useRef<boolean>(false);
  const walkersRef = useRef<NeighborhoodWalker[]>([]);
  const [travelStatus, setTravelStatus] = useState('');

  const hasBeacon = ownedItems.includes('ps5') || ownedItems.includes('gaming_pc');

  const startWalk = (destination: 'market' | 'school') => {
    const walkers = walkersRef.current;
    if (walkers.length !== 2) return;
    const base = destination === 'market'
      ? [[-15, 13], [-15, 16], [0, 16], [15, 16], [15, 11]]
      : [[-15, 13], [-15, 16], [-28, 16], [-28, -16], [-15, -16], [-15, -12]];
    walkers.forEach((walker, index) => {
      const lane = index === 0 ? -0.72 : 0.72;
      walker.points = base.map(([x, z]) =>
        new THREE.Vector3(x + lane, 0, z),
      );
      walker.segment = 0;
      walker.progress = 0;
      walker.phase = 0;
      walker.destination = destination;
    });
    setTravelStatus(destination === 'market'
      ? (lang === 'en' ? 'Zain and Yasser are walking to the supermarket…' : 'زين وياسر بالطريق إلى السوبرماركت…')
      : (lang === 'en' ? 'Zain and Yasser are walking to school…' : 'زين وياسر بالطريق إلى المدرسة…'));
    setFocusedBlock('overview');
  };

  useEffect(() => {
    focusRef.current = focusedBlock;
  }, [focusedBlock]);

  useEffect(() => {
    beaconVisibleRef.current = hasBeacon;
  }, [hasBeacon]);

  useEffect(() => {
    if (!neighborhoodOpen) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 500);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const isSunset = lightingMode === 'sunset';
    const skyColor = new THREE.Color(isSunset ? '#fed7aa' : '#bae6fd');
    scene.background = skyColor;
    scene.fog = new THREE.Fog(skyColor.getHex(), 68, 175);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const envTarget = pmrem.fromScene(envScene, 0.04);
    scene.environment = envTarget.texture;
    envScene.dispose();
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(
      isSunset ? '#ffedd5' : '#e0f2fe',
      isSunset ? '#78350f' : '#4d7c0f',
      isSunset ? 0.9 : 1.05,
    );
    scene.add(hemi);

    const key = new THREE.DirectionalLight(isSunset ? '#fdba74' : '#fff7ed', isSunset ? 1.8 : 2.1);
    key.position.set(34, 52, 32);
    key.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.left = -52;
      key.shadow.camera.right = 52;
      key.shadow.camera.top = 52;
      key.shadow.camera.bottom = -52;
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.04;
    }
    scene.add(key);

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 800) / Math.max(1, container.clientHeight || 500),
      0.5,
      320,
    );
    const startTarget = BLOCK_FOCUS_TARGETS.overview;
    camera.position.copy(startTarget.camOffset);
    _currentLook.copy(startTarget.lookAt);
    camera.lookAt(_currentLook);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const neighborhood = buildNeighborhoodScene(maxAniso);
    neighborhood.homeBeacon.visible = beaconVisibleRef.current;
    scene.add(neighborhood.group);

    // Place the actual game brother rigs just outside their home gate.
    const contactShadow = createContactShadowTexture();
    const zainHalo = createOwnerHaloTexture('rgba(37,99,235,0.8)');
    const yasserHalo = createOwnerHaloTexture('rgba(220,38,38,0.8)');
    const zain = createBrotherRig('zain', contactShadow, zainHalo);
    const yasser = createBrotherRig('yasser', contactShadow, yasserHalo);
    zain.root.position.set(-15.72, 0, 13.15);
    yasser.root.position.set(-14.28, 0, 13.15);
    zain.root.scale.setScalar(1.05);
    yasser.root.scale.setScalar(0.96);
    scene.add(zain.root, yasser.root);
    walkersRef.current = [
      { rig: zain, points: [], segment: 0, progress: 0, phase: 0, destination: null },
      { rig: yasser, points: [], segment: 0, progress: 0, phase: 0, destination: null },
    ];

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // Raycaster to click any block in 3D
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let dragging = false;
    let lastX = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      orbitRef.current -= dx * 0.006;
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      dragging = false;
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(neighborhood.clickTargets, false);
      if (hits.length > 0) {
        const blockId = hits[0].object.userData.blockId as NeighborhoodBlockId | undefined;
        if (blockId) {
          sound.playClick();
          setFocusedBlock(blockId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = Math.max(1, container.clientHeight || 500);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const tNow = clock.elapsedTime;

      // Smooth damped camera glide toward selected block with user orbit
      const focus = BLOCK_FOCUS_TARGETS[focusRef.current];
      const baseDx = focus.camOffset.x - focus.lookAt.x;
      const baseDz = focus.camOffset.z - focus.lookAt.z;
      const cos = Math.cos(orbitRef.current);
      const sin = Math.sin(orbitRef.current);
      _targetPos.set(
        focus.lookAt.x + baseDx * cos - baseDz * sin,
        focus.camOffset.y,
        focus.lookAt.z + baseDx * sin + baseDz * cos,
      );
      _targetLook.copy(focus.lookAt);

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 4.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 4.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 4.5, dt);
      _currentLook.x = THREE.MathUtils.damp(_currentLook.x, _targetLook.x, 5.2, dt);
      _currentLook.y = THREE.MathUtils.damp(_currentLook.y, _targetLook.y, 5.2, dt);
      _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _targetLook.z, 5.2, dt);
      camera.lookAt(_currentLook);

      // Walk both brothers together along the public sidewalk route.
      let arrivedAt: 'market' | 'school' | null = null;
      walkersRef.current.forEach((walker) => {
        if (!walker.destination || walker.points.length < 2) return;
        const from = walker.points[walker.segment];
        const to = walker.points[walker.segment + 1];
        const distance = from.distanceTo(to);
        walker.progress += (3.25 * dt) / Math.max(0.001, distance);
        walker.phase += dt * 10.5;
        const alpha = Math.min(1, walker.progress);
        walker.rig.root.position.lerpVectors(from, to, alpha);
        walker.rig.root.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
        const stride = Math.sin(walker.phase) * 0.48;
        walker.rig.leftLeg.rotation.x = stride;
        walker.rig.rightLeg.rotation.x = -stride;
        walker.rig.leftArm.rotation.x = -stride * 0.72;
        walker.rig.rightArm.rotation.x = stride * 0.72;
        walker.rig.bodyTilt.rotation.x = Math.abs(Math.sin(walker.phase * 2)) * 0.025;
        if (walker.progress >= 1) {
          walker.segment += 1;
          walker.progress = 0;
          if (walker.segment >= walker.points.length - 1) {
            arrivedAt = walker.destination;
            walker.destination = null;
            walker.rig.leftLeg.rotation.x = 0;
            walker.rig.rightLeg.rotation.x = 0;
            walker.rig.leftArm.rotation.x = 0;
            walker.rig.rightArm.rotation.x = 0;
          }
        }
      });
      if (arrivedAt) {
        setFocusedBlock(arrivedAt);
        const message = arrivedAt === 'market'
          ? (lang === 'en' ? 'They arrived at the supermarket!' : 'وصلوا للسوبرماركت!')
          : (lang === 'en' ? 'They arrived at school!' : 'وصلوا إلى المدرسة!');
        setTravelStatus(message);

        // Reaching the supermarket should open the real shopping interface,
        // using the same store action as the "Enter supermarket" button.
        if (arrivedAt === 'market') {
          sound.playClick();
          setSupermarketOpen(true);
        }
      }

      // Gentle living neighborhood animations
      neighborhood.animatedFlags.forEach((f, idx) => {
        f.rotation.y = Math.sin(tNow * 3.2 + idx) * 0.22;
      });
      if (neighborhood.animatedWater) {
        neighborhood.animatedWater.position.y = 0.84 + Math.sin(tNow * 2.8) * 0.03;
      }
      neighborhood.animatedCars.forEach((c) => {
        const span = c.range * 2;
        const pos = (((tNow * c.speed + c.offset) % span) - c.range) * c.dir;
        if (c.axis === 'x') c.mesh.position.set(pos, 0.05, c.base);
        else c.mesh.position.set(c.base, 0.05, pos);
      });
      neighborhood.homeBeacon.visible = beaconVisibleRef.current;
      neighborhood.homeBeacon.rotation.y = tNow * 1.4;
      neighborhood.homeBeacon.position.y = 9.6 + Math.sin(tNow * 2.4) * 0.28;
      neighborhood.clouds.forEach((cl, i) => {
        cl.position.x += dt * (0.4 + (i % 2) * 0.2);
        if (cl.position.x > 46) cl.position.x = -46;
      });

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      walkersRef.current.forEach(({ rig }) => {
        rig.root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.geometry.dispose();
            if (Array.isArray(mesh.material)) mesh.material.forEach((mat) => mat.dispose());
            else mesh.material.dispose();
          }
        });
        scene.remove(rig.root);
      });
      walkersRef.current = [];
      contactShadow.dispose();
      zainHalo.dispose();
      yasserHalo.dispose();
      neighborhood.dispose();
      envTarget.dispose();
      renderer.dispose();
    };
  }, [neighborhoodOpen, lightingMode, lang]);

  if (!neighborhoodOpen) return null;

  const isEn = lang === 'en';
  const coins = Math.max(0, money.zain + money.yasser + bonusCoins - spentCoins);
  const info = BLOCK_META[focusedBlock];

  const blockButtons: Array<{ id: NeighborhoodBlockId; label: string; icon: typeof Home }> = [
    { id: 'overview', label: t(lang, 'blockOverview'), icon: MapPin },
    { id: 'home', label: t(lang, 'blockHome'), icon: Home },
    { id: 'market', label: t(lang, 'blockMarket'), icon: ShoppingCart },
    { id: 'school', label: t(lang, 'blockSchool'), icon: GraduationCap },
    { id: 'park', label: t(lang, 'blockPark'), icon: Trees },
    { id: 'apartments', label: t(lang, 'blockApartments'), icon: Building2 },
  ];

  return (
    <div className="fixed inset-0 z-40 bg-slate-950 flex flex-col">
      {/* 3D Full-Viewport Canvas */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minimal Top Bar */}
      <div className="relative z-10 flex items-center justify-between gap-2 p-3 sm:p-4 pointer-events-none">
        <div className="pointer-events-auto storybook-panel rounded-2xl px-4 py-2 flex items-center gap-2.5">
          <MapPin className="w-5 h-5 text-emerald-300 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-black text-amber-50 leading-tight truncate">
              {t(lang, 'neighborhoodMapTitle')}
            </h2>
            <p className="text-[11px] text-amber-100/80 hidden sm:block truncate">
              {isEn ? info.titleEn : info.titleAr} · {isEn ? info.descEn : info.descAr}
            </p>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <span className="storybook-panel rounded-xl px-3 py-1.5 text-xs sm:text-sm font-black text-amber-300 flex items-center gap-1.5 tabular-nums">
            <CoinIcon className="w-4 h-4" />
            {coins}
          </span>
          <button
            onClick={() => {
              sound.playClick();
              setSupermarketOpen(true);
            }}
            className="btn-amber rounded-xl px-3 py-1.5 text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>{t(lang, 'enterMarket')}</span>
          </button>
          <button
            onClick={() => {
              sound.playClick();
              setNeighborhoodOpen(false);
            }}
            className="btn-secondary rounded-xl p-2 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Unified Bottom Control Dock */}
      <div className="relative z-10 mt-auto flex flex-col items-center gap-2 pb-4 px-3 pointer-events-none">
        {travelStatus && (
          <div className="pointer-events-auto storybook-panel rounded-xl px-4 py-2 text-sm font-black text-amber-100 shadow-lg">
            {travelStatus}
          </div>
        )}
        <div className="pointer-events-auto flex flex-wrap justify-center gap-2">
          <button onClick={() => startWalk('market')} className="btn-amber rounded-xl px-4 py-2 text-xs sm:text-sm font-black cursor-pointer flex items-center gap-2">
            <ShoppingCart className="w-4 h-4" /> {lang === 'en' ? 'Walk to supermarket' : 'امشوا للسوبرماركت'}
          </button>
          <button onClick={() => startWalk('school')} className="btn-secondary rounded-xl px-4 py-2 text-xs sm:text-sm font-black cursor-pointer flex items-center gap-2">
            <GraduationCap className="w-4 h-4" /> {lang === 'en' ? 'Walk to school' : 'امشوا للمدرسة'}
          </button>
        </div>
        <div className="pointer-events-auto storybook-panel rounded-2xl p-1.5 flex flex-wrap items-center justify-center gap-1 max-w-[96vw]">
          {blockButtons.map(({ id, label, icon: Icon }) => {
            const active = focusedBlock === id;
            return (
              <button
                key={id}
                onClick={() => {
                  sound.playClick();
                  setFocusedBlock(id);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? id === 'market'
                      ? 'bg-red-500 text-white'
                      : id === 'park'
                        ? 'bg-emerald-500 text-white'
                        : id === 'school'
                          ? 'bg-blue-500 text-white'
                          : id === 'apartments'
                            ? 'bg-purple-500 text-white'
                            : 'bg-amber-400 text-amber-950'
                    : 'text-amber-50/90 hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}

          <div className="hidden sm:flex items-center gap-1 border-s border-amber-200/20 ps-1.5">
            <button
              onClick={() => {
                orbitRef.current -= 0.35;
              }}
              className="btn-secondary rounded-lg p-1.5 cursor-pointer"
              title={t(lang, 'rotateLeft')}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                orbitRef.current += 0.35;
              }}
              className="btn-secondary rounded-lg p-1.5 cursor-pointer"
              title={t(lang, 'rotateRight')}
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
