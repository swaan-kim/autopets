import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import sheets from '../../../public/assets/companion-v1/manifest.json';
import { advanceSoft, deformSoftMesh, nudgeSoft, restingSoft, softChange, softMeshFor, softRigFor, type SoftPartName } from './petSoftBody';
import type { PetMotionInput } from './petMotionInput';

// Trial (off unless turned on): draws the cell the pet is showing on a small WebGL canvas with
// its ears, tuft and tail bent by `petSoftBody`. The sprite underneath keeps running exactly as
// before and stays the source of truth: this hook only reads which cell and which clip it shows.
// When the cell has no bones, or WebGL is not available, the sprite is shown again.
const KEY = 'autopets.soft-motion.v1';
export function softMotionEnabled() {
  try { return new URLSearchParams(location.search).get('soft') === '1' || localStorage.getItem(KEY) === '1'; } catch { return false; }
}
const CHANGED = 'autopets:soft-motion';
export function setSoftMotion(on: boolean) {
  try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* lasts for this window only */ }
  window.dispatchEvent(new Event(CHANGED));
}
/** The person's choice, kept in step across the app window and the floating pet windows. */
export function useSoftMotion() {
  const [on, setOn] = useState(softMotionEnabled);
  useEffect(() => {
    const read = () => setOn(softMotionEnabled());
    window.addEventListener(CHANGED, read); window.addEventListener('storage', read);
    return () => { window.removeEventListener(CHANGED, read); window.removeEventListener('storage', read); };
  }, []);
  return on;
}

type Sheet = keyof typeof sheets.sheets;
const registration = sheets.registration.cells as Record<Sheet, number[][]>;
// The canvas is larger than the pet box so a swinging ear is not cut off at the edge.
const PAD = 40, SPAN = 320 + PAD * 2;
// At most this often: the parts move slowly enough that more frames are not seen.
const FRAME_MS = 1000 / 30;
// Below this change in every angle the picture is the same, so nothing is drawn.
const SAME = 0.0006;

/** Which cell the sprite shows right now, read from its own styles. */
function shownCell(element: HTMLElement): { sheet: Sheet; frame: number } | undefined {
  const style = getComputedStyle(element);
  const sheet = (Object.keys(sheets.sheets) as Sheet[]).find(name => style.backgroundImage.includes(sheets.sheets[name].url));
  const [x, y] = style.backgroundPosition.split(' ').map(parseFloat);
  if (!sheet || !Number.isFinite(x) || !Number.isFinite(y)) return undefined;
  const item = sheets.sheets[sheet];
  return { sheet, frame: Math.round(y / 100 * (item.rows - 1)) * item.columns + Math.round(x / 100 * (item.columns - 1)) };
}

