// Soft parts for the companion pet (trial): the ears, the tuft and the tail of a sitting
// pose are bent on a mesh, so they trail behind the body and settle on their own.
// Pure maths, no DOM or clock: the same input replays identically in tests.
//
// Coordinates are pixels of one 320px cell of the companion sheets. The pivots were
// placed by eye on the sitting pose; only cells listed in `softCells` use them.

export interface SoftPart { pivot: [number, number]; tip: [number, number]; near: number; far: number }
export const SOFT_PARTS = {
  earL: { pivot: [104, 84], tip: [44, 150], near: 22, far: 80 },
  earR: { pivot: [218, 84], tip: [278, 150], near: 22, far: 80 },
  tuft: { pivot: [160, 62], tip: [160, 22], near: 22, far: 44 },
  tail: { pivot: [222, 258], tip: [258, 218], near: 14, far: 56 },
} satisfies Record<string, SoftPart>;
export type SoftPartName = keyof typeof SOFT_PARTS;
export const SOFT_PART_NAMES = Object.keys(SOFT_PARTS) as SoftPartName[];

/** Cells whose ears, tuft and tail sit where the rig expects them. Everything else is drawn as before. */
const SITTING: SoftPartName[] = ['earL', 'earR', 'tuft', 'tail'];
export const softCells: Record<string, Record<number, SoftPartName[]>> = {
  // social 1 is the same pose with the tail drawn on the other side; 6, 9 and 10 raise paws beside the ears.
  social: { 0: SITTING, 1: ['earL', 'earR', 'tuft'], 2: SITTING, 3: SITTING, 4: SITTING, 5: SITTING, 7: SITTING, 8: SITTING, 11: SITTING },
  paws: { 0: SITTING, 1: SITTING, 2: SITTING },
};
export const softPartsFor = (sheet: string, frame: number): SoftPartName[] | undefined => softCells[sheet]?.[frame];

const smooth = (from: number, to: number, value: number) => { const t = Math.min(1, Math.max(0, (value - from) / (to - from))); return t * t * (3 - 2 * t); };
/** How much a point follows a part: nothing at the pivot (so it stays attached), all of it toward the tip. */
export function partWeight(part: SoftPart, x: number, y: number) {
  const [px, py] = part.pivot, dx = part.tip[0] - px, dy = part.tip[1] - py;
  const along = Math.min(1.25, Math.max(0, ((x - px) * dx + (y - py) * dy) / (dx * dx + dy * dy)));
  const distance = Math.hypot(x - (px + dx * along), y - (py + dy * along));
  return smooth(part.far, part.near, distance) * smooth(0.02, 0.6, along);
}
// The ears start where the head ends: the cheeks stay with the head, so they never tear.
const outsideHead = (x: number, y: number) => smooth(-4, 44, Math.abs(x - 160) - (48 + smooth(70, 120, y) * 34));

export interface SoftMesh { size: number; rest: Float32Array; weights: Record<SoftPartName, Float32Array>; index: Uint16Array }
export function createSoftMesh(size = 24): SoftMesh {
  const count = (size + 1) * (size + 1), rest = new Float32Array(count * 2);
  const weights = { earL: new Float32Array(count), earR: new Float32Array(count), tuft: new Float32Array(count), tail: new Float32Array(count) };
  for (let j = 0, i = 0; j <= size; j++) for (let k = 0; k <= size; k++, i++) {
    const x = k / size * 320, y = j / size * 320;
    rest[i * 2] = x; rest[i * 2 + 1] = y;
    if (x < 150) weights.earL[i] = partWeight(SOFT_PARTS.earL, x, y) * outsideHead(x, y);
    if (x > 170) weights.earR[i] = partWeight(SOFT_PARTS.earR, x, y) * outsideHead(x, y);
    if (y < 80) weights.tuft[i] = partWeight(SOFT_PARTS.tuft, x, y);
    if (x > 205 && y > 190) weights.tail[i] = partWeight(SOFT_PARTS.tail, x, y);
  }
  const index = new Uint16Array(size * size * 6);
  for (let j = 0, n = 0; j < size; j++) for (let k = 0; k < size; k++) { const a = j * (size + 1) + k, b = a + 1, c = a + size + 1; index.set([a, b, c, b, c + 1, c], n); n += 6; }
  return { size, rest, weights, index };
}

/** Writes the bent positions. `angles` are radians per part; a part not in `parts` stays as drawn. */
export function deformSoftMesh(mesh: SoftMesh, angles: Record<SoftPartName, number>, parts: SoftPartName[], out: Float32Array) {
  out.set(mesh.rest);
  for (const name of parts) {
    const angle = angles[name];
    if (!angle) continue;
    const [px, py] = SOFT_PARTS[name].pivot, cos = Math.cos(angle), sin = Math.sin(angle), weight = mesh.weights[name];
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

// ---- motion: each part is a damped spring that chases a small target and is pushed by the body ----
export interface SoftState { angle: Record<SoftPartName, number>; speed: Record<SoftPartName, number>; drag: { x: number; y: number }; time: number }
export const restingSoft = (): SoftState => ({ angle: { earL: 0, earR: 0, tuft: 0, tail: 0 }, speed: { earL: 0, earR: 0, tuft: 0, tail: 0 }, drag: { x: 0, y: 0 }, time: 0 });
export interface SoftInput { /** Body drag velocity in CSS px per second (0 when not carried). */ drag: { x: number; y: number }; mood: 'idle' | 'working' | 'still' }
const SPRINGS: Record<SoftPartName, [number, number]> = { earL: [46, 5.5], earR: [46, 5.5], tuft: [60, 6], tail: [70, 6.5] };
/** Never bend further than the mesh can take without folding over itself (measured: no folded triangle up to this angle). */
export const MAX_SOFT_ANGLE = 0.2;
const STEP = 1 / 120;

function softTargets(time: number, mood: SoftInput['mood']): Record<SoftPartName, number> {
  if (mood === 'still') return { earL: 0, earR: 0, tuft: 0, tail: 0 };
  const wag = mood === 'working' ? 0.2 * Math.sin(time * 9) : 0.1 * Math.sin(time * 2.3);
  return { earL: 0.012 * Math.sin(time * 1.7 + 1), earR: -0.012 * Math.sin(time * 1.7 + 1), tuft: 0.03 * Math.sin(time * 1.3), tail: wag };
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
    const target = softTargets(next.time, input.mood);
    for (const name of SOFT_PART_NAMES) {
      const [stiffness, damping] = SPRINGS[name];
      next.speed[name] += ((target[name] - next.angle[name]) * stiffness - next.speed[name] * damping) * dt;
      next.angle[name] = Math.max(-MAX_SOFT_ANGLE, Math.min(MAX_SOFT_ANGLE, next.angle[name] + next.speed[name] * dt));
    }
  }
  return next;
}
/** A one-off push, e.g. when the pose changes or the pet is patted. */
export function nudgeSoft(state: SoftState, strength = 1): SoftState {
  return { ...state, speed: { earL: state.speed.earL + 1.6 * strength, earR: state.speed.earR - 1.6 * strength, tuft: state.speed.tuft + 1.2 * strength, tail: state.speed.tail + 2 * strength } };
}
