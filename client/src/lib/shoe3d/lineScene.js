import { Mesh, PlaneGeometry, ShadowMaterial } from 'three';
import { clamp, damp, easeOut, smooth } from './math.js';
import { createShoe, SHOES } from './models.js';
import { createStudio } from './studio.js';

const GRAVITY = 17;
const DROP_HEIGHT = 6.5;
const BOUNCE = 0.3;
const JUMP_SECONDS = 0.92;
const GAP = 4.3;

/** Height of a shoe `t` seconds after it was dropped, and how often it has hit the floor. */
function fall(t) {
  const firstLanding = Math.sqrt((2 * DROP_HEIGHT) / GRAVITY);
  if (t < firstLanding) return { height: DROP_HEIGHT - (GRAVITY * t * t) / 2, landings: 0 };
  let since = t - firstLanding;
  let speed = GRAVITY * firstLanding * BOUNCE;
  for (let landings = 1; landings < 4; landings += 1) {
    const airtime = (2 * speed) / GRAVITY;
    if (since < airtime) {
      return { height: speed * since - (GRAVITY * since * since) / 2, landings };
    }
    since -= airtime;
    speed *= BOUNCE;
  }
  return { height: 0, landings: 4 };
}

/** Three shoes that drop in and land. The one pointed at jumps and turns. */
export async function createLineScene(canvas) {
  const meshes = await Promise.all(SHOES.map(createShoe));
  const studio = createStudio(canvas, { fov: 16, reach: 8, environment: 0.9, key: 2.6 });
  const { scene, camera } = studio;

  const floor = new Mesh(new PlaneGeometry(40, 14), new ShadowMaterial({ opacity: 0.34 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor, ...meshes);

  const shoes = meshes.map((mesh) => ({ mesh, jump: -1, near: 0 }));
  let time = 0;
  let droppedAt = -1;
  let active = -1;
  let distance = 11;

  const point = (index) => {
    if (index === active) return;
    active = index;
    if (index >= 0 && shoes[index].jump < 0) shoes[index].jump = 0;
  };
  canvas.addEventListener('pointermove', (event) => {
    const box = canvas.getBoundingClientRect();
    point(Math.min(2, Math.floor(((event.clientX - box.left) / box.width) * 3)));
  });
  canvas.addEventListener('pointerleave', () => point(-1));

  studio.onFrame = (dt) => {
    time += dt;
    if (droppedAt < 0 && studio.visible > 0.45) droppedAt = time;
    let sinceDrop = droppedAt < 0 ? -1 : time - droppedAt;
    if (studio.isStill()) sinceDrop = 99;

    shoes.forEach((shoe, index) => {
      const age = sinceDrop - index * 0.22;
      const { mesh } = shoe;
      mesh.visible = age >= 0;
      if (!mesh.visible) return;

      const { height, landings } = fall(age);
      let y = height;
      let tilt = 0;
      if (landings === 0) tilt = 0.75 * clamp(1 - age / 0.88);
      else if (landings < 4) tilt = 0.1 * height;
      let turn = -3.2 * (1 - easeOut(age / 1.5));

      if (shoe.jump >= 0) {
        shoe.jump += dt;
        const progress = shoe.jump / JUMP_SECONDS;
        if (progress >= 1) shoe.jump = -1;
        else {
          y += 4.6 * progress * (1 - progress);
          turn += Math.PI * 2 * smooth(progress);
          tilt += Math.sin(progress * Math.PI) * 0.26;
        }
      }
      shoe.near = damp(shoe.near, active === index ? 1 : 0, 6, dt);

      // Tilt around the heel or the toe, whichever is on the floor
      const pivot = tilt > 0 ? -1.3 : 0.6;
      mesh.rotation.set(0, -0.5 + index * 0.08 + turn + shoe.near * 0.22, tilt);
      mesh.position.set((index - 1) * GAP, y - pivot * Math.sin(tilt), shoe.near * 0.5);
    });

    camera.position.set(0, 4.4, distance);
    camera.lookAt(0, 0.62, 0);
  };
  studio.onResize = (width, height) => {
    distance = Math.max(6.5 / ((Math.tan((8 * Math.PI) / 180) * width) / height), 11);
  };

  studio.start();
  return { stop: studio.stop, point };
}
