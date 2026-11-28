// Development check for the pet's soft parts (#143): writes one HTML page that shows every
// cell that has bones, three ways: at rest with its bones drawn on top, and with every part bent
// to the limit one way and the other. Open it in a browser (or capture it) and look for bones
// that miss the artwork, cheeks or paws that move, and edges that tear.
// It also prints how many mesh triangles fold over at the limit; the tests require zero.
//
//   node scripts/soft-rig-sheet.mjs <output.html> [sheet]
//
// Not part of the app: it only reads petSoftBody.ts and the pet sheets.
import { readFileSync, writeFileSync } from 'node:fs';
import { deformSoftMesh, MAX_SOFT_ANGLE, SOFT_PART_NAMES, SOFT_RIGS, softMeshFor } from '../apps/desktop/src/features/pets/petSoftBody.ts';

const [output, only] = process.argv.slice(2);
if (!output) { console.error('usage: node scripts/soft-rig-sheet.mjs <output.html> [sheet]'); process.exit(1); }
const assets = new URL('../apps/desktop/public/assets/companion-v1/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.json', assets), 'utf8'));

function foldedTriangles(mesh, positions) {
  let folded = 0;
  for (let i = 0; i < mesh.index.length; i += 3) {
    const [a, b, c] = [mesh.index[i], mesh.index[i + 1], mesh.index[i + 2]];
    const area = p => (p[b * 2] - p[a * 2]) * (p[c * 2 + 1] - p[a * 2 + 1]) - (p[c * 2] - p[a * 2]) * (p[b * 2 + 1] - p[a * 2 + 1]);
    if (Math.sign(area(positions)) !== Math.sign(area(mesh.rest))) folded++;
  }
  return folded;
}

const cells = [], images = {};
let rest, index;
for (const [sheet, rigs] of Object.entries(SOFT_RIGS)) {
  if (only && sheet !== only) continue;
  images[sheet] = 'data:image/webp;base64,' + readFileSync(new URL(`${sheet}.webp`, assets)).toString('base64');
  for (const [frame, rig] of Object.entries(rigs)) {
    const mesh = softMeshFor(rig), bent = sign => Object.fromEntries(SOFT_PART_NAMES.map(name => [name, (name === 'earR' ? -sign : sign) * MAX_SOFT_ANGLE]));
    rest ??= [...mesh.rest]; index ??= [...mesh.index];
    const round = positions => [...positions].map(value => Math.round(value * 10) / 10);
    const up = round(deformSoftMesh(mesh, bent(1), new Float32Array(mesh.rest.length))), down = round(deformSoftMesh(mesh, bent(-1), new Float32Array(mesh.rest.length)));
    const folded = [foldedTriangles(mesh, up), foldedTriangles(mesh, down)];
    console.log(`${sheet} ${String(frame).padStart(2)}  folded: ears up ${folded[0]}, ears down ${folded[1]}`);
    cells.push({ sheet, frame: Number(frame), rig, up, down, folded, box: manifest.registration.cells[sheet][frame] });
  }
}

