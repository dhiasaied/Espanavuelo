const bottoms = {
  tailoring: { fit: .8, crease: 1, fab: 'wool' },
  slim: { fit: .55, jeans: 1, fab: 'denim' },
  cropped: { fit: 1.1, wide: .016, crop: .14, bunch: .3 },
  wide: { fit: 1.25, wide: .036, crop: .05, crease: 1 },
  walking: { short: .59, wide: .016, bunch: .3 },
  bermuda: { short: .87, fit: 1.05, wide: .012, crease: 1 },
  baggies: { short: 1.06, fit: 1.45, wide: .036, fab: 'denim', jeans: 1 },
  cargo: { wide: .018, cargo: 1, fit: 1.2, crop: .03 },
  work: { short: .96, fit: 1.2, wide: .02, cargo: 1, stripe: 1 },
  leggings: { fit: .14, hemW: .004, crop: .05, bunch: .06, fab: 'shell' },
  split: { short: .48, wide: .018, stripe: 1, bunch: .2, fab: 'shell' },
  tempo: { short: .69, fit: .2, stripe: 1, bunch: .05, fab: 'shell' },
  track: { crop: .22, fit: .42, hemW: .004, bunch: .08, fab: 'shell' },
  short: { short: .36, fit: .48, bunch: .08, fab: 'shell' },
};

const tops = {
  silk: { sleeve: .32, neck: 'v', vee: .14, fit: 1.1, fab: 'silk', hemAt: .11 },
  boxy: { sleeve: 1.04, fit: 1.55, nk: -.018, hemAt: .01, arm1: .021 },
  hoodie: { sleeve: 1.97, fit: 1.4, ribhem: 1, kangaroo: 1, fab: 'knit', hemAt: .03 },
  oxford: { sleeve: 1.87, shirt: 1, cuff: .012, fit: .96, hemAt: .1 },
  linen: { sleeve: 1.24, shirt: 1, fit: 1.35, cuff: .018, hemAt: .012 },
  camp: { sleeve: .78, shirt: 1, neck: 'v', vee: .12, fit: 1.25, hemAt: .04 },
  wind: { sleeve: 1.91, fit: 1.14, fab: 'shell', ribhem: 1, hemAt: .075 },
  pace: { sleeve: .52, fit: .62, fab: 'shell', hemAt: .085 },
  rash: { sleeve: 1.93, fit: .36, fab: 'shell', hemAt: .13 },
  surf: { sleeve: .61, fit: .46, fab: 'shell', hemAt: .1 },
};

const lengths = {
  silk: [.32, .58, .92, 1.45], boxy: [1.04, .63, .82, 1.34], hoodie: [1.97, .87, 1.13, 1.63],
  oxford: [1.87, .78, 1.17, 1.47], linen: [1.24, .69, .94, 1.83], camp: [.78, .54, .97, 1.32],
  wind: [1.91, .86, 1.18, 1.54], pace: [.52, .31, .75, 1.28], rash: [1.93, .95, 1.24, 1.57], surf: [.61, .36, .86, 1.15],
};
const shapes = {
  classic: {}, fitted: { waist: .009, hip: .01, chest: .011, arm1: .008 },
  relaxed: { chest: .029, waist: .032, arm1: .025, cuff: .019 },
  drop: { chest: .02, waist: .035, hip: .031, arm0: .023, arm1: .026, pad: .005 },
};
const hems = { standard: {}, cropped: { hemAt: .168, hem: .016 }, longline: { hemAt: -.035, hem: .03 } };
const legs = {
  straight: {}, tapered: { fit: .77, ease: .48, width: .014 },
  loose: { fit: 1.17, ease: 1.05, width: .033 }, skate: { fit: 1.32, ease: 1.28, width: .045 },
};
const rises = { natural: .035, low: .006, high: .077 };

function cuts() {
  const pieces = new Map();
  for (const [style, block] of Object.entries(tops)) {
    for (const [shape, shaping] of Object.entries(shapes)) {
      for (const [hem, edge] of Object.entries(hems)) {
        for (const sleeve of lengths[style]) {
          pieces.set(`${style}/${shape}/${hem}/${sleeve}`, { ...block, ...shaping, ...edge, sleeve });
        }
      }
    }
  }
  for (const [style, block] of Object.entries(bottoms)) {
    for (const [leg, form] of Object.entries(legs)) {
      for (const [waist, rise] of Object.entries(rises)) {
        const options = { ...block, rise };
        if (form.fit) {
          options.fit = (block.fit ?? 1) * form.fit;
          options.wide = (block.wide ?? .006) * form.ease;
          options.hemW = form.width;
        }
        const lengths = block.short ? [0, .1, .2, .3] : [0, .055, .105, .17];
        for (const change of lengths) {
          const length = block.short ? { short: block.short + change } : { crop: (block.crop ?? 0) + change };
          pieces.set(`${style}/${leg}/${waist}/${change}`, { ...options, ...length });
        }
      }
    }
  }
  return pieces;
}

export const patterns = cuts();

export function cut(name, part) {
  const [style, shape, length, size] = name.split('/');
  const block = part === 'top' ? tops[style] : bottoms[style];
  if (!block) return null;
  const standard = part === 'top' ? `classic/standard/${block.sleeve}` : 'straight/natural/0';
  const key = `${style}/${shape ? `${shape}/${length}/${size}` : standard}`;
  const options = patterns.get(key);
  if (!options) throw new Error(`Unknown garment cut ${key}`);
  return options;
}
