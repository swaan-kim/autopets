// Trial soft parts of the companion pet (#143): the ears, tuft and tail bend on a mesh, each
// pose with its own bones, and move to suit the clip that is playing.
// The maths has no DOM or clock, so the same input must always give the same picture.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { advanceSoft, boneWeight, deformSoftMesh, MAX_SOFT_ANGLE, MAX_SOFT_DROOP, nudgeSoft, PLAIN_SHEETS, restingSoft, SOFT_PART_NAMES, SOFT_RIGS, softChange, softLimit, softMeshFor, softRigFor, softTargets } from '../../apps/desktop/src/features/pets/petSoftBody.ts';
import { companionClips } from '../../apps/desktop/src/features/pets/companionMotion.ts';

const manifest = JSON.parse(readFileSync(new URL('../../apps/desktop/public/assets/companion-v1/manifest.json', import.meta.url), 'utf8'));
const rigs = Object.entries(SOFT_RIGS).flatMap(([sheet, cells]) => Object.entries(cells).map(([frame, rig]) => ({ sheet, frame: Number(frame), rig })));
const run = (state, input, seconds, frame = 1 / 60) => { let next = state; for (let t = 0; t < seconds - 1e-9; t += frame) next = advanceSoft(next, input, frame); return next; };
const moved = (mesh, out, x, y) => { const i = Math.round(y / 320 * mesh.size) * (mesh.size + 1) + Math.round(x / 320 * mesh.size); return Math.hypot(out[i * 2] - mesh.rest[i * 2], out[i * 2 + 1] - mesh.rest[i * 2 + 1]); };
const folded = (mesh, out) => {
  let count = 0;
  for (let i = 0; i < mesh.index.length; i += 3) {
    const [a, b, c] = [mesh.index[i], mesh.index[i + 1], mesh.index[i + 2]];
    const area = p => (p[b * 2] - p[a * 2]) * (p[c * 2 + 1] - p[a * 2 + 1]) - (p[c * 2] - p[a * 2]) * (p[b * 2 + 1] - p[a * 2 + 1]);
    if (Math.sign(area(out)) !== Math.sign(area(mesh.rest))) count++;
  }
  return count;
};
const bent = sign => ({ earL: sign * MAX_SOFT_ANGLE, earR: -sign * MAX_SOFT_ANGLE, tuft: sign * MAX_SOFT_ANGLE, tail: sign * MAX_SOFT_ANGLE });

test('every cell a clip shows either has bones or is left as drawn on purpose', () => {
  for (const { sheet, frame, rig } of rigs) {
    const item = manifest.sheets[sheet];
    assert.ok(item && frame < item.columns * item.rows, `${sheet} ${frame} exists`);
    for (const name of SOFT_PART_NAMES) for (const value of rig[name] ?? []) assert.ok(value >= 0 && value <= 320, `${sheet} ${frame} ${name} is inside the cell`);
  }
  for (const [name, clip] of Object.entries(companionClips)) {
    const plain = PLAIN_SHEETS.includes(clip.sheet);
    for (const [frame] of clip.frames) assert.equal(Boolean(softRigFor(clip.sheet, frame)), !plain, `${name}: ${clip.sheet} ${frame}`);
  }
  assert.deepEqual(Object.entries(companionClips).filter(([, clip]) => PLAIN_SHEETS.includes(clip.sheet)).map(([name]) => name), ['receive'], 'only the running clip stays plain');
  assert.equal(softRigFor('social', 1).tail[0] < 160, true, 'the mirrored tail has its own bone on the left');
});

test('a bone moves its own part and nothing else, in every pose', () => {
  for (const { sheet, frame, rig } of rigs) {
    const mesh = softMeshFor(rig), out = new Float32Array(mesh.rest.length), where = `${sheet} ${frame}`;
    assert.deepEqual([...deformSoftMesh(mesh, { earL: 0, earR: 0, tuft: 0, tail: 0 }, out)], [...mesh.rest], `${where}: no angle, no change`);
    for (const name of SOFT_PART_NAMES) {
      const bone = rig[name];
      assert.equal(boneWeight(bone, [20, 60], bone[0], bone[1]), 0, `${where} ${name}: attached at the pivot`);
      deformSoftMesh(mesh, { earL: 0, earR: 0, tuft: 0, tail: 0, [name]: name === 'earR' ? -MAX_SOFT_ANGLE : MAX_SOFT_ANGLE }, out);
      const reach = Math.hypot(bone[2] - bone[0], bone[3] - bone[1]);
      assert.ok(moved(mesh, out, bone[2], bone[3]) > reach * MAX_SOFT_ANGLE * 0.3, `${where} ${name}: the tip swings`);
      // The face (between the eyes and the mouth) and the paws on the floor never move.
      assert.equal(moved(mesh, out, rig.head[0], rig.head[1]), 0, `${where} ${name}: the face stays`);
      assert.equal(moved(mesh, out, 160, 300), 0, `${where} ${name}: the paws stay`);
      for (const [x, y] of rig.keep ?? []) assert.equal(moved(mesh, out, x, y), 0, `${where} ${name}: a raised paw stays`);
    }
  }
});

