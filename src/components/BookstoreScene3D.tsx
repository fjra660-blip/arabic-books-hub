import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createBookstoreTextures } from '../three/proceduralTextures';
import { buildBookstoreScene, type SceneTargetId } from '../three/bookstoreModels';

export type LightingMood = 'autumn-day' | 'candle-evening';

export interface SceneItemMeta {
  id: SceneTargetId;
  title: string;
  subtitle: string;
  sampleQuestion?: string;
}

export const SCENE_ITEMS_META: Record<SceneTargetId, SceneItemMeta> = {
  overview: {
    id: 'overview',
    title: 'طاولة القراءة الخريفية · دار الوَرّاق',
    subtitle: 'اسحب للتدوير أو اضغط على أي قطعة في المشهد للاستعلام عنها',
  },
  book: {
    id: 'book',
    title: 'ثلاثية الحكايات الكلاسيكية (طبعة مُذهَّبة)',
    subtitle: '185 ر.س · غلاف قماشي مطبوع بالذهب وورق كريمي',
    sampleQuestion: 'ما هي تفاصيل ثلاثية الحكايات الكلاسيكية؟',
  },
  quill: {
    id: 'quill',
    title: 'طقم قلم الريشة الكلاسيكي والمحبرة',
    subtitle: '145 ر.س · ريشة طبيعية ورأس نحاسي ومحبرة زجاجية',
    sampleQuestion: 'ما محتويات طقم قلم الريشة الكلاسيكي والمحبرة؟',
  },
  lantern: {
    id: 'lantern',
    title: 'فانوس القراءة النحاسي وإضاءة المكتبة',
    subtitle: 'خدمة القراء يوميًا من 9 صباحًا حتى 10 مساءً',
    sampleQuestion: 'ما هي طرق الدفع وساعات عمل المكتبة؟',
  },
  parcel: {
    id: 'parcel',
    title: 'طرد دار الوَرّاق المختوم بالشمع · طلب #1042',
    subtitle: 'تغليف كلاسيكي بخيط القنب وختم شمعي مجاني',
    sampleQuestion: 'أين وصل طلبي رقم 1042؟',
  },
};

const CAMERA_PRESETS: Record<
  SceneTargetId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [0.1, 2.75, 4.75], target: [0, 0.35, 0] },
  book: { pos: [0.05, 1.55, 2.15], target: [0, 0.55, 0.18] },
  quill: { pos: [2.45, 1.15, 1.85], target: [1.58, 0.42, 0.45] },
  lantern: { pos: [2.85, 1.45, 0.7], target: [1.85, 0.55, -0.88] },
  parcel: { pos: [-2.55, 1.25, 2.05], target: [-1.62, 0.2, 0.72] },
};

// Module-level reusable math helpers (Zero GC in render loop)
const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _leafDummy = new THREE.Object3D();
const _dayBg = new THREE.Color(0xefe5d3);
const _eveningBg = new THREE.Color(0x281b14);
const _currentBg = new THREE.Color(0xefe5d3);

interface BookstoreScene3DProps {
  activePreset: SceneTargetId;
  lightingMood: LightingMood;
  onSelectTarget: (target: SceneTargetId) => void;
}

