// Office three of three in the shot `offices`: Perk. The camera, the man and his place are those of OFFICE; only the room and its people are named here.
import { OFFICE } from './office_same.js';
export default OFFICE('perk', {
  sign: { at: [-0.3, 1.72, -4.02] },
  look: { window: 'tall', props: ['plant_wall', 'lockers', 'phone_booth'] },
  people: [
    { cast: 'm05', at: [-.44, -.96], yaw: 172, look: [[0, [-.4, .8, -.3]], [1.34, 'him']], mood: [[-1, 'thinking'], [1.38, 'smile', .8]], arms: [[-9, 'chin', 'R'], [-9, 'desk', 'L']] },
    { cast: 'f11', at: [.40, -.96], yaw: 188, look: [[0, [.5, .8, -.3]], [1.46, 'him']], mood: [[-1, 'reading'], [1.5, 'surprise', .8]], arms: [[-9, 'pen', 'R']] }],
});
