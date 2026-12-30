import { L as LIGHT } from '../../light/chunks.js';
import { smooth } from '../track.js';

const FROM = .3, TO = .7;
/** The sky of the film goes over to rain at once, when the rain is half as strong as it gets, and then hangs the photograph of the rain far darker than the game does. For a shot with rain this hangs it as the game does and lets both photographs lie over each other in between (Sky.start). Gives back what undoes it. */
export function softRain({ day }) {
  const { sky } = day, { u } = sky, plain = day.set; let last = '';
  day.set = function (a, b, k, wet, sun) {
    if (wet <= FROM) { last = ''; return plain.call(this, a, b, k, wet, sun); } const now = JSON.stringify([a, b, k, wet, sun]); if (now === last) return; last = now;
    this.key = ''; plain.call(this, a, b, k, .501, sun); const pg = u.pg.value.clone(), eg = u.eg.value, wide = LIGHT.lSky.value.clone(), turn = sky.goal.T.az * Math.PI / 180;
    this.key = ''; plain.call(this, a, b, k, .5, sun); sky.put(sky.goal.T, wet); this.key = '';
    sky.wear('Q', this.tex.get('rain')); sky.turned({ turn, pg, eg }, 'Q'); u.over.value = smooth((wet - FROM) / (TO - FROM)); LIGHT.lSky.value.lerp(wide, u.over.value); sky.light(); this.expo = sky.exposure;
  };
  return () => { delete day.set; u.over.value = 0; day.key = ''; };
}
