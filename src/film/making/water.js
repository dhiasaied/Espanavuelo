import { MIRROR } from '../../road/reflection.js';
import { lift, lower } from '../../land.js';

/** Draws the mirror picture of the largest water in sight, as the game does before each of its own pictures (src/road/reflection.js). The game asks the graphics card some pictures later whether the water was seen at all; the film, whose pictures must not hang on what was drawn before them, takes it that it was. town: 1 mirrors everything, 0 only the sky. */
export function mirrorWater(L, town) {
  const W = L.waterMirror, { eye, waters } = W, at = MIRROR.uMir.value; at.y = 0;
  W.open = () => true; for (const m of waters) m.userData.drawn ??= 0;
  W.on = true; const ready = W.fit(); W.on = false; if (!ready) return;
  if (town < .5) W.present = () => L.scene.children.filter(o => o === L.sky.dome || o.isLight);
  const h = lift(eye);
  try { W.sheet = W.largest(); if (!W.sheet) return; W.wait = 0; W.draw(W.sheet.y); at.set(W.sheet.y, 1); } finally { lower(eye, h); delete W.present; }
}
