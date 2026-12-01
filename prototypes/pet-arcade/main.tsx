import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { setSoftMotion } from '../../apps/desktop/src/features/pets/usePetSoftBody';
import { Hearing } from './hearing';
import { Workshop } from './workshop';
import { Focus, ReturnCredits } from './focus';
import { Coach } from './coach';
import { FloatingDog, OverlayButton, initial } from './shared';
import './style.css';

const rooms = [
  { id: 'hearing', name: '귀 밝은 강아지', Page: Hearing },
  { id: 'workshop', name: '소품 공방', Page: Workshop },
  { id: 'focus', name: '집중 강아지', Page: Focus },
  { id: 'coach', name: '눈썰미 강아지', Page: Coach },
];
function roomId() {
  return rooms.find((x) => '#' + x.id === location.hash)?.id ?? 'hearing';
}
function Arcade() {
  const [id, setId] = useState(roomId);
  const [look, show] = useState(initial);
  useEffect(() => {
    const go = () => setId(roomId());
    window.addEventListener('hashchange', go);
    return () => window.removeEventListener('hashchange', go);
  }, []);
  const { Page } = rooms.find((x) => x.id === id)!;
  return (
    <>
      <ReturnCredits />
      <header className="mast">
        <b>
          AutoPets<span> 작은 개의 작업실</span>
        </b>
        {id !== 'hearing' && <OverlayButton look={look} />}
      </header>
      <nav aria-label="체험 선택">
        {rooms.map((r) => (
          <a href={'#' + r.id} key={r.id} aria-current={r.id === id ? 'page' : undefined}>
            {r.name}
          </a>
        ))}
      </nav>
      <main key={id}>
        <Page show={show} />
      </main>
    </>
  );
}
setSoftMotion(true);
const channel = new URLSearchParams(location.search).get('float');
createRoot(document.querySelector('#root')!).render(channel ? <FloatingDog channel={channel} /> : <Arcade />);
