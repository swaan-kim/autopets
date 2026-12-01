import { useSyncExternalStore } from 'react';

export const triggers = {
  pet: '쓰다듬기',
  heard: '주문번호 찾기',
  returned: '집중으로 돌아오기',
  checked: '근거 확인하기',
};
export const hats = { sprout: '새싹', ribbon: '리본', hat: '모자', crown: '왕관' };
export type Recipe = {
  trigger: keyof typeof triggers;
  count: number;
  head: keyof typeof hats;
  image?: string;
};
type Book = { recipe: Recipe; done: number };
const key = 'arcade.workshop.v1';
const fallback: Recipe = { trigger: 'pet', count: 3, head: 'sprout' };
export function validate(value: unknown): Recipe {
  const r = value as Recipe;
  if (
    !r ||
    !Object.hasOwn(triggers, r.trigger) ||
    !Object.hasOwn(hats, r.head) ||
    ![1, 3, 5].includes(r.count)
  )
    throw Error('규칙을 읽을 수 없어요.');
  if (
    r.image &&
    (typeof r.image !== 'string' ||
      r.image.length > 180000 ||
      !/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(r.image))
  )
    throw Error('PNG 소품을 확인해 주세요.');
  return { trigger: r.trigger, count: r.count, head: r.head, ...(r.image ? { image: r.image } : {}) };
}
type Item = { head: keyof typeof hats; image?: string };
type Closet = { items: Item[]; equipped: Item | null };
const closetKey = 'arcade.closet.v1';
function readCloset(): Closet {
  try {
    const v = JSON.parse(localStorage.getItem(closetKey) || 'null');
    if (v && Array.isArray(v.items)) return v;
  } catch {}
  const b = read();
  const item = b && b.done >= b.recipe.count ? { head: b.recipe.head, image: b.recipe.image } : null;
  return { items: item ? [item] : [], equipped: item };
}
function read(): Book | null {
  try {
    const b = JSON.parse(localStorage.getItem(key) || 'null');
    return b && Number.isInteger(b.done) && b.done >= 0
      ? { recipe: validate(b.recipe), done: Math.min(b.done, b.recipe.count) }
      : null;
  } catch {
    return null;
  }
}
let book = read();
let closet = readCloset();
const subs = new Set<() => void>();
function update(b: Book | null) {
  if (b) localStorage.setItem(key, JSON.stringify(b));
  else localStorage.removeItem(key);
  book = b;
  subs.forEach((fn) => fn());
}
export const useBook = () =>
  useSyncExternalStore(
    (fn) => {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    () => book,
  );
export const useCloset = () =>
  useSyncExternalStore(
    (fn) => {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    () => closet,
  );
function storeCloset(v: Closet) {
  localStorage.setItem(closetKey, JSON.stringify(v));
  closet = v;
  subs.forEach((fn) => fn());
}
export function equip(item: Item | null) {
  storeCloset({ ...closet, equipped: item });
}
export const defaultRecipe = () => ({ ...fallback });
export const saveRecipe = (r: Recipe) => update({ recipe: validate(r), done: 0 });
export const removeRecipe = () => update(null);
window.addEventListener('storage', (e) => {
  if (e.key === key || e.key === closetKey) {
    book = read();
    closet = readCloset();
    subs.forEach((fn) => fn());
  }
});
window.addEventListener('arcade-event', (e) => {
  if (!book || (e as CustomEvent).detail !== book.recipe.trigger || book.done >= book.recipe.count) return;
  const done = book.done + 1;
  if (done === book.recipe.count) {
    const { head, image } = book.recipe;
    const item = { head, image };
    const existing = closet.items.find((i) => (image ? i.image === image : !i.image && i.head === head));
    storeCloset({ items: existing ? closet.items : [...closet.items, item], equipped: existing || item });
  }
  update({ ...book, done });
});
export function worn({ equipped }: Closet) {
  return equipped ? (equipped.image ? { image: equipped.image } : { head: equipped.head }) : {};
}
export async function readProp(file: File) {
  if (file.size > 3_000_000 || file.type !== 'image/png') throw Error('3MB 이하 PNG를 골라 주세요.');
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 144;
    canvas.height = 144;
    const s = Math.min(144 / bitmap.width, 144 / bitmap.height),
      w = s * bitmap.width,
      h = s * bitmap.height;
    canvas.getContext('2d')!.drawImage(bitmap, (144 - w) / 2, (144 - h) / 2, w, h);
    return canvas.toDataURL('image/png');
  } finally {
    bitmap.close();
  }
}
