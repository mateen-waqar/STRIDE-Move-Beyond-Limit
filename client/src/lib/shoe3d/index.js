import { createHeroScene } from './heroScene.js';
import { createInspectScene } from './inspectScene.js';
import { createLineScene } from './lineScene.js';

export const SCENES = {
  hero: createHeroScene,
  line: createLineScene,
  inspect: createInspectScene,
};
