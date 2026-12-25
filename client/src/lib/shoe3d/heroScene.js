import {
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShadowMaterial,
} from 'three';
import { clamp, damp, easeIn, easeOut } from './math.js';
import { createShoe, SHOES } from './models.js';
import { createStudio, onDrag } from './studio.js';

const SECONDS_PER_SHOE = 4.2;
const EXIT_SECONDS = 0.45;
const ENTRY_SECONDS = 1.05;
const NUMBER_SECONDS = 0.7;
const NUMBER_SIZE = 5.3;
const OXBLOOD = '#7b2d26';
/** Size painted behind each shoe until the shopper picks one. */
const SHOWN_SIZES = [9, 8, 10];

function numberTexture(text) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 });
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.textAlign = 'center';
  context.font = '700 1000px Barlow, Arial, sans-serif';
  const { width, actualBoundingBoxAscent: height } = context.measureText(text);
  context.setTransform(Math.min(1000 / width, 1.36), 0, 0, 1000 / height, 512, 1010);
  context.fillText(text, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

/** One shoe in the air in front of a giant size. Every few seconds the next shoe spins in. */
export async function createHeroScene(canvas, { only, size: fixedSize = 0, onChange }) {
  const names = only ? [only] : SHOES;
  await document.fonts.load('700 80px Barlow').catch(() => {});
  const studio = createStudio(canvas, { fov: 24, reach: 7, environment: 0.8, key: 3.4 });
  const { scene, camera, sun, pointer } = studio;
  sun.position.set(-3.2, 5.5, 9);

  const shoes = names.map(() => null);
  const addShoe = async (name, index) => {
    const mesh = await createShoe(name);
    const { min, max } = mesh.geometry.boundingBox;
    mesh.position.set(-(max.x + min.x) / 2, -(max.y + min.y) / 2, 0);
    const turn = new Group();
    const holder = new Group();
    turn.add(mesh);
    holder.add(turn);
    holder.scale.setScalar(1.2);
    holder.visible = false;
    scene.add(holder);
    studio.preload(mesh.material.map);
    shoes[index] = { holder, turn };
  };
  try {
    await addShoe(names[0], 0);
  } catch (error) {
    studio.stop();
    throw error;
  }
  names.slice(1).forEach((name, i) => addShoe(name, i + 1).catch(() => {}));

  const wall = new Mesh(new PlaneGeometry(60, 40), new ShadowMaterial({ opacity: 0.5 }));
  wall.position.z = -2.3;
  wall.receiveShadow = true;
  wall.renderOrder = 2;
  scene.add(wall);

  const textures = {};
  const createNumber = () => {
    const material = new MeshBasicMaterial({
      color: OXBLOOD,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const mesh = new Mesh(new PlaneGeometry(NUMBER_SIZE, NUMBER_SIZE), material);
    mesh.position.z = -2.34;
    mesh.renderOrder = 1;
    scene.add(mesh);
    return mesh;
  };
  const paintNumber = ({ material }, size) => {
    textures[size] ||= numberTexture(String(size));
    if (material.alphaMap === textures[size]) return;
    material.alphaMap = textures[size];
    material.needsUpdate = true;
  };
  for (const shown of SHOWN_SIZES) {
    textures[shown] = numberTexture(String(shown));
    studio.preload(textures[shown]);
  }
  const newNumber = createNumber();
  const oldNumber = createNumber();

  let time = 0;
  let current = 0;
  let previous = -1;
  let shoeSince = 0;
  let holdUntil = 0;
  let size = fixedSize || SHOWN_SIZES[0];
  let previousSize = size;
  let sizeSince = -10;
  let pickedSize = fixedSize;
  let spin = 0;
  let spinSpeed = 0;
  let whirl = 0;
  let scroll = 0;
  let numberY = 0;
  let distance = 10;
  const lean = { x: 0, y: 0 };

  const showSize = (next) => {
    if (next === size) return;
    previousSize = size;
    size = next;
    sizeSince = time;
  };

  const showShoe = (index) => {
    if (index === current || !shoes[index]) return;
    if (shoes[previous]) shoes[previous].holder.visible = false;
    previous = current;
    current = index;
    shoeSince = time;
    spin = 0;
    spinSpeed = 0;
    whirl = 0;
    if (!pickedSize) showSize(SHOWN_SIZES[index]);
    onChange?.(index);
  };

  const isHeld = onDrag(canvas, (dx) => {
    spinSpeed = dx * 0.6;
    spin += dx * 0.011;
    holdUntil = time + 6;
    if (studio.isStill()) studio.draw();
  });

  const poseCurrent = ({ holder, turn }, age) => {
    const delay = previous < 0 ? 0.1 : 0.15;
    const away = studio.isStill() ? 0 : 1 - easeOut((age - delay) / ENTRY_SECONDS);
    holder.position.set(
      0.7 * away,
      -6.2 * away + Math.sin(time * 0.9) * 0.09 + scroll * 0.5,
      1.6 * away + scroll * 1.5
    );
    holder.rotation.x = 0.2 + lean.y * 0.12 - 0.5 * away;
    holder.rotation.z = 0.3 + 0.9 * away + Math.sin(time * 0.7) * 0.025;
    turn.rotation.y =
      -0.62 + Math.min(age, 40) * 0.13 - 5.6 * away + spin + whirl + lean.x * 0.28 + scroll * 2.6;
  };

  const poseLeaving = ({ holder, turn }, age, dt) => {
    const gone = easeIn(age / EXIT_SECONDS);
    holder.position.set(-0.4 * gone, 6.4 * gone, 0.6 * gone);
    holder.rotation.z = 0.3 + 0.7 * gone;
    turn.rotation.y += dt * 9 * gone;
  };

  studio.onFrame = (dt) => {
    time += dt;
    if (dt && !isHeld() && time - shoeSince > SECONDS_PER_SHOE && time > holdUntil) {
      showShoe((current + 1) % shoes.length);
    }
    if (!isHeld()) {
      spin += spinSpeed * dt;
      spinSpeed = damp(spinSpeed, 0, 2.2, dt);
    }
    whirl = damp(whirl, 0, 3.2, dt);
    lean.x = damp(lean.x, pointer.x, 3, dt);
    lean.y = damp(lean.y, pointer.y, 3, dt);
    const box = canvas.getBoundingClientRect();
    scroll = damp(scroll, clamp(-box.top / (box.height || 1)), 9, dt);

    const age = time - shoeSince;
    shoes.forEach((shoe, index) => {
      if (!shoe) return;
      const leaving = index === previous && age < EXIT_SECONDS && !studio.isStill();
      shoe.holder.visible = index === current || leaving;
      if (index === current) poseCurrent(shoe, age);
      else if (leaving) poseLeaving(shoe, age, dt);
    });

    const arrived = studio.isStill() ? 1 : easeOut((time - sizeSince) / NUMBER_SECONDS);
    paintNumber(newNumber, size);
    paintNumber(oldNumber, previousSize);
    newNumber.position.y = numberY - 6 * (1 - arrived) - scroll * 1.7;
    oldNumber.position.y = numberY + 6 * arrived - scroll * 1.7;
    oldNumber.visible = arrived < 1;

    const closer = 1 - 0.035 * clamp(age / SECONDS_PER_SHOE);
    camera.position.set(lean.x * 0.35, 0.15 - lean.y * 0.2, distance * closer);
    camera.lookAt(0, 0, 0);
  };

  studio.onResize = (width, height) => {
    // Beside the headline on wide screens, centred under it on narrow ones
    const wide = width > 1000;
    const aspect = width / height;
    distance = wide ? Math.max(9.6, 15.6 / aspect) : Math.max(9.2, 9.2 / aspect);
    if (wide) camera.setViewOffset(width, height, -width * 0.19, height * 0.05, width, height);
    else camera.clearViewOffset();
    const visibleHeight = 2 * (distance * 0.965 + 2.34) * Math.tan((12 * Math.PI) / 180);
    newNumber.scale.setScalar((visibleHeight * 0.88) / NUMBER_SIZE);
    oldNumber.scale.copy(newNumber.scale);
    numberY = wide ? -0.05 * visibleHeight : 0;
  };

  studio.start();
  return {
    stop: studio.stop,
    show(index) {
      holdUntil = time + 9;
      showShoe(index);
      if (studio.isStill()) studio.draw();
    },
    /** Paints the picked size, or goes back to the usual ones for 0. */
    setSize(next) {
      pickedSize = next;
      showSize(next || SHOWN_SIZES[current]);
      holdUntil = time + 5;
      if (studio.isStill()) studio.draw();
      else whirl = Math.PI * 2;
    },
  };
}
