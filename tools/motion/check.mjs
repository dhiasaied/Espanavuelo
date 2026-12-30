import { Body } from '../../src/hero/body.js'; import { solve } from '../../src/hero/acts.js'; import { gait } from '../../src/play/gait.js';
const B = new Body(), at = n => B.P(n).clone();
for (const cut of ['', 'm']) for (const v of [.6, 1, 1.4, 1.7, 2.3, 3.4, 4.5, 6.1, -.95]) {
  const drop = [], knee = []; for (let i = 0; i < 16; i++) { solve(B, gait({ cycle: i / 16, v, t: 1, cut })); drop.push(Math.round(B.drop * 1000)); const k = at('shinL'); knee.push(180 - Math.round(at('thighL').sub(k).angleTo(at('footL').sub(k)) * 57.3)); }
  console.log((cut || 'f') + ' ' + v, '| down', drop.slice(0, 8).join(' '), '| knee', knee.join(' '));
}