// The page draws with the plain 2D canvas (one small affine-mapped triangle at a time), so it also
// works where graphics acceleration is missing or unstable, such as a hidden test browser.
function client() {
  const DATA = window.SHEET;
  const load = src => new Promise(done => { const image = new Image(); image.onload = () => done(image); image.src = src; });
  function drawMesh(pen, image, cell, positions) {
    const item = DATA.sheets[cell.sheet], ox = (cell.frame % item.columns) * 320, oy = Math.floor(cell.frame / item.columns) * 320;
    const bx = cell.box[0] * 3.2, by = cell.box[1] * 3.2, bz = cell.box[2];
    // Where a mesh point comes from in the cell: undo the cell's registration.
    const source = i => [(DATA.rest[i * 2] - bx - 160) / bz + 160, (DATA.rest[i * 2 + 1] - by - 288) / bz + 288];
    for (let n = 0; n < DATA.index.length; n += 3) {
      const i = DATA.index[n], j = DATA.index[n + 1], k = DATA.index[n + 2];
      const [u0, v0] = source(i), [u1, v1] = source(j), [u2, v2] = source(k);
      if (Math.max(u0, u1, u2) < 0 || Math.max(v0, v1, v2) < 0 || Math.min(u0, u1, u2) > 320 || Math.min(v0, v1, v2) > 320) continue;
      const x0 = positions[i * 2], y0 = positions[i * 2 + 1], x1 = positions[j * 2], y1 = positions[j * 2 + 1], x2 = positions[k * 2], y2 = positions[k * 2 + 1];
      const det = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
      if (!det) continue;
      const a = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / det, b = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / det;
      const c = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / det, d = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / det;
      const cx = (x0 + x1 + x2) / 3, cy = (y0 + y1 + y2) / 3, out = (value, centre) => value + Math.sign(value - centre) * 0.6; // overlap neighbours a little: no hairlines
      pen.save(); pen.beginPath(); pen.moveTo(out(x0, cx), out(y0, cy)); pen.lineTo(out(x1, cx), out(y1, cy)); pen.lineTo(out(x2, cx), out(y2, cy)); pen.closePath(); pen.clip();
      pen.transform(a, b, c, d, x0 - a * u0 - c * v0, y0 - b * u0 - d * v0);
      pen.drawImage(image, ox, oy, 320, 320, 0, 0, 320, 320); pen.restore();
    }
  }
  (async () => {
    const loaded = {};
    for (const [name, src] of Object.entries(DATA.images)) loaded[name] = await load(src);
    const out = document.getElementById('out');
    for (const cell of DATA.cells) {
      const row = document.createElement('div'); row.className = 'row';
      for (const [label, positions] of [['rest', DATA.rest], ['ears up', cell.up], ['ears down', cell.down]]) {
        const tile = document.createElement('div'); tile.className = 't';
        const canvas = document.createElement('canvas'); canvas.width = canvas.height = 640;
        const pen = canvas.getContext('2d'); pen.scale(2, 2); drawMesh(pen, loaded[cell.sheet], cell, positions); tile.append(canvas);
        let marks = '';
        if (label === 'rest') {
          const h = cell.rig.head;
          marks += `<ellipse cx="${h[0]}" cy="${h[1]}" rx="${h[2]}" ry="${h[3]}" fill="none" stroke="#06f" stroke-dasharray="4 4"/>`;
          for (const k of cell.rig.keep || []) marks += `<circle cx="${k[0]}" cy="${k[1]}" r="${k[2]}" fill="none" stroke="#c0f" stroke-dasharray="3 3"/>`;
          for (const [name, color] of [['earL', '#f60'], ['earR', '#f60'], ['tuft', '#e0457b'], ['tail', '#7a3cf0']]) {
            const bone = cell.rig[name];
            if (bone) marks += `<line x1="${bone[0]}" y1="${bone[1]}" x2="${bone[2]}" y2="${bone[3]}" stroke="${color}" stroke-width="3" stroke-linecap="round"/><circle cx="${bone[0]}" cy="${bone[1]}" r="4" fill="${color}" stroke="#fff"/>`;
          }
        }
        const bad = label === 'ears up' ? cell.folded[0] : label === 'ears down' ? cell.folded[1] : 0;
        tile.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 320 320">${marks}</svg><b class="${bad ? 'bad' : ''}">${cell.sheet} ${cell.frame} · ${label}${bad ? ` · folded ${bad}` : ''}</b>`);
        row.append(tile);
      }
      out.append(row);
      await new Promise(done => setTimeout(done));
    }
    document.body.dataset.ready = '1';
  })();
}

const style = 'body{margin:12px;font:13px sans-serif;background:#fff}.row{display:flex;gap:8px;margin-bottom:8px}.t{position:relative;width:320px;height:320px;background:#f4f1ea;flex:none}'
  + '.t canvas,.t svg{position:absolute;inset:0;width:320px;height:320px}.t b{position:absolute;left:6px;top:4px;font-weight:600;color:#333}.bad{color:#c00}';
writeFileSync(output, `<!doctype html><meta charset="utf-8"><title>펫 뼈대 확인</title><style>${style}</style><div id="out"></div>
<script>window.SHEET=${JSON.stringify({ cells, images, rest, index, sheets: manifest.sheets })};(${client})();</script>`);
console.log(`wrote ${output} (${cells.length} cells)`);
