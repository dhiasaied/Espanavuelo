/** Seconds of a beat of the music, 32 pictures at 60 a second, and how many beats a shot lasts. Every cut falls on a beat. */
export const BEAT = 8 / 15;
/** The closing card stands for the last seconds of the film. Before that it comes in over `fade` seconds. */
export const CARD = { seconds: 8 * BEAT, fade: .6 };
const shot = (name, hour, beats, eye, target, fov, more) => ({ name, hour, beats, seconds: beats * BEAT, from: 0, eye, target, fov, ...more });

/**
 * The film of Barcelona's sea: a day from the beaches to the harbour, after a first look at the evening.
 * eye and target are ways in world metres (x east, y up, z south), fov in degrees along the shot. blend: seconds in which a shot comes in over the one before.
 * length: seconds to film, if that is more than the film shows; from: the second of them at which the shot starts in the film.
 * sails: ways of sailing boats. vendors: who walks where on the sand and when they call, [second, seconds]. clock: where the waves stand.
 */
const CUT = [
  shot('open', 'golden', 6, [[2430, 6, 1905], [2404, 7, 1886]], [[1500, 40, 1755], [1500, 38, 1735]], [44, 43], { length: 6.6, from: 2.9, sails: [{ way: [[2284.5, 1864], [2301, 1736]], v: 3.4 }] }),
  shot('arrival', 'noon', 6, [[1775, 74, 2440], [1690, 64, 2295]], [[1300, 0, 1580], [1255, 0, 1430]], [52, 51], { blend: .5, length: 4.8, from: 1.6 }),
  shot('surf', 'morning', 4, [[1702, .45, 1454], [1704.6, .5, 1444.5]], [[1738, -1.5, 1340], [1741, -1.5, 1335]], [46], { clock: 300.6 }),
  shot('towels', 'noon', 4, [[1904, 39, 1006], [1910.5, 37, 978]], [[1902.5, 0, 996], [1909, 0, 968]], [54]),
  shot('beer', 'noon', 6, [[2003.2, 1.5, 746.6], [2000.6, 1.62, 747.6]], [[2014, 2.7, 650], [2013, 2.9, 650]], [48], { vendors: [{ role: 'beer', beat: [[1997.7, 735.6], [2000, 743.6]], calls: [[.35, 2.1]] }] }),
  shot('breakers', 'noon', 4, [[3141, 2.7, -771], [3126, 2.2, -749]], [[2700, -16, -380], [2620, -14, -230]], [42], { clock: 315.9 }),
  shot('bogatell', 'noon', 4, [[3004, 25, -551], [3040, 27, -607]], [[3103, 0, -729], [3147, 0, -794]], [52]),
  shot('food', 'noon', 6, [[2128.6, 1.5, 450.2], [2125.6, 1.62, 448.2]], [[2175, 4.5, 388], [2174, 4.5, 387]], [47], { vendors: [{ role: 'food', beat: [[2135.2, 438.7], [2129.2, 443.9]], calls: [[.35, 2.5]] }] }),
  shot('flagship', 'noon', 4, [[1327, 2.6, 962], [1322, 3.6, 1016]], [[1246, 10, 1032], [1246, 11, 1046]], [52, 53], { length: 4.1, from: .5 }),
  shot('schooner', 'golden', 4, [[891, 2.4, 1153], [878, 4.2, 1180]], [[825, 11.5, 1185], [810, 14.5, 1195]], [57, 54], { blend: .4, length: 4.8, from: 2.6 }),
  shot('palau', 'golden', 4, [[1205, 1.6, 876], [1240, 5, 812]], [[1320, 7, 690], [1324, 8, 688.6]], [45, 43]),
  shot('sterns', 'blue', 4, [[1434.4, 1.8, 1097], [1431.6, 1.85, 1109.5]], [[1403, 6, 1168], [1397, 6.6, 1180]], [60, 58], { blend: .5, length: 3.6, from: 1.3 }),
  shot('goodnight', 'blue', 12, [[1756, 4.5, 1794], [1742, 4.6, 1779], [1730, 5, 1766]], [[1580, 30, 2020], [1564, 50, 2004], [1546, 78, 1961]], [54], { settle: .6, length: 8.4, from: 2 }),
];

/** shown: seconds that are needed of a shot. A shot that the next one comes in over is needed until that one stands alone. */
export const SHOTS = CUT.map((one, i) => {
  const shown = one.seconds + (CUT[i + 1]?.blend ?? 0), length = one.length ?? one.from + shown;
  if (one.from + shown > length + 1e-6) throw new Error(`${one.name}: the film shows ${shown} s from second ${one.from}, but only ${length} s are filmed`);
  return { ...one, shown, length };
});
