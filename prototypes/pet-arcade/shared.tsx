import { useState, useEffect, useRef } from 'react';
import { CompanionPet } from '../../apps/desktop/src/features/pets/CompanionPet';
import type { CompanionState } from '../../apps/desktop/src/features/pets/companionMotion';
import { PetWornContext } from '../../apps/desktop/src/features/pets/petCustomArt';

import { useCloset, worn } from './recipes';
export type Look = {
  state: CompanionState;
  label: string;
  prop?: string;
  mood?: string;
  head?: string;
  image?: string;
  atelier?: boolean;
};
export const initial: Look = { state: 'idle', label: '곁에서 쉬는 중' };
export function Dog({ look }: { look: Look }) {
  const saved = worn(useCloset());
  if (!look.atelier) look = { ...saved, ...look };
  const [touch, setTouch] = useState(0);
  const stroke = useRef({ active: false, last: 0, dir: 0, distance: 0, moved: false });
  const pat = () => {
    setTouch((v) => v + 1);
    signal('pet');
  };
  return (
    <div className={'actor ' + (look.mood || '')}>
      <button
        type="button"
        className="dog"
        aria-label="강아지 쓰다듬기"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          stroke.current = { active: true, last: e.clientX, dir: 0, distance: 0, moved: false };
        }}
        onPointerMove={(e) => {
          const s = stroke.current;
          if (!s.active) return;
          const delta = e.clientX - s.last;
          if (!delta) return;
          s.last = e.clientX;
          if (s.dir !== Math.sign(delta)) {
            s.dir = Math.sign(delta);
            s.distance = 0;
          }
          s.distance += Math.abs(delta);
          if (s.distance >= 28) {
            s.distance = -Infinity;
            s.moved = true;
            pat();
          }
        }}
        onPointerUp={() => {
          stroke.current.active = false;
        }}
        onPointerCancel={() => {
          stroke.current.active = false;
        }}
        onClick={(e) => {
          if (e.detail === 0 || !stroke.current.moved) pat();
          stroke.current.moved = false;
        }}
      >
        <PetWornContext.Provider value={look.head ? { head: look.head } : {}}>
          <CompanionPet soft example runKey="arcade" state={look.state} interaction={touch} />
        </PetWornContext.Provider>
        {look.image && <img alt="내 소품" className="own-prop" src={look.image} />}
      </button>
      {look.prop && (
        <span className="dog-prop" key={look.prop}>
          {look.prop}
        </span>
      )}
    </div>
  );
}
export const signal = (type: string) =>
  window.dispatchEvent(new CustomEvent('arcade-event', { detail: type }));
export function FloatingDog({ channel }: { channel: string }) {
  const [look, setLook] = useState(initial);
  useEffect(() => {
    const bc = new BroadcastChannel(channel);
    bc.onmessage = (e) => {
      if (e.data?.look) setLook(e.data.look);
    };
    bc.postMessage('ready');
    return () => bc.close();
  }, [channel]);
  return (
    <div className="floating">
      <Dog look={look} />
      <strong role="status">{look.label}</strong>
    </div>
  );
}
export function OverlayButton({ look }: { look: Look }) {
  const [note, setNote] = useState('');
  const channel = useRef('pet-' + crypto.randomUUID());
  const bc = useRef<BroadcastChannel | null>(null);
  const popup = useRef<Window | null>(null);
  const current = useRef(look);
  current.current = look;
  useEffect(() => {
    const bus = new BroadcastChannel(channel.current);
    bc.current = bus;
    bus.onmessage = (e) => {
      if (e.data === 'ready') bus.postMessage({ look: current.current });
    };
    return () => {
      bus.close();
      popup.current?.close();
    };
  }, []);
  useEffect(() => {
    bc.current?.postMessage({ look });
  }, [look]);
  async function open() {
    if (popup.current && !popup.current.closed) {
      popup.current.close();
      return;
    }
    try {
      const pip = (window as any).documentPictureInPicture;
      if (!pip) {
        setNote('항상 위에 띄우려면 데스크톱 Chrome 또는 Edge로 열어 주세요.');
        return;
      }
      const win = await pip.requestWindow({ width: 270, height: 246 });
      popup.current = win;
      setNote('펫 창 닫기');
      const frame = win.document.createElement('iframe');
      frame.title = '데스크톱 강아지';
      frame.src = '/?float=' + channel.current;
      frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0';
      win.document.body.appendChild(frame);
      win.addEventListener('pagehide', () => setNote(''), { once: true });
    } catch {
      setNote('이 브라우저에서 펫 창을 열 수 없어요.');
    }
  }
  return (
    <div className="overlay-control">
      <button onClick={open}>{note === '펫 창 닫기' ? note : '↗ 다른 앱 위에 펫 띄우기'}</button>
      {note && note !== '펫 창 닫기' && <small role="status">{note}</small>}
    </div>
  );
}
export function download(name: string, data: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
