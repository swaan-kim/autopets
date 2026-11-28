// Trial soft parts of the companion pet: the ears, tuft and tail bend on a mesh.
// The maths has no DOM or clock, so the same input must always give the same picture.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { advanceSoft, createSoftMesh, deformSoftMesh, MAX_SOFT_ANGLE, nudgeSoft, partWeight, restingSoft, SOFT_PARTS, SOFT_PART_NAMES, softCells, softPartsFor } from '../../apps/desktop/src/features/pets/petSoftBody.ts';

const manifest = JSON.parse(readFileSync(new URL('../../apps/desktop/public/assets/companion-v1/manifest.json', import.meta.url), 'utf8'));
const mesh = createSoftMesh();
const at = (x, y) => Math.round(y / 320 * mesh.size) * (mesh.size + 1) + Math.round(x / 320 * mesh.size);
const run = (state, input, seconds, frame = 1 / 60) => { let next = state; for (let t = 0; t < seconds - 1e-9; t += frame) next = advanceSoft(next, input, frame); return next; };

test('only cells that exist are rigged, and a part is attached at its pivot', () => {
  for (const [sheet, cells] of Object.entries(softCells)) {
    const item = manifest.sheets[sheet];
    assert.ok(item, `${sheet} is a companion sheet`);
    for (const [frame, parts] of Object.entries(cells)) {
      assert.ok(Number(frame) < item.columns * item.rows, `${sheet} ${frame} exists`);
      assert.ok(parts.length && parts.every(name => SOFT_PART_NAMES.includes(name)));
    }
  }
  assert.equal(softPartsFor('social', 10), undefined, 'paws beside the ears: drawn as before');
  assert.equal(softPartsFor('arrival', 0), undefined);
  assert.equal(softPartsFor('social', 1).includes('tail'), false, 'the mirrored tail is left alone');
  for (const part of Object.values(SOFT_PARTS)) {
    assert.equal(partWeight(part, ...part.pivot), 0, 'nothing moves at the pivot');
    assert.ok(partWeight(part, ...part.tip) > 0.95, 'the tip follows the bone fully');
  }
});

test('bending moves the part and nothing else', () => {
  const out = new Float32Array(mesh.rest.length);
  const still = { earL: 0, earR: 0, tuft: 0, tail: 0 };
  assert.deepEqual([...deformSoftMesh(mesh, still, SOFT_PART_NAMES, out)], [...mesh.rest], 'no angle, no change');
  deformSoftMesh(mesh, { ...still, earL: MAX_SOFT_ANGLE }, SOFT_PART_NAMES, out);
  const moved = index => Math.hypot(out[index * 2] - mesh.rest[index * 2], out[index * 2 + 1] - mesh.rest[index * 2 + 1]);
  assert.ok(moved(at(44, 150)) > 10, 'the left ear tip swings');
  for (const [x, y, what] of [[160, 150, 'face'], [118, 150, 'left cheek'], [160, 250, 'body'], [278, 150, 'right ear'], [250, 226, 'tail']]) assert.equal(moved(at(x, y)), 0, `${what} stays`);
  // A part the cell does not rig is left as drawn even if it has an angle.
  deformSoftMesh(mesh, { ...still, tail: MAX_SOFT_ANGLE }, ['earL', 'earR', 'tuft'], out);
  assert.equal(moved(at(250, 226)), 0);
  // No triangle flips at the largest bend, so the mesh never shows through the artwork.
  deformSoftMesh(mesh, { earL: MAX_SOFT_ANGLE, earR: -MAX_SOFT_ANGLE, tuft: MAX_SOFT_ANGLE, tail: MAX_SOFT_ANGLE }, SOFT_PART_NAMES, out);
  let flipped = 0;
  for (let i = 0; i < mesh.index.length; i += 3) {
    const [a, b, c] = [mesh.index[i], mesh.index[i + 1], mesh.index[i + 2]];
    const area = (p, n) => (p[b * 2] - p[a * 2]) * (p[n * 2 + 1] - p[a * 2 + 1]) - (p[n * 2] - p[a * 2]) * (p[b * 2 + 1] - p[a * 2 + 1]);
    if (Math.sign(area(out, c)) !== Math.sign(area(mesh.rest, c))) flipped++;
  }
  assert.equal(flipped, 0);
});

test('loose parts lag behind a carried body, stay bounded and settle', () => {
  const idle = { drag: { x: 0, y: 0 }, mood: 'idle' };
  const pushed = advanceSoft(restingSoft(), { drag: { x: 900, y: 0 }, mood: 'idle' }, 1 / 60);
  assert.ok(pushed.speed.earL > 0.5 && pushed.speed.earR > 0.5 && pushed.speed.tail > 0.5, 'a sudden move pushes every loose part');
  const swung = run(pushed, { drag: { x: 900, y: 0 }, mood: 'idle' }, 0.2);
  assert.ok(Math.abs(swung.angle.earL) > 0.02, 'the ear visibly lags');
  let wild = restingSoft();
  for (let i = 0; i < 240; i++) { wild = advanceSoft(wild, { drag: { x: i % 2 ? 5000 : -5000, y: i % 3 ? 4000 : -4000 }, mood: 'working' }, 1 / 60); for (const name of SOFT_PART_NAMES) assert.ok(Math.abs(wild.angle[name]) <= MAX_SOFT_ANGLE && Number.isFinite(wild.speed[name])); }
  const settled = run(wild, idle, 4);
  for (const name of SOFT_PART_NAMES) assert.ok(Math.abs(settled.angle[name]) < 0.15, `${name} settles near its gentle idle sway`);
  const frozen = run(nudgeSoft(restingSoft(), 1), { drag: { x: 0, y: 0 }, mood: 'still' }, 5);
  for (const name of SOFT_PART_NAMES) assert.ok(Math.abs(frozen.angle[name]) < 1e-3 && Math.abs(frozen.speed[name]) < 1e-3, 'a pet in trouble does not sway');
  // Frame rate does not change where the parts end up.
  const a = run(nudgeSoft(restingSoft()), idle, 1, 1 / 60), b = run(nudgeSoft(restingSoft()), idle, 1, 1 / 30);
  for (const name of SOFT_PART_NAMES) assert.ok(Math.abs(a.angle[name] - b.angle[name]) < 0.01);
  assert.ok(run(restingSoft(), { drag: { x: 0, y: 0 }, mood: 'working' }, 0.5).angle.tail !== run(restingSoft(), idle, 0.5).angle.tail, 'the tail wags differently while working');
});
