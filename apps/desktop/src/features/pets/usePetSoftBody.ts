import { useEffect, useRef, useState, type RefObject } from 'react';
import sheets from '../../../public/assets/companion-v1/manifest.json';
import { advanceSoft, createSoftMesh, deformSoftMesh, nudgeSoft, restingSoft, softPartsFor, type SoftInput } from './petSoftBody';
import type { PetMotionInput } from './petMotionInput';

// Trial (off unless turned on): draws the cell the pet is showing on a small WebGL canvas with
// its ears, tuft and tail bent by `petSoftBody`. The sprite underneath keeps running exactly as
// before and stays the source of truth: this hook only reads which cell it shows. When the cell
// has no rig, or WebGL is not available, the canvas is cleared and the sprite is shown again.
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
const mesh = createSoftMesh();
const uv = new Float32Array(mesh.rest.length);
for (let i = 0; i < uv.length; i++) uv[i] = 0.004 + mesh.rest[i] / 320 * 0.992; // sample just inside the cell

/** Which cell the sprite shows right now, read from its own styles. */
function shownCell(element: HTMLElement): { sheet: Sheet; frame: number } | undefined {
  const style = getComputedStyle(element);
  const sheet = (Object.keys(sheets.sheets) as Sheet[]).find(name => style.backgroundImage.includes(sheets.sheets[name].url));
  const [x, y] = style.backgroundPosition.split(' ').map(parseFloat);
  if (!sheet || !Number.isFinite(x) || !Number.isFinite(y)) return undefined;
  const item = sheets.sheets[sheet];
  return { sheet, frame: Math.round(y / 100 * (item.rows - 1)) * item.columns + Math.round(x / 100 * (item.columns - 1)) };
}

export function usePetSoftBody(canvas: RefObject<HTMLCanvasElement | null>, sprite: RefObject<HTMLElement | null>, body: RefObject<HTMLElement | null>, enabled: boolean, mood: SoftInput['mood'], source?: PetMotionInput) {
  const moodNow = useRef(mood);
  moodNow.current = mood;
  useEffect(() => {
    const surface = canvas.current, shown = sprite.current, owner = body.current;
    if (!enabled || !surface || !shown || !owner) return;
    const gl = surface.getContext('webgl', { premultipliedAlpha: true, alpha: true });
    if (!gl) return;
    let lost = false, frame = 0, last: number | undefined, state = restingSoft(), drag = { x: 0, y: 0 }, lastCell = '';
    const textures = new Map<Sheet, WebGLTexture>();
    const positions = new Float32Array(mesh.rest.length);
    let cellAt: WebGLUniformLocation | null = null, boxAt: WebGLUniformLocation | null = null, gridAt: WebGLUniformLocation | null = null;
    const setUp = () => {
      const compile = (type: number, text: string) => { const shader = gl.createShader(type)!; gl.shaderSource(shader, text); gl.compileShader(shader); return shader; };
      const program = gl.createProgram()!;
      // `box` is the registration of the cell: offset in cell pixels and a scale about (50%, 90%).
      gl.attachShader(program, compile(gl.VERTEX_SHADER, `attribute vec2 p;attribute vec2 uv;uniform vec3 box;varying vec2 v;void main(){v=uv;vec2 q=(p-vec2(160.0,288.0))*box.z+vec2(160.0,288.0)+box.xy;gl_Position=vec4((q.x+${PAD}.0)/${SPAN / 2}.0-1.0,1.0-(q.y+${PAD}.0)/${SPAN / 2}.0,0.0,1.0);}`));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D t;uniform vec2 cell;uniform vec2 grid;void main(){gl_FragColor=texture2D(t,(v+cell)/grid);}'));
      gl.linkProgram(program); gl.useProgram(program);
      const attribute = (name: string, data: Float32Array | null) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const at = gl.getAttribLocation(program, name); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); };
      attribute('uv', uv);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index, gl.STATIC_DRAW);
      attribute('p', null); // left bound: positions are uploaded every frame
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      cellAt = gl.getUniformLocation(program, 'cell'); boxAt = gl.getUniformLocation(program, 'box'); gridAt = gl.getUniformLocation(program, 'grid');
      textures.clear(); surface.width = 0;
    };
    const texture = (sheet: Sheet) => {
      const ready = textures.get(sheet);
      if (ready) return ready;
      const image = new Image();
      image.onload = () => {
        if (lost || gl.isContextLost()) return;
        const made = gl.createTexture()!;
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.bindTexture(gl.TEXTURE_2D, made); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
        textures.set(sheet, made);
      };
      image.src = sheets.sheets[sheet].url; // already cached by the sprite
      return undefined;
    };
    const show = (soft: boolean) => { if (owner.dataset.soft !== String(soft)) owner.dataset.soft = String(soft); };
    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);
      const seconds = last === undefined ? 1 / 60 : (time - last) / 1000;
      last = time;
      const cell = shownCell(shown), parts = cell && softPartsFor(cell.sheet, cell.frame), image = parts && !lost ? texture(cell!.sheet) : undefined;
      const key = cell ? `${cell.sheet}:${cell.frame}` : '';
      // A new pose gives the loose parts a small flop, so the change reads as movement.
      if (key !== lastCell && lastCell && key.split(':')[0] !== lastCell.split(':')[0]) state = nudgeSoft(state, 0.5);
      lastCell = key;
      state = advanceSoft(state, { drag, mood: moodNow.current }, seconds);
      if (!cell || !parts || !image) { show(false); return; }
      const size = Math.round(surface.clientWidth * Math.min(2, devicePixelRatio || 1));
      if (size && surface.width !== size) { surface.width = surface.height = size; gl.viewport(0, 0, size, size); }
      const item = sheets.sheets[cell.sheet], [x, y, scale] = registration[cell.sheet][cell.frame];
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindTexture(gl.TEXTURE_2D, image);
      gl.uniform2f(cellAt, cell.frame % item.columns, Math.floor(cell.frame / item.columns)); gl.uniform2f(gridAt, item.columns, item.rows); gl.uniform3f(boxAt, x * 3.2, y * 3.2, scale);
      gl.bufferData(gl.ARRAY_BUFFER, deformSoftMesh(mesh, state.angle, parts, positions), gl.DYNAMIC_DRAW);
      gl.drawElements(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_SHORT, 0);
      show(true);
    };
    const onLost = (event: Event) => { event.preventDefault(); lost = true; show(false); };
    const onRestored = () => { lost = false; setUp(); };
    surface.addEventListener('webglcontextlost', onLost); surface.addEventListener('webglcontextrestored', onRestored);
    setUp();
    frame = requestAnimationFrame(tick);
    const stop = source?.subscribe(event => {
      if (event.type === 'drag') drag = { x: event.x, y: event.y };
      else if (event.type === 'grab' || event.type === 'release') { drag = { x: 0, y: 0 }; state = nudgeSoft(state, event.type === 'release' ? 1 : -0.6); }
      else if (event.type === 'pet' || event.type === 'press') state = nudgeSoft(state, 0.4);
    });
    return () => {
      cancelAnimationFrame(frame); stop?.();
      surface.removeEventListener('webglcontextlost', onLost); surface.removeEventListener('webglcontextrestored', onRestored);
      delete owner.dataset.soft;
      if (!gl.isContextLost()) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    };
  }, [canvas, sprite, body, enabled, source]);
}