/** Returns `nudge`: call it when the body hops or lands so the loose parts flop along. */
export function usePetSoftBody(canvas: RefObject<HTMLCanvasElement | null>, sprite: RefObject<HTMLElement | null>, body: RefObject<HTMLElement | null>, enabled: boolean, source?: PetMotionInput) {
  const push = useRef<(strength: number) => void>(() => {});
  useEffect(() => {
    const surface = canvas.current, shown = sprite.current, owner = body.current;
    if (!enabled || !surface || !shown || !owner) return;
    const gl = surface.getContext('webgl', { premultipliedAlpha: true, alpha: true });
    if (!gl) return;
    let lost = false, frame = 0, last: number | undefined, drawnAt = 0, state = restingSoft(), drag = { x: 0, y: 0 }, drawnCell = '';
    let drawnAngles: Record<SoftPartName, number> | undefined;
    const textures = new Map<Sheet, WebGLTexture>();
    const positions = new Float32Array(softMeshFor(softRigFor('social', 0)!).rest.length);
    let cellAt: WebGLUniformLocation | null = null, boxAt: WebGLUniformLocation | null = null, gridAt: WebGLUniformLocation | null = null;
    const setUp = () => {
      const mesh = softMeshFor(softRigFor('social', 0)!); // every pose shares the same grid and triangles
      const compile = (type: number, text: string) => { const shader = gl.createShader(type)!; gl.shaderSource(shader, text); gl.compileShader(shader); return shader; };
      const program = gl.createProgram()!;
      // Bones are placed on the pet as it is shown, so the bent position `p` is already where to draw.
      // `box` is the cell's registration (offset in pixels, scale about 50% 90%): undoing it on the
      // resting position `r` gives where in the cell that point of the picture comes from.
      gl.attachShader(program, compile(gl.VERTEX_SHADER, `attribute vec2 p;attribute vec2 r;uniform vec3 box;varying vec2 v;void main(){v=((r-box.xy-vec2(160.0,288.0))/box.z+vec2(160.0,288.0))/320.0;gl_Position=vec4((p.x+${PAD}.0)/${SPAN / 2}.0-1.0,1.0-(p.y+${PAD}.0)/${SPAN / 2}.0,0.0,1.0);}`));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D t;uniform vec2 cell;uniform vec2 grid;void main(){float inside=step(0.003,v.x)*step(0.003,v.y)*step(v.x,0.997)*step(v.y,0.997);gl_FragColor=texture2D(t,(clamp(v,0.0,1.0)+cell)/grid)*inside;}'));
      gl.linkProgram(program); gl.useProgram(program);
      const attribute = (name: string, data: Float32Array | null) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const at = gl.getAttribLocation(program, name); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); };
      attribute('r', mesh.rest);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index, gl.STATIC_DRAW);
      attribute('p', null); // left bound: positions are uploaded when they change
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      cellAt = gl.getUniformLocation(program, 'cell'); boxAt = gl.getUniformLocation(program, 'box'); gridAt = gl.getUniformLocation(program, 'grid');
      textures.clear(); surface.width = 0; drawnCell = '';
    };
    const texture = (sheet: Sheet) => {
      const ready = textures.get(sheet);
      if (ready) return ready;
      const image = new Image();
      image.onload = () => {
        if (lost || gl.isContextLost() || textures.has(sheet)) return;
        const made = gl.createTexture()!;
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.bindTexture(gl.TEXTURE_2D, made); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
        textures.set(sheet, made);
      };
      image.src = sheets.sheets[sheet].url; // already cached by the sprite
      return undefined;
    };
    const show = (soft: boolean) => { if (owner.dataset.soft !== String(soft)) owner.dataset.soft = String(soft); if (!soft) drawnCell = ''; };
    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);
      if (time - drawnAt < FRAME_MS - 1) return;
      const seconds = last === undefined ? 1 / 60 : (time - last) / 1000;
      last = time; drawnAt = time;
      // The clip name comes from CompanionPet; a still pose outside trouble rests like the idle blink.
      const clip = shown.dataset.clip === 'still' && owner.closest('[data-state]')?.getAttribute('data-state') !== 'error' ? 'blink' : shown.dataset.clip ?? 'blink';
      state = advanceSoft(state, { drag, clip }, seconds);
      const cell = shownCell(shown), rig = cell && softRigFor(cell.sheet, cell.frame), image = rig && !lost ? texture(cell!.sheet) : undefined;
      if (!cell || !rig || !image) { show(false); return; }
      const key = `${cell.sheet}:${cell.frame}`, size = Math.round(surface.clientWidth * Math.min(2, devicePixelRatio || 1));
      if (size && surface.width !== size) { surface.width = surface.height = size; gl.viewport(0, 0, size, size); drawnCell = ''; }
      // Same pose and the parts have not visibly moved: the canvas already shows this picture.
      if (key === drawnCell && drawnAngles && softChange(state.angle, drawnAngles) < SAME) return;
      const item = sheets.sheets[cell.sheet], [x, y, scale] = registration[cell.sheet][cell.frame];
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindTexture(gl.TEXTURE_2D, image);
      gl.uniform2f(cellAt, cell.frame % item.columns, Math.floor(cell.frame / item.columns)); gl.uniform2f(gridAt, item.columns, item.rows); gl.uniform3f(boxAt, x * 3.2, y * 3.2, scale);
      gl.bufferData(gl.ARRAY_BUFFER, deformSoftMesh(softMeshFor(rig), state.angle, positions), gl.DYNAMIC_DRAW);
      gl.drawElements(gl.TRIANGLES, softMeshFor(rig).index.length, gl.UNSIGNED_SHORT, 0);
      drawnCell = key; drawnAngles = { ...state.angle };
      show(true);
    };
    const onLost = (event: Event) => { event.preventDefault(); lost = true; show(false); };
    const onRestored = () => { lost = false; setUp(); };
    surface.addEventListener('webglcontextlost', onLost); surface.addEventListener('webglcontextrestored', onRestored);
    setUp();
    frame = requestAnimationFrame(tick);
    push.current = strength => { state = nudgeSoft(state, strength); };
    const stop = source?.subscribe(event => {
      if (event.type === 'drag') drag = { x: event.x, y: event.y };
      else if (event.type === 'grab' || event.type === 'release') { drag = { x: 0, y: 0 }; state = nudgeSoft(state, event.type === 'release' ? 1 : -0.6); }
      else if (event.type === 'pet' || event.type === 'press') state = nudgeSoft(state, 0.4);
    });
    return () => {
      cancelAnimationFrame(frame); stop?.(); push.current = () => {};
      surface.removeEventListener('webglcontextlost', onLost); surface.removeEventListener('webglcontextrestored', onRestored);
      delete owner.dataset.soft;
      if (!gl.isContextLost()) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    };
  }, [canvas, sprite, body, enabled, source]);
  return useCallback((strength: number) => push.current(strength), []);
}
