// Soft parts for the companion pet (trial): the ears, the tuft and the tail are bent on a
// mesh, so they trail behind the body, settle on their own and move to suit each clip.
// Pure maths, no DOM or clock: the same input replays identically in tests.
//
// Coordinates are pixels of one 320px cell of the companion sheets. Every pose is drawn a
// little differently, so each cell has its own bones, placed by eye on a coordinate grid.

export type SoftPartName = 'earL' | 'earR' | 'tuft' | 'tail';
export const SOFT_PART_NAMES: SoftPartName[] = ['earL', 'earR', 'tuft', 'tail'];
/** A bone: where the part is attached, and where it ends. */
export type SoftBone = [pivotX: number, pivotY: number, tipX: number, tipY: number];
export interface SoftRig {
  /** The head as an ellipse [x, y, rx, ry]: the cheeks inside it never follow an ear. */
  head: [number, number, number, number];
  earL?: SoftBone; earR?: SoftBone; tuft?: SoftBone; tail?: SoftBone;
  /** Things drawn beside a part that must stay put (a raised paw): circles [x, y, r]. */
  keep?: [number, number, number][];
  /** A paw is drawn right under an ear: the ears may lift but never droop into it. */
  liftOnly?: boolean;
}

const SIT: SoftRig = { head: [160, 138, 92, 85], earL: [100, 70, 42, 152], earR: [222, 70, 290, 150], tuft: [160, 48, 155, 16], tail: [232, 255, 262, 212] };
/** Cells with bones. A cell that is not listed is drawn exactly as before. */
export const SOFT_RIGS: Record<string, Record<number, SoftRig>> = {
  social: {
    0: SIT, 2: SIT, 3: SIT, 4: SIT, 7: SIT, 8: SIT, 11: SIT,
    // The same pose with the tail drawn on the other side.
    1: { head: [165, 138, 92, 85], earL: [105, 70, 32, 150], earR: [228, 70, 300, 150], tuft: [165, 48, 160, 16], tail: [88, 255, 62, 218] },
    5: { head: [152, 138, 92, 85], earL: [92, 70, 30, 150], earR: [215, 70, 288, 145], tuft: [152, 48, 148, 18], tail: [232, 255, 258, 218] },
    6: { head: [158, 138, 92, 85], earL: [95, 70, 30, 150], earR: [222, 70, 290, 140], tuft: [150, 48, 148, 18], tail: [232, 255, 258, 222], keep: [[250, 170, 32]], liftOnly: true },
    9: { head: [150, 138, 90, 85], earL: [105, 68, 35, 140], earR: [218, 68, 292, 135], tuft: [140, 48, 138, 22], tail: [230, 252, 252, 220], keep: [[72, 172, 32], [252, 168, 32]], liftOnly: true },
    10: { head: [165, 110, 88, 80], earL: [118, 52, 30, 75], earR: [215, 58, 298, 90], tuft: [165, 35, 165, 8], tail: [225, 250, 250, 220], keep: [[62, 115, 30], [258, 120, 30]], liftOnly: true },
  },
  paws: {
    0: { head: [160, 148, 85, 72], earL: [100, 85, 45, 150], earR: [215, 85, 280, 148], tuft: [148, 68, 148, 48], tail: [222, 250, 245, 228] },
    1: { head: [162, 148, 85, 72], earL: [105, 85, 45, 148], earR: [218, 85, 285, 148], tuft: [150, 66, 150, 48], tail: [222, 250, 245, 232] },
    2: { head: [163, 148, 85, 72], earL: [105, 85, 45, 150], earR: [218, 85, 288, 148], tuft: [150, 66, 150, 48], tail: [228, 250, 250, 235] },
    3: { head: [160, 142, 80, 70], earL: [105, 82, 30, 118], earR: [212, 82, 292, 120], tuft: [150, 62, 150, 48], tail: [228, 250, 248, 235], keep: [[72, 160, 30], [250, 158, 30]], liftOnly: true },
    4: { head: [160, 145, 85, 72], earL: [100, 85, 45, 148], earR: [215, 85, 282, 148], tuft: [148, 66, 145, 50], tail: [228, 252, 254, 240], keep: [[90, 200, 28], [232, 198, 28]], liftOnly: true },
    5: { head: [162, 148, 85, 72], earL: [105, 85, 50, 150], earR: [215, 85, 285, 148], tuft: [150, 62, 150, 48], tail: [232, 245, 250, 232], keep: [[250, 182, 32]], liftOnly: true },
  },
  notes: {
    0: { head: [160, 138, 82, 72], earL: [105, 78, 45, 150], earR: [215, 78, 282, 148], tuft: [150, 62, 148, 38], tail: [228, 248, 255, 232] },
    1: { head: [162, 150, 82, 75], earL: [100, 82, 45, 165], earR: [205, 62, 270, 125], tuft: [135, 62, 130, 42], tail: [228, 248, 255, 232] },
    2: { head: [152, 130, 82, 75], earL: [100, 65, 50, 125], earR: [212, 72, 290, 150], tuft: [150, 50, 150, 28], tail: [238, 245, 258, 230], keep: [[120, 185, 32]] },
    3: { head: [158, 145, 82, 72], earL: [100, 78, 42, 150], earR: [212, 72, 290, 148], tuft: [140, 55, 138, 35], tail: [232, 248, 255, 235] },
    4: { head: [160, 140, 82, 72], earL: [105, 72, 42, 145], earR: [215, 72, 290, 145], tuft: [148, 55, 145, 30], tail: [232, 245, 255, 228] },
    5: { head: [160, 140, 82, 72], earL: [105, 72, 42, 145], earR: [215, 72, 290, 145], tuft: [148, 55, 145, 30], tail: [232, 245, 255, 228] },
    6: { head: [160, 140, 82, 72], earL: [105, 72, 42, 145], earR: [215, 72, 290, 145], tuft: [148, 55, 145, 30], tail: [232, 245, 255, 228] },
    7: { head: [160, 138, 82, 72], earL: [102, 72, 42, 145], earR: [218, 70, 290, 140], tuft: [148, 52, 145, 28], tail: [232, 245, 255, 228] },
  },
};
/** Sheets left as drawn on purpose: the running pose is a side view whose ears are already drawn flying. */
export const PLAIN_SHEETS = ['arrival'];
export const softRigFor = (sheet: string, frame: number): SoftRig | undefined => SOFT_RIGS[sheet]?.[frame];

