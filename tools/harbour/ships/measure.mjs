import { Box3, Vector3 } from 'three';

globalThis.self = globalThis;
const { catalogue } = await import('../../../src/harbour/ships/index.js');

function measure(model, far) {
  const start = performance.now(), root = model.build(far);
  let triangles = 0, calls = 0;
  root.traverse(mesh => {
    if (!mesh.isMesh) return;
    calls++;
    triangles += (mesh.geometry.index ?? mesh.geometry.attributes.position).count * (mesh.count ?? 1) / 3;
  });
  const bounds = new Box3().setFromObject(root, true);
  const size = bounds.getSize(new Vector3());
  return { triangles, calls, ms: Math.round(performance.now() - start), dimensions: [size.z, size.x, bounds.max.y].map(x => x.toFixed(1)).join('×') };
}

for (const [id, model] of Object.entries(catalogue)) {
  const near = measure(model, false), far = measure(model, true);
  console.log(id, near.dimensions, near.triangles, far.triangles, `${(100 * far.triangles / near.triangles).toFixed(1)}%`, `${near.calls}/${far.calls} calls`, `${near.ms}/${far.ms} ms`);
}
