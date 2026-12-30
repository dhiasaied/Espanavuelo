/** The film of the port. eye and target are paths in world metres (x east, y up, z south), fov in degrees along the shot. */
export const SHOTS = [
  { name: 'arrival', hour: 'golden', seconds: 8, eye: [[1830, 135, 2950], [1650, 100, 2480], [1520, 80, 2050]], target: [[1500, 0, 2150], [1420, 0, 1650], [1310, 0, 1120]], fov: [50, 47] },
  { name: 'vela', hour: 'golden', seconds: 6, eye: [[1611.2, 2, 2270], [1597.7, 2.1, 2297], [1584.7, 2.2, 2323]], target: [[1540, 5, 2425], [1521, 6, 2462], [1503, 8, 2498]], fov: [58, 52] },
  { name: 'club', hour: 'noon', seconds: 6, eye: [[917, 1.8, 1010], [922, 2.6, 1019], [932, 5, 1032]], target: [[985, 5, 1080], [998, 7, 1092], [1012, 8, 1106]], fov: [56, 50] },
  { name: 'schooner', hour: 'golden', seconds: 6, eye: [[893, 2.2, 1150], [884, 3.2, 1166], [876, 4.6, 1184]], target: [[826, 11, 1184], [818, 13, 1190], [808, 15, 1196]], fov: [58, 54] },
  { name: 'flagship', hour: 'noon', seconds: 7, eye: [[1334, 2.2, 900], [1326, 3, 960], [1322, 4.2, 1030]], target: [[1246, 9, 1020], [1245, 10, 1036], [1246, 11, 1052]], fov: [50, 54] },
  { name: 'sterns', hour: 'golden', seconds: 7, eye: [[1436.6, 1.9, 1096], [1432.8, 1.9, 1114], [1429.5, 2, 1132]], target: [[1404, 6, 1168], [1398, 7, 1184], [1390, 7, 1200]], fov: [60, 54] },
  { name: 'palau', hour: 'golden', seconds: 6, eye: [[1226, 2, 852], [1240, 2.6, 826]], target: [[1322, 7, 690], [1326, 8, 688]], fov: [46, 40] },
  { name: 'blue', hour: 'night', seconds: 7, eye: [[1434.8, 1.9, 1105], [1431.6, 2, 1120], [1428.6, 2.1, 1135]], target: [[1396, 6, 1160], [1392, 6, 1176], [1384, 6, 1194]], fov: [62, 56] },
  { name: 'goodnight', hour: 'night', seconds: 7, eye: [[1290, 3, 1140], [1296, 9, 1165], [1304, 22, 1200]], target: [[1270, 8, 1020], [1270, 8, 980], [1275, 8, 930]], fov: [52, 50] },
];