const smooth = (from: number, to: number, value: number) => { const t = Math.min(1, Math.max(0, (value - from) / (to - from))); return t * t * (3 - 2 * t); };
// How far around a bone the artwork follows it: fully within `near`, not at all beyond `far`.
const REACH: Record<SoftPartName, [near: number, far: number]> = { earL: [22, 80], earR: [22, 80], tuft: [22, 44], tail: [14, 56] };
/** How much a point follows a bone: nothing at the pivot (so the part stays attached), all of it toward the tip. */
export function boneWeight(bone: SoftBone, [near, far]: [number, number], x: number, y: number) {
  const [px, py, tx, ty] = bone, dx = tx - px, dy = ty - py;
  const along = Math.min(1.25, Math.max(0, ((x - px) * dx + (y - py) * dy) / (dx * dx + dy * dy)));
  const distance = Math.hypot(x - (px + dx * along), y - (py + dy * along));
  return smooth(far, near, distance) * smooth(0.02, 0.6, along);
}
/** 0 inside the head, 1 well outside it. The ears start where the head ends, so the cheeks never tear. */
const outsideHead = ([hx, hy, rx, ry]: SoftRig['head'], x: number, y: number) => smooth(0.86, 1.3, Math.hypot((x - hx) / rx, (y - hy) / ry));
const outsideKept = (keep: SoftRig['keep'], x: number, y: number) => (keep ?? []).reduce((factor, [kx, ky, r]) => factor * smooth(r, r + 22, Math.hypot(x - kx, y - ky)), 1);