test('no pose folds its mesh at the limit, and ears never droop into a raised paw', () => {
  for (const { sheet, frame, rig } of rigs) {
    const mesh = softMeshFor(rig), out = new Float32Array(mesh.rest.length);
    for (const sign of [1, -1]) assert.equal(folded(mesh, deformSoftMesh(mesh, bent(sign), out)), 0, `${sheet} ${frame} ${sign > 0 ? 'ears up' : 'ears down'}`);
    if (rig.liftOnly) { assert.equal(softLimit(rig, 'earL', -MAX_SOFT_ANGLE), 0); assert.equal(softLimit(rig, 'earR', MAX_SOFT_ANGLE), -0); }
  }
  const sit = softRigFor('social', 0);
  assert.equal(softLimit(sit, 'earL', -1), -MAX_SOFT_DROOP); assert.equal(softLimit(sit, 'earR', 1), MAX_SOFT_DROOP);
  assert.equal(softLimit(sit, 'earL', 0.15), 0.15); assert.equal(softLimit(sit, 'tail', -0.2), -0.2, 'only ears are limited');
});

test('each clip moves the parts its own way, within the limit', () => {
  const clips = [...Object.keys(companionClips), 'still'];
  for (const clip of clips) for (let time = 0; time < 12; time += 0.05) for (const name of SOFT_PART_NAMES) assert.ok(Math.abs(softTargets(time, clip)[name]) <= MAX_SOFT_ANGLE + 1e-9, `${clip} ${name}`);
  const at = (clip, time = 0.3) => softTargets(time, clip);
  assert.ok(at('greet').earL > 0.05 && at('greet').earR < -0.05, 'a greeting perks both ears');
  assert.ok(at('petted').earL < 0 && at('petted').earR > 0, 'being petted flattens them');
  assert.ok(at('waiting').earR < -0.1 && Math.abs(at('waiting').earL) < 0.05, 'waiting cocks one ear');
  assert.ok(at('still').earL < 0 && at('still').tail < 0, 'trouble droops');
  assert.deepEqual(at('still', 1), at('still', 7), 'and does not sway');
  const swing = (clip, name) => { let low = Infinity, high = -Infinity; for (let time = 0; time < 6; time += 0.01) { const value = softTargets(time, clip)[name]; low = Math.min(low, value); high = Math.max(high, value); } return high - low; };
  assert.ok(swing('working', 'tail') > swing('blink', 'tail') && swing('complete', 'earL') > swing('blink', 'earL') * 4, 'working wags harder; finishing flaps the ears');
  assert.deepEqual(softTargets(1, 'no-such-clip'), softTargets(1, 'blink'), 'an unknown clip rests like the idle blink');
});

test('loose parts lag behind a carried body, stay bounded and settle', () => {
  const idle = { drag: { x: 0, y: 0 }, clip: 'blink' };
  const pushed = advanceSoft(restingSoft(), { drag: { x: 900, y: 0 }, clip: 'held' }, 1 / 60);
  assert.ok(pushed.speed.earL > 0.5 && pushed.speed.earR > 0.5 && pushed.speed.tail > 0.5, 'a sudden move pushes every loose part');
  assert.ok(softChange(run(pushed, { drag: { x: 900, y: 0 }, clip: 'held' }, 0.2).angle, restingSoft().angle) > 0.02, 'the parts visibly lag');
  let wild = restingSoft();
  for (let i = 0; i < 240; i++) { wild = advanceSoft(wild, { drag: { x: i % 2 ? 5000 : -5000, y: i % 3 ? 4000 : -4000 }, clip: 'complete' }, 1 / 60); for (const name of SOFT_PART_NAMES) assert.ok(Math.abs(wild.angle[name]) <= MAX_SOFT_ANGLE && Number.isFinite(wild.speed[name])); }
  const settled = run(wild, idle, 4);
  for (const name of SOFT_PART_NAMES) assert.ok(Math.abs(settled.angle[name]) < 0.15, `${name} settles near its gentle idle sway`);
  // In trouble the parts come to rest, so the picture stops changing and nothing needs drawing.
  const a = run(nudgeSoft(restingSoft(), 1), { drag: { x: 0, y: 0 }, clip: 'still' }, 6), b = run(a, { drag: { x: 0, y: 0 }, clip: 'still' }, 1);
  assert.ok(softChange(a.angle, b.angle) < 1e-4);
  // Frame rate does not change where the parts end up.
  const fast = run(nudgeSoft(restingSoft()), idle, 1, 1 / 60), slow = run(nudgeSoft(restingSoft()), idle, 1, 1 / 30);
  assert.ok(softChange(fast.angle, slow.angle) < 0.01);
});
