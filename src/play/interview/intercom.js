import { Group } from 'three';
import { fikaBell } from '../../norrsken/entrance.js';
import { panel } from './bell-panel.js';

/** Both panels share the company order. Each has its own moving keys and lights. */
export async function intercom(doors, streets) {
  const mid = doors[Math.floor(doors.length / 2)];
  const labels = await Promise.all(doors.map(async d => {
    const logo = new Image();
    if (d.c.logo) {
      logo.src = `./data/logos/${d.c.logo}`;
      await logo.decode().catch(() => {});
    }
    return { id: d.id, draw(g, w, h) {
      const cx = w / 2, cy = h / 2;
      g.textBaseline = 'middle';
      g.fillStyle = '#171d1d';
      if (logo.naturalWidth) {
        const k = .32 * h / Math.max(logo.width, logo.height);
        g.drawImage(logo, cx - .32 * h - logo.width * k / 2, .30 * h - logo.height * k / 2, logo.width * k, logo.height * k);
      }
      g.textAlign = 'center';
      g.font = `700 ${h * .24}px Cabin, sans-serif`;
      g.fillText(`P${d.level}`, cx + .12 * h, cy - .19 * h);
      g.font = `700 ${h * .35}px 'Archivo Narrow', sans-serif`;
      g.fillText(d.name, cx, cy + .19 * h, .79 * w);
    } };
  }));
  const city = await panel(labels, mid.id, { columns: labels.length, words: 'NORRSKEN HOUSE' });
  const beach = await panel(labels, mid.id, { columns: 2, words: '' });
  const g = city.group;
  g.scale.set(7.7, 6.55, 3);
  g.rotation.y = Math.atan2(mid.nx, mid.nz);
  const first = doors[0], last = doors.at(-1);
  g.position.set((first.wx + last.wx) / 2 + mid.nz * .62, streets.height(mid.x, mid.z) + 1.22, (first.wz + last.wz) / 2 - mid.nx * .62);
  beach.group.scale.set(5.3, 5.3, 2.5);
  beach.group.rotation.y = -fikaBell.yaw;
  beach.group.position.set(fikaBell.wx, streets.height(fikaBell.x, fikaBell.z) + 1.38, fikaBell.wz);
  const group = new Group(), timers = new Map();
  group.add(city.group, beach.group);
  group.updateMatrixWorld(true);
  return {
    group,
    press(id, atBeach) {
      const bank = atBeach ? beach : city, key = `${bank.group.id}:${id}`;
      clearTimeout(timers.get(key));
      bank.press(1, id);
      bank.light('ring', id);
      timers.set(key, setTimeout(() => { bank.press(0, id); bank.light('on', id); timers.delete(key); }, 800));
    },
    dispose() {
      for (const timer of timers.values()) clearTimeout(timer);
      group.removeFromParent();
      city.dispose();
      beach.dispose();
    },
  };
}