export interface SoftMesh { size: number; rest: Float32Array; weights: Partial<Record<SoftPartName, Float32Array>>; index: Uint16Array; rig: SoftRig }
const grid = (size: number) => {
  const rest = new Float32Array((size + 1) * (size + 1) * 2), index = new Uint16Array(size * size * 6);
  for (let j = 0, i = 0; j <= size; j++) for (let k = 0; k <= size; k++, i++) { rest[i * 2] = k / size * 320; rest[i * 2 + 1] = j / size * 320; }
  for (let j = 0, n = 0; j < size; j++) for (let k = 0; k < size; k++) { const a = j * (size + 1) + k, b = a + 1, c = a + size + 1; index.set([a, b, c, b, c + 1, c], n); n += 6; }
  return { rest, index };
};
export const SOFT_GRID = 24;
const shared = grid(SOFT_GRID);
export function createSoftMesh(rig: SoftRig): SoftMesh {
  const weights: SoftMesh['weights'] = {};
  for (const name of SOFT_PART_NAMES) {
    const bone = rig[name];
    if (!bone) continue;
    const weight = weights[name] = new Float32Array(shared.rest.length / 2), ear = name === 'earL' || name === 'earR';
    for (let i = 0; i < weight.length; i++) {
      const x = shared.rest[i * 2], y = shared.rest[i * 2 + 1];
      // An ear belongs to its own side of the head; the head and anything kept stay still.
      if (name === 'earL' && x > rig.head[0] - 10 || name === 'earR' && x < rig.head[0] + 10) continue;
      const value = boneWeight(bone, REACH[name], x, y) * outsideKept(rig.keep, x, y) * (ear ? outsideHead(rig.head, x, y) : 1);
      if (value > 1e-4) weight[i] = value;
    }
  }
  return { size: SOFT_GRID, rest: shared.rest, weights, index: shared.index, rig };
}
const meshes = new Map<SoftRig, SoftMesh>();
export const softMeshFor = (rig: SoftRig) => meshes.get(rig) ?? (meshes.set(rig, createSoftMesh(rig)), meshes.get(rig)!);

/** An ear droops less than it lifts (it would press into the cheek), and not at all over a raised paw. */
export const MAX_SOFT_DROOP = 0.12;
export function softLimit(rig: SoftRig, name: SoftPartName, angle: number) {
  if (name !== 'earL' && name !== 'earR') return angle;
  const lift = Math.max(rig.liftOnly ? 0 : -MAX_SOFT_DROOP, name === 'earL' ? angle : -angle);
  return name === 'earL' ? lift : -lift;
}
/** Writes the bent positions. `angles` are radians per part; a part the pose has no bone for stays as drawn. */
export function deformSoftMesh(mesh: SoftMesh, angles: Record<SoftPartName, number>, out: Float32Array) {
  out.set(mesh.rest);
  for (const name of SOFT_PART_NAMES) {
    const angle = softLimit(mesh.rig, name, angles[name]), weight = mesh.weights[name], bone = mesh.rig[name];
    if (!angle || !weight || !bone) continue;
    const [px, py] = bone, cos = Math.cos(angle), sin = Math.sin(angle);
    for (let i = 0; i < weight.length; i++) {
      const w = weight[i];
      if (!w) continue;
      const x = out[i * 2] - px, y = out[i * 2 + 1] - py;
      out[i * 2] += (px + cos * x - sin * y - out[i * 2]) * w;
      out[i * 2 + 1] += (py + sin * x + cos * y - out[i * 2 + 1]) * w;
    }
  }
  return out;
}

// ---- motion: each part is a damped spring that chases the clip's target and is pushed by the body ----
export interface SoftState { angle: Record<SoftPartName, number>; speed: Record<SoftPartName, number>; drag: { x: number; y: number }; time: number }
const zero = (): Record<SoftPartName, number> => ({ earL: 0, earR: 0, tuft: 0, tail: 0 });
export const restingSoft = (): SoftState => ({ angle: zero(), speed: zero(), drag: { x: 0, y: 0 }, time: 0 });
export interface SoftInput { /** Body drag velocity in CSS px per second (0 when not carried). */ drag: { x: number; y: number }; /** The clip the pet is playing (CompanionPet's `data-clip`). */ clip: string }
const SPRINGS: Record<SoftPartName, [number, number]> = { earL: [46, 5.5], earR: [46, 5.5], tuft: [60, 6], tail: [70, 6.5] };
/** Never bend further than the mesh can take without folding over itself (checked for every pose in the tests). */
export const MAX_SOFT_ANGLE = 0.2;
const STEP = 1 / 120;

