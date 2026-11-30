import { useEffect, useState, type ReactNode } from 'react';
import type { PetCustomView } from '@autopets/contracts/types';
import { command } from '../../bridge/command';
import { PetWornContext } from './petCustomArt';

// The decoration screen and the pet on the desktop are separate windows. When one changes what the
// pet wears it touches this key, and the other windows read the saved state again.
const CHANGED = 'autopets:pet-worn-changed';
export function announceWornChange() {
  try { localStorage.setItem(CHANGED, String(Date.now())); } catch { /* Storage can be unavailable; the next focus still refreshes. */ }
}

/** Reads what the pet wears from the app. Read-only; nothing is worn or bought here. */
export function usePetWorn() {
  const [worn, setWorn] = useState<Record<string, string>>({});
  useEffect(() => {
    let live = true;
    const load = () => { command<PetCustomView>('pet_custom_snapshot').then(view => { if (live) setWorn(view.worn); }).catch(() => undefined); };
    const onStorage = (event: StorageEvent) => { if (event.key === CHANGED) load(); };
    load();
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', load);
    return () => { live = false; window.removeEventListener('storage', onStorage); window.removeEventListener('focus', load); };
  }, []);
  return worn;
}

/** Every companion pet inside wears the saved items. */
export function DressedPets({ worn, children }: { worn?: Record<string, string>; children: ReactNode }) {
  return <PetWornContext.Provider value={worn ?? {}}>{children}</PetWornContext.Provider>;
}
export function SavedDressedPets({ children }: { children: ReactNode }) {
  return <DressedPets worn={usePetWorn()}>{children}</DressedPets>;
}