export const BookstoreScene3D: React.FC<BookstoreScene3DProps> = ({
  activePreset,
  lightingMood,
  onSelectTarget,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const presetRef = useRef<SceneTargetId>(activePreset);
  const moodRef = useRef<LightingMood>(lightingMood);
  const transitionActiveRef = useRef<boolean>(true);
  const onSelectTargetRef = useRef(onSelectTarget);

  onSelectTargetRef.current = onSelectTarget;

  useEffect(() => {
    presetRef.current = activePreset;
    transitionActiveRef.current = true;
  }, [activePreset]);

  useEffect(() => {
    moodRef.current = lightingMood;
  }, [lightingMood]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Detect software WebGL strictly from renderer string
    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const initialBg = moodRef.current === 'autumn-day' ? _dayBg : _eveningBg;
    _currentBg.copy(initialBg);
    scene.background = _currentBg;
    scene.fog = new THREE.FogExp2(_currentBg.getHex(), 0.055);

    // Mandatory studio environment map via PMREMGenerator + RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 45);
    const startPreset = CAMERA_PRESETS[presetRef.current];
    camera.position.set(...startPreset.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...startPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.4;
    controls.maxDistance = 8.2;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.enablePan = false;

    const handleControlsStart = () => {
      transitionActiveRef.current = false;
    };
    controls.addEventListener('start', handleControlsStart);

    // Warm/Cool 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x4a2c1a, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffd7a3, 2.2);
    keyLight.position.set(4.5, 6.5, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = isSoftwareGl ? 512 : 2048;
    keyLight.shadow.mapSize.height = isSoftwareGl ? 512 : 2048;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 18;
    const d = 4.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf3c37a, 0.9);
    rimLight.position.set(-4.2, 3.8, -4.0);
    scene.add(rimLight);

    // Soft warm golden spotlight that gently follows hovered 3D objects
    const hoverLight = new THREE.PointLight(0xffcf70, 0, 3.8, 1.6);
    hoverLight.position.set(0, 1.4, 0);
    scene.add(hoverLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createBookstoreTextures(maxAniso);
    const assets = buildBookstoreScene(scene, textures, isSoftwareGl);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting on pointer click & throttled hover (distinguish click vs drag)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastHoverCheck = 0;
    let hoveredTarget: SceneTargetId | null = null;
    const hoverTargetPos = new THREE.Vector3(0, 1.3, 0);

    const HOVER_POS_MAP: Record<Exclude<SceneTargetId, 'overview'>, [number, number, number]> = {
      book: [0, 1.35, 0.2],
      quill: [1.58, 1.15, 0.45],
      lantern: [1.85, 1.35, -0.88],
      parcel: [-1.62, 0.95, 0.72],
    };

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 45) return;
      lastHoverCheck = now;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(assets.interactables, true);
      if (hits.length > 0) {
        const hitTarget = hits[0].object.userData.targetId as SceneTargetId | undefined;
        if (hitTarget && hitTarget !== 'overview') {
          hoveredTarget = hitTarget;
          hoverTargetPos.set(...HOVER_POS_MAP[hitTarget]);
          renderer.domElement.style.cursor = 'pointer';
          return;
        }
      }
      hoveredTarget = null;
      renderer.domElement.style.cursor = 'grab';
    };

    const handlePointerLeave = () => {
      hoveredTarget = null;
      renderer.domElement.style.cursor = 'grab';
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(assets.interactables, true);
      if (hits.length > 0) {
        const hitTarget = hits[0].object.userData.targetId as SceneTargetId | undefined;
        if (hitTarget) {
          onSelectTargetRef.current(hitTarget);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // Resize observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      // Smooth exponential camera preset transition
      if (transitionActiveRef.current) {
        const preset = CAMERA_PRESETS[presetRef.current];
        _desiredPos.set(...preset.pos);
        _desiredTarget.set(...preset.target);

        const lambda = isSoftwareGl ? 10 : 5.5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredPos.x, lambda, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredPos.y, lambda, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredPos.z, lambda, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _desiredTarget.x, lambda, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _desiredTarget.y, lambda, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _desiredTarget.z, lambda, delta);

        if (
          camera.position.distanceTo(_desiredPos) < 0.015 &&
          controls.target.distanceTo(_desiredTarget) < 0.015
        ) {
          transitionActiveRef.current = false;
        }
      }

      // Smooth lighting mood transition
      const isEvening = moodRef.current === 'candle-evening';
      const targetBg = isEvening ? _eveningBg : _dayBg;
      _currentBg.lerp(targetBg, 1 - Math.exp(-4.5 * delta));
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_currentBg);
      }

      keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, isEvening ? 0.55 : 2.2, 4, delta);
      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, isEvening ? 0.3 : 0.85, 4, delta);
      rimLight.intensity = THREE.MathUtils.damp(rimLight.intensity, isEvening ? 0.45 : 0.9, 4, delta);

      // Soft warm hover spotlight over whichever 3D prop the cursor approaches
      const targetHoverIntensity = hoveredTarget ? (isEvening ? 2.4 : 1.7) : 0;
      hoverLight.intensity = THREE.MathUtils.damp(hoverLight.intensity, targetHoverIntensity, 6, delta);
      if (hoveredTarget) {
        hoverLight.position.x = THREE.MathUtils.damp(hoverLight.position.x, hoverTargetPos.x, 8, delta);
        hoverLight.position.y = THREE.MathUtils.damp(hoverLight.position.y, hoverTargetPos.y, 8, delta);
        hoverLight.position.z = THREE.MathUtils.damp(hoverLight.position.z, hoverTargetPos.z, 8, delta);
      }

      // Gentle candle flame & light flicker
      const flicker =
        Math.sin(elapsed * 7.2) * 0.14 + Math.sin(elapsed * 13.5) * 0.08;
      assets.candleLight.intensity = (isEvening ? 3.8 : 2.1) + flicker;
      assets.flameMesh.scale.set(
        1 + flicker * 0.08,
        1 + flicker * 0.16,
        1 + flicker * 0.08
      );

      // Subtle drifting motion for floating autumn leaves
      for (let i = 0; i < assets.floatingLeafIndices.length; i++) {
        const idx = assets.floatingLeafIndices[i];
        const seed = assets.floatingLeafSeeds[i];
        _leafDummy.position.set(
          seed.x + Math.sin(elapsed * seed.speed + seed.phase) * 0.18,
          seed.y + Math.sin(elapsed * 0.9 + seed.phase) * 0.08,
          seed.z + Math.cos(elapsed * seed.speed + seed.phase) * 0.16
        );
        _leafDummy.rotation.set(
          0.35 + Math.sin(elapsed + seed.phase) * 0.2,
          elapsed * 0.35 + seed.phase,
          0.25 + Math.cos(elapsed + seed.phase) * 0.15
        );
        _leafDummy.scale.setScalar(0.95);
        _leafDummy.updateMatrix();
        assets.leavesMesh.setMatrixAt(idx, _leafDummy.matrix);
      }
      assets.leavesMesh.instanceMatrix.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', handleControlsStart);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      controls.dispose();
      assets.dispose();
      textures.disposeAll();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="مشهد ثلاثي الأبعاد لطاولة قراءة خريفية في دار الوَرّاق"
      />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#F6F0E4] text-[#2B1B12] p-6 text-center">
          <div className="max-w-md rounded-xl border border-[#D8CCB8] bg-[#FDFBF7] p-6">
            <h2 className="font-display text-xl font-bold mb-2">
              تعذّر عرض المشهد ثلاثي الأبعاد مؤقتًا
            </h2>
            <p className="text-sm text-[#5C4332]">
              تم إيقاف سياق WebGL مؤقتًا في المتصفح. يمكنك إعادة تحميل الصفحة أو استخدام
              تبويب «محاكي الدردشة» في الأعلى.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