// A positive ear angle lifts the left ear out and up; the right ear mirrors it, so `ears(a)` raises both.
const ears = (amount: number) => ({ earL: amount, earR: -amount });
/** Where each part wants to be for a clip. Unknown clips rest like the idle blink. */
export function softTargets(time: number, clip: string): Record<SoftPartName, number> {
  const s = Math.sin;
  switch (clip) {
    case 'greet': return { ...ears(0.1 + 0.04 * s(time * 12)), tuft: 0.08 * s(time * 10), tail: 0.18 * s(time * 13) };
    case 'stretch': return { ...ears(0.15), tuft: -0.1, tail: -0.12 + 0.03 * s(time * 3) };
    case 'petted': return { ...ears(-0.12), tuft: -0.04, tail: 0.2 * s(time * 14) };
    // Carried: everything hangs and sways slowly; the drag pushes it around (see advanceSoft).
    case 'held': return { ...ears(-0.08 + 0.03 * s(time * 2)), tuft: 0.05 * s(time * 2), tail: -0.12 + 0.04 * s(time * 2.2) };
    case 'planning': return { earL: 0.01 * s(time * 1.1), earR: -0.1 * Math.max(0, s(time * 0.8)) ** 8, tuft: 0.06, tail: 0.06 * s(time * 1.5) };
    case 'waiting': return { earL: 0.02, earR: -0.14, tuft: 0.02 * s(time * 1.2), tail: 0.12 * s(time * 3.4) ** 3 };
    case 'working': return { earL: 0.03 * s(time * 10.4), earR: 0.03 * s(time * 10.4 + 0.6), tuft: 0.04 * s(time * 10.4), tail: 0.2 * s(time * 9) };
    case 'complete': return { ...ears(0.15 * Math.abs(s(time * 7))), tuft: 0.1 * s(time * 14), tail: 0.2 * s(time * 15) };
    // Trouble (the still pose): everything droops and nothing sways.
    case 'still': return { ...ears(-0.1), tuft: -0.08, tail: -0.15 };
    default: return { ...ears(0.012 * s(time * 1.7 + 1)), tuft: 0.03 * s(time * 1.3), tail: 0.1 * s(time * 2.3) };
  }
}

export function advanceSoft(state: SoftState, input: SoftInput, seconds: number): SoftState {
  const next: SoftState = { angle: { ...state.angle }, speed: { ...state.speed }, drag: { ...input.drag }, time: state.time };
  const total = Math.min(0.1, Math.max(0, seconds));
  // A change of the body's speed pushes the loose parts the other way (they lag, then catch up).
  const pushX = Math.max(-1500, Math.min(1500, input.drag.x - state.drag.x)), pushY = Math.max(-1500, Math.min(1500, input.drag.y - state.drag.y));
  next.speed.earL += pushX * 0.0011 + pushY * 0.0009; next.speed.earR += pushX * 0.0011 - pushY * 0.0009;
  next.speed.tail += pushX * 0.0012 - pushY * 0.0006; next.speed.tuft += pushX * 0.0009;
  for (let left = total; left > 1e-6; left -= STEP) {
    const dt = Math.min(STEP, left);
    next.time += dt;
    const target = softTargets(next.time, input.clip);
    for (const name of SOFT_PART_NAMES) {
      const [stiffness, damping] = SPRINGS[name];
      next.speed[name] += ((target[name] - next.angle[name]) * stiffness - next.speed[name] * damping) * dt;
      next.angle[name] = Math.max(-MAX_SOFT_ANGLE, Math.min(MAX_SOFT_ANGLE, next.angle[name] + next.speed[name] * dt));
    }
  }
  return next;
}
/** A one-off push, e.g. when the body hops, lands or is patted. */
export function nudgeSoft(state: SoftState, strength = 1): SoftState {
  return { ...state, speed: { earL: state.speed.earL + 1.6 * strength, earR: state.speed.earR - 1.6 * strength, tuft: state.speed.tuft + 1.2 * strength, tail: state.speed.tail + 2 * strength } };
}
/** The largest difference between two sets of angles: below a hair, the picture has not changed. */
export const softChange = (a: Record<SoftPartName, number>, b: Record<SoftPartName, number>) => Math.max(...SOFT_PART_NAMES.map(name => Math.abs(a[name] - b[name])));
