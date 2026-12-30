// Office two of three in the shot `offices`: Factorial. The camera, the man and his place are those of OFFICE; only the room and its people are named here.
import { OFFICE } from './office_same.js';
export default OFFICE('factorial', {
  sign: { at: [-0.3, 1.72, -4.36] },
  look: { wall: { kind: 'colour', color: '#8e2233' }, props: ['sofa', 'phone_booth'] },
  people: [
    { cast: 'f08', at: [-.44, -.96], yaw: 172, look: [[0, [-.4, .8, -.3]], [.74, 'him']], mood: [[-1, 'reading'], [.78, 'smile']], arms: [[-9, 'desk', 'L'], [.6, 'open', 'R']] },
    { cast: 'm07', at: [.40, -.96], yaw: 188, look: [[0, [.5, .8, -.3]], [.86, 'bird']], mood: [[-1, 'reading'], [.90, 'surprise']], arms: [[-9, 'desk']] }],
});
