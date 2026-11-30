import { createContext, type CSSProperties, type ReactNode } from 'react';
import sheets from '../../../public/assets/companion-v1/manifest.json';
import config from '../../../../../packages/contracts/data/pet-custom.json';
import './pet-custom.css';

/**
 * Where each slot's item sits on the still pet, in % of the pet box: the item's centre (x, y)
 * and its width. Background fills the box behind the pet. Tune positions here only.
 */
export const slotPlacement: Record<string, { x: number; y: number; width: number }> = {
  head: { x: 50, y: 12, width: 30 },
  face: { x: 50.5, y: 46.5, width: 58 },
  neck: { x: 50, y: 66, width: 46 },
  background: { x: 50, y: 50, width: 100 },
};
/** Per-item nudges on top of the slot placement (same units). */
const itemPlacement: Record<string, Partial<{ x: number; y: number; width: number }>> = {
  ribbon: { x: 67, y: 14, width: 28 },
  'yellow-ribbon': { x: 67, y: 14, width: 28 },
  sprout: { y: 4, width: 22 },
  hat: { y: 11, width: 50 },
  crown: { y: 6, width: 32 },
};

// The pet is drawn like soft clay, so each item gets the same treatment: one light source from the
// upper left (a radial fill), a small highlight, and no hard outline.
const soft = (id: string, light: string, dark: string) => <radialGradient id={`pet-item-${id}`} cx="0.35" cy="0.28" r="0.95"><stop offset="0" stopColor={light} /><stop offset="1" stopColor={dark} /></radialGradient>;
const paint = (id: string) => `url(#pet-item-${id})`;
const shine = (cx: number, cy: number, rx: number, ry: number, turn = 0) => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#fff" opacity=".4" transform={`rotate(${turn} ${cx} ${cy})`} />;
const ribbon = (id: string, light: string, dark: string, knot: string) => <>
  <defs>{soft(id, light, dark)}</defs>
  <path d="M15.5 16C10 8.5 3 9 3 16s7 7.5 12.5 0Z" fill={paint(id)} />
  <path d="M16.5 16C22 8.5 29 9 29 16s-7 7.5-12.5 0Z" fill={paint(id)} />
  <path d="M6.5 16q3.8-1.4 7.5 0M25.5 16q-3.8-1.4-7.5 0" fill="none" stroke={knot} strokeWidth="1" strokeLinecap="round" opacity=".4" />
  <circle cx="16" cy="16" r="3.8" fill={knot} />
  {shine(8.6, 12.6, 2.4, 1.1, -24)}{shine(21.6, 12.4, 2.4, 1.1, 24)}{shine(15, 14.6, 1.2, .8)}
</>;
const icons: Record<string, ReactNode> = {
  ribbon: ribbon('ribbon', '#ff9ab3', '#e2567c', '#cf3f68'),
  'yellow-ribbon': ribbon('yellow-ribbon', '#ffd978', '#eaa529', '#d08c16'),
  sprout: <>
    <defs>{soft('sprout', '#b4e8a5', '#5fae5f')}</defs>
    <path d="M16 29V17" stroke="#5a9e58" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M16 18C8.5 18 4.5 12.5 4.5 6 12 6 16 11.5 16 18Z" fill={paint('sprout')} />
    <path d="M16 18c7.5 0 11.5-5.5 11.5-12C20 6 16 11.5 16 18Z" fill={paint('sprout')} />
    <path d="M7.5 9q5 2.5 7.6 7.4M24.5 9q-5 2.5-7.6 7.4" fill="none" stroke="#4d9150" strokeWidth=".9" strokeLinecap="round" opacity=".5" />
    {shine(8.8, 9.6, 2, .9, 38)}{shine(21.4, 8.8, 2, .9, -38)}
  </>,
  // The lenses sit as far apart as the pet's eyes (half the icon's width), a little larger than each eye.
  glasses: <>
    <path d="M3.2 15.6 1 14.8M28.8 15.6l2.2-.8" fill="none" stroke="#5a4636" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="8" cy="17" r="4.9" fill="#fff" stroke="#5a4636" strokeWidth="1.6" />
    <circle cx="24" cy="17" r="4.9" fill="#fff" stroke="#5a4636" strokeWidth="1.6" />
    <path d="M12.9 16.2q3.1-2.2 6.2 0" fill="none" stroke="#5a4636" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M5.2 15q1.1-1.6 2.9-1.8M21.2 15q1.1-1.6 2.9-1.8" fill="none" stroke="#fff" strokeWidth=".9" strokeLinecap="round" opacity=".9" />
  </>,
  scarf: <>
    <defs>{soft('scarf', '#ff8a78', '#d2463c')}</defs>
    <path d="M19.4 19.4l6.8-1.8v9.6q-3.4 2.2-6.8 1.2Z" fill="#c23d34" />
    <path d="M20.6 23.4l4.6-1.3M20.6 26.2l4.6-1.4" fill="none" stroke="#ffd9d2" strokeWidth="1.1" strokeLinecap="round" opacity=".8" />
    <path d="M4 11.6q12 6.6 24 0q1.4 3.4 0 6.8q-12 6.6-24 0q-1.4-3.4 0-6.8Z" fill={paint('scarf')} />
    <path d="M6 16.4q10 5 20 0" fill="none" stroke="#b9382f" strokeWidth=".9" strokeLinecap="round" opacity=".35" />
    {shine(10, 14.6, 3.2, 1, 14)}
  </>,
  hat: <>
    <defs>{soft('hat', '#86b4f6', '#3f6fc6')}</defs>
    <path d="M3.4 20.4h19.4q6.2 0 6.2 2.4 0 1.6-2 1.6H5.2q-1.8 0-1.8-1.6Z" fill="#345fb0" />
    <path d="M6 20.6a10 10.8 0 0 1 20 0Z" fill={paint('hat')} />
    <path d="M16 9.8v10.8M10.4 12q-1.4 3.6-1.6 8.6M21.6 12q1.4 3.6 1.6 8.6" fill="none" stroke="#2f58a6" strokeWidth=".8" opacity=".35" />
    <circle cx="16" cy="9.6" r="1.7" fill="#345fb0" />
    {shine(11.4, 14, 2.6, 1.2, -32)}
  </>,
  crown: <>
    <defs>{soft('crown', '#ffe08a', '#e9a21f')}</defs>
    <path d="M5 24.2 3.4 11.4l7.2 5.8L16 7l5.4 10.2 7.2-5.8L27 24.2Z" fill={paint('crown')} stroke="#e9a21f" strokeWidth="1.4" strokeLinejoin="round" />
    <rect x="4.6" y="22.6" width="22.8" height="4" rx="1.8" fill="#d28d14" />
    <circle cx="3.4" cy="11.2" r="1.7" fill="#ffd866" /><circle cx="16" cy="6.6" r="1.9" fill="#ffd866" /><circle cx="28.6" cy="11.2" r="1.7" fill="#ffd866" />
    <circle cx="16" cy="18.4" r="2" fill="#e2567c" /><circle cx="9.6" cy="20" r="1.3" fill="#5a9bea" /><circle cx="22.4" cy="20" r="1.3" fill="#5a9bea" />
    {shine(9, 15.6, 1.8, .8, 38)}{shine(15.4, 17.7, .7, .5)}
  </>,
  'night-sky': <>
    <defs><linearGradient id="pet-item-night-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#232a55" /><stop offset="1" stopColor="#4a4f8f" /></linearGradient></defs>
    <rect x="3" y="5" width="26" height="22" rx="6" fill="url(#pet-item-night-sky)" />
    <path d="M23.6 9.4a4.6 4.6 0 1 0 2.2 6.6 3.9 3.9 0 0 1-2.2-6.6Z" fill="#ffe08a" />
    <circle cx="9.4" cy="11" r="1" fill="#fff" /><circle cx="13.4" cy="19.4" r="1.2" fill="#fff" opacity=".9" /><circle cx="7.6" cy="21.6" r=".7" fill="#fff" opacity=".7" /><circle cx="16.4" cy="9" r=".6" fill="#fff" opacity=".7" />
  </>,
};

