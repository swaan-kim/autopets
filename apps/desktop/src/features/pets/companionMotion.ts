import type { PetLink } from '@autopets/contracts/types';

export type CompanionState = 'idle' | 'receive' | 'planning' | 'working' | 'waiting' | 'complete' | 'error';
export function companionState(link: PetLink, disconnected: boolean): CompanionState {
  if (disconnected || !link.connected || link.run?.trackingClosed) return 'error';
  const run = link.run;
  if (!run) return 'idle';
  if (run.state === 'complete') return 'complete';
  if (run.state === 'requested') return 'receive';
  if (run.state === 'working') return run.profile === 'plan' ? 'planning' : 'working';
  if (run.state === 'returned' || run.state === 'waiting') return 'waiting';
  return 'error';
}
export const companionRunKey = (link: PetLink) => link.run ? JSON.stringify([link.target.sourceId, link.target.threadId, link.target.cwd, link.run.id]) : undefined;

// Presentation receipt only. Never changes a task or claims that it completed.
// Hashes keep thread IDs and paths out of browser presentation preferences.
const KEY = 'autopets.companion-completions.v1';
export async function claimCompletion(runKey: string): Promise<boolean> {
  try {
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(runKey)))].map(byte => byte.toString(16).padStart(2, '0')).join('');
    const claim = () => {
      const raw = localStorage.getItem(KEY);
      const entries: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(entries) || !entries.every(item => typeof item === 'string')) return false;
      if (entries.includes(hash)) return false;
      localStorage.setItem(KEY, JSON.stringify([...entries.slice(-127), hash]));
      return true;
    };
    // Serialize manager/overlay views. Without a shared lock, omit celebration.
    return navigator.locks ? await navigator.locks.request(KEY, claim) : false;
  } catch { return false; }
}

// The pet's clips: which cells of which sheet, and how long each is held (ms).
// Kept here, away from the component, so tests can check every cell a clip uses.
export type CompanionSheet = 'social' | 'notes' | 'arrival' | 'paws';
type Frame = [cell: number, ms: number];
export interface CompanionClip { sheet: CompanionSheet; frames: Frame[] }
export const companionClips: Record<string, CompanionClip> = {
  blink: { sheet: 'social', frames: [[0, 3600], [1, 90], [2, 110], [3, 180], [0, 1400]] },
  greet: { sheet: 'social', frames: [[4, 200], [5, 160], [6, 260], [5, 140], [6, 220], [7, 250]] },
  stretch: { sheet: 'social', frames: [[8, 400], [9, 500], [10, 750], [9, 350], [11, 600]] },
  receive: { sheet: 'arrival', frames: Array.from({ length: 12 }, (_, index) => [index % 4, 90] as Frame) },
  planning: { sheet: 'notes', frames: [[0, 1400], [1, 700], [2, 900], [3, 600], [0, 1800]] },
  working: { sheet: 'paws', frames: [...Array.from({ length: 12 }, (_, i) => [[0, 1, 2, 1][i % 4], [210, 145, 130, 180][i % 4]] as Frame), [1, 1450], [0, 320]] },
  waiting: { sheet: 'notes', frames: [[4, 240], [5, 300], [6, 400], [7, 600]] },
  complete: { sheet: 'paws', frames: [[4, 250], [3, 340], [4, 300], [5, 700]] },
  // Carried: paws up, with an occasional content blink.
  held: { sheet: 'social', frames: [[10, 1400], [9, 180], [10, 1100]] },
  // Being petted: one contented, eyes-closed pose that blends in and out.
  petted: { sheet: 'social', frames: [[2, 1500], [0, 500]] },
};
