import {
  ACESFilmicToneMapping,
  BackSide,
  BoxGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  VSMShadowMap,
  WebGLRenderer,
} from 'three';
import { clamp } from './math.js';

/** Softbox lights in a dark room, used for reflections and fill light. */
function createSoftboxes(renderer) {
  const scene = new Scene();
  scene.add(
    new Mesh(
      new BoxGeometry(30, 18, 30),
      new MeshBasicMaterial({ color: '#1d1c1b', side: BackSide })
    )
  );
  const boxes = [
    { size: [12, 8], at: [3, 8.5, 4], power: 9, color: '#fff3e4' },
    { size: [5, 9], at: [-13, 3, 3], power: 5, color: '#fff1e2' },
    { size: [4, 9], at: [13, 3, -6], power: 7, color: '#ffe9d2' },
    { size: [16, 4], at: [0, 4, 14], power: 1.6, color: '#ffffff' },
  ];
  for (const { size, at, power, color } of boxes) {
    const box = new Mesh(
      new PlaneGeometry(...size),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide })
    );
    box.position.set(...at);
    box.lookAt(0, 0, 0);
    scene.add(box);
  }
  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(scene, 0.03);
  generator.dispose();
  return texture;
}

/* Quality steps, taken one at a time while frames stay slow. After the last, the scene stops. */
const QUALITY = [
  { ratio: 1.75, shadows: true, slowFrame: 40 },
  { ratio: 0.85, shadows: true, slowFrame: 40 },
  { ratio: 0.85, shadows: false, slowFrame: 40 },
  { ratio: 0.6, shadows: false, slowFrame: 130 },
];
const SLOW_FRAMES_BEFORE_STEP = 24;

/**
 * Renderer, camera, lights and the frame loop shared by every scene. The scene sets:
 *   onFrame(dt)          moves things and is called before each draw
 *   onResize(w, h)       places the camera for the new shape
 * The loop only runs while the canvas is on screen, and shows a single still frame for people
 * who ask their device for less motion.
 */
export function createStudio(canvas, { fov, reach, environment, key }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new Scene();
  const camera = new PerspectiveCamera(fov, 1, 0.1, 120);
  scene.environment = createSoftboxes(renderer);
  scene.environmentIntensity = environment;

  const sun = new DirectionalLight('#fff1de', key);
  sun.position.set(3.5, 9, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 7;
  sun.shadow.blurSamples = 14;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, {
    left: -reach,
    right: reach,
    top: reach,
    bottom: -reach,
    near: 1,
    far: 26,
  });
  const rim = new DirectionalLight('#ffe2c4', 1.5);
  rim.position.set(-6, 4, -7);
  scene.add(sun, rim);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0 };
  const state = {
    frame: 0,
    last: 0,
    warmup: 0,
    slow: 0,
    quality: 0,
    onScreen: false,
    stopped: false,
  };

  const studio = {
    scene,
    camera,
    sun,
    pointer,
    /** How much of the canvas is on screen, 0 to 1. */
    visible: 0,
    isStill: () => reducedMotion.matches || state.quality >= QUALITY.length,
    onFrame() {},
    onResize() {},
    draw() {
      if (state.stopped) return;
      studio.onFrame(0);
      renderer.render(scene, camera);
    },
    /** Sends a texture to the graphics card early, so its first use does not stutter. */
    preload: (texture) => renderer.initTexture(texture),
    start,
    stop,
  };

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height || state.stopped) return;
    const quality = QUALITY[Math.min(state.quality, QUALITY.length - 1)];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.ratio));
    renderer.setSize(width, height, false);
    sun.castShadow = quality.shadows;
    camera.aspect = width / height;
    studio.onResize(width, height);
    camera.updateProjectionMatrix();
    studio.draw();
  }

  function watchSpeed(elapsed) {
    state.warmup += 1;
    // Skip the first frames, and long gaps from a tab that was in the background
    if (state.warmup <= 10 || elapsed >= 1500) return;
    const tooSlow = elapsed > QUALITY[state.quality].slowFrame;
    state.slow = tooSlow ? state.slow + 1 : Math.max(0, state.slow - 1);
    if (state.slow > SLOW_FRAMES_BEFORE_STEP) {
      state.slow = 0;
      state.warmup = 0;
      state.quality += 1;
      resize();
    }
  }

  function loop(now) {
    state.frame = 0;
    if (state.stopped || !state.onScreen || studio.isStill()) return;
    const elapsed = now - state.last;
    state.last = now;
    studio.onFrame(Math.min(0.1, elapsed / 1000));
    renderer.render(scene, camera);
    watchSpeed(elapsed);
    state.frame = requestAnimationFrame(loop);
  }

  function play() {
    if (studio.isStill()) studio.draw();
    else if (!state.frame && !state.stopped && state.onScreen) {
      state.last = performance.now();
      state.warmup = 0;
      state.frame = requestAnimationFrame(loop);
    }
  }

  function trackPointer(event) {
    const box = canvas.getBoundingClientRect();
    pointer.x = clamp((event.clientX - box.left) / box.width) * 2 - 1;
    pointer.y = clamp((event.clientY - box.top) / box.height) * 2 - 1;
  }

  const sizes = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1);
      state.onScreen = entry.isIntersecting;
      studio.visible = entry.intersectionRatio;
      play();
    },
    { threshold: [0, 0.25, 0.5, 0.75] }
  );

  function start() {
    window.addEventListener('pointermove', trackPointer, { passive: true });
    reducedMotion.addEventListener('change', play);
    sizes.observe(canvas);
    visibility.observe(canvas);
    resize();
  }

  function stop() {
    state.stopped = true;
    cancelAnimationFrame(state.frame);
    sizes.disconnect();
    visibility.disconnect();
    window.removeEventListener('pointermove', trackPointer);
    reducedMotion.removeEventListener('change', play);
    scene.environment.dispose();
    renderer.dispose();
  }

  return studio;
}

/** Calls onMove(dx, dy) while the canvas is dragged. Vertical swipes still scroll the page. */
export function onDrag(canvas, onMove) {
  let held = false;
  let x = 0;
  let y = 0;
  canvas.style.touchAction = 'pan-y';
  canvas.style.cursor = 'grab';

  canvas.addEventListener('pointerdown', (event) => {
    held = true;
    x = event.clientX;
    y = event.clientY;
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!held) return;
    onMove(event.clientX - x, event.clientY - y);
    x = event.clientX;
    y = event.clientY;
  });
  const release = () => {
    held = false;
    canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  return () => held;
}