export function ItemIcon({ id, className }: { id: string; className?: string }) {
  return <svg className={className} viewBox="0 0 32 32" aria-hidden="true" focusable="false">{icons[id]}</svg>;
}

type Worn = Record<string, string>;
const slotOf = (id: string) => config.items.find(item => item.id === id)?.slot;
const place = (id: string, slot: string): CSSProperties => {
  const spot = { ...slotPlacement[slot], ...itemPlacement[id] };
  return { left: `${spot.x}%`, top: `${spot.y}%`, width: `${spot.width}%` };
};

/**
 * What the pet is wearing right now, for pets drawn outside the decoration screens (home, the pet
 * on the desktop). Empty where nobody provides it, so pets on catalog cards stay plain.
 */
export const PetWornContext = createContext<Worn>({});

/** The worn items alone, laid over a pet box whose resting pose is the first cell of the social sheet. */
export function PetWear({ worn, className = '' }: { worn: Worn; className?: string }) {
  const items = Object.values(worn).map(id => ({ id, slot: slotOf(id) })).filter((item): item is { id: string; slot: string } => !!item.slot && item.slot !== 'background');
  if (!items.length) return null;
  return <span className={`pet-wear ${className}`.trim()} aria-hidden="true">
    {items.map(item => <span key={item.id} className="pet-dressed-item" data-item={item.id} style={place(item.id, item.slot)}><ItemIcon id={item.id} /></span>)}
  </span>;
}

// The pet's resting pose: the first cell of the social sheet, as the floating pet uses.
const still = sheets.sheets.social;
const [shiftX, shiftY, scale] = sheets.registration.cells.social[0];
const stillStyle: CSSProperties = {
  backgroundImage: `url(${still.url})`, backgroundSize: `${still.columns * 100}% ${still.rows * 100}%`, backgroundPosition: '0% 0%',
  transform: `translate(${shiftX}%, ${shiftY}%) scale(${scale})`,
};

/** The still pet with worn items drawn over it. `silhouette` draws the shape only (undiscovered stages). */
export function PetDressed({ worn = {}, size, silhouette = false, className = '' }: { worn?: Worn; slots?: unknown; size: number; silhouette?: boolean; className?: string }) {
  const background = silhouette ? undefined : Object.values(worn).find(id => slotOf(id) === 'background');
  return <span className={`pet-dressed${silhouette ? ' is-silhouette' : ''} ${className}`.trim()} style={{ '--pet-dressed-size': `${size}px` } as CSSProperties} aria-hidden="true">
    {background && <ItemIcon id={background} className="pet-dressed-background" />}
    <span className="pet-dressed-body" style={stillStyle} />
    {!silhouette && <PetWear worn={worn} />}
  </span>;
}
