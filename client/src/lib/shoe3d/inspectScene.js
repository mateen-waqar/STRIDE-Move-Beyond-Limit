import { DirectionalLight, Euler, Group, Vector3 } from 'three';
import { clamp, damp } from './math.js';
import { createShoe } from './models.js';
import { createStudio, onDrag } from './studio.js';

/* turn and tip rotate the shoe, zoom is the camera distance, x and y the point it looks at */
const VIEWS = {
  side: { turn: -0.35, tip: 0.16, zoom: 1, x: 0, y: 0 },
  toe: { turn: -1, tip: 0.34, zoom: 0.56, x: 1.05, y: -0.3 },
  heel: { turn: 1.95, tip: 0.16, zoom: 0.56, x: -1, y: 0.05 },
  sole: { turn: -0.3, tip: -1.05, zoom: 0.86, x: 0, y: 0 },
};
const ORDER = Object.keys(VIEWS);
const SECONDS_PER_VIEW = 3.6;
const FULL_TURN = Math.PI * 2;

/** One shoe the camera travels round by itself. Dragging or picking a view takes over. */
export async function createInspectScene(canvas, { onChange }) {
  const mesh = await createShoe('boot');
  const studio = createStudio(canvas, { fov: 20, reach: 4, environment: 0.85, key: 2.8 });
  const { scene, camera } = studio;

  mesh.position.y = -mesh.geometry.boundingBox.max.y / 2;
  const turn = new Group();
  const holder = new Group();
  turn.add(mesh);
  holder.add(turn);
  const under = new DirectionalLight('#fff1e2', 4.2);
  under.position.set(1, -6, 5);
  scene.add(holder, under);

  const now = { ...VIEWS.side };
  let target = { ...VIEWS.side };
  let view = 'side';
  let idle = 0;
  let time = 0;
  let distance = 10.4;
  const focus = new Vector3();
  const euler = new Euler();

  const goTo = (name) => {
    view = name;
    // Take the shorter way round after someone has spun the shoe
    const turns = Math.round((now.turn - VIEWS[name].turn) / FULL_TURN);
    target = { ...VIEWS[name], turn: VIEWS[name].turn + turns * FULL_TURN };
    idle = 0;
  };
  const settle = () => {
    if (!studio.isStill()) return;
    Object.assign(now, target);
    studio.draw();
  };

  const isHeld = onDrag(canvas, (dx, dy) => {
    target.turn += dx * 0.01;
    target.tip = clamp(target.tip + dy * 0.008, -1.4, 0.9);
    Object.assign(target, { zoom: 1, x: 0, y: 0 });
    idle = -5;
    settle();
  });

  studio.onFrame = (dt) => {
    time += dt;
    idle += dt;
    if (!isHeld() && idle > SECONDS_PER_VIEW) {
      goTo(ORDER[(ORDER.indexOf(view) + 1) % ORDER.length]);
      onChange?.(view);
    }
    const speed = isHeld() ? 14 : 2.6;
    for (const name of Object.keys(now)) now[name] = damp(now[name], target[name], speed, dt);

    holder.rotation.x = now.tip;
    turn.rotation.y = now.turn + (studio.isStill() ? 0 : Math.sin(time * 0.5) * 0.07);
    focus.set(now.x, now.y, 0);
    focus.applyEuler(euler.set(0, turn.rotation.y, 0)).applyEuler(euler.set(now.tip, 0, 0));
    camera.position.set(focus.x, focus.y, distance * now.zoom);
    camera.lookAt(focus.x, focus.y, 0);
  };
  studio.onResize = (width, height) => {
    distance = 10.4 / Math.min(1, width / height / 1.25);
  };

  studio.start();
  return {
    stop: studio.stop,
    show(name) {
      goTo(name);
      idle = -7;
      settle();
    },
  };
}
