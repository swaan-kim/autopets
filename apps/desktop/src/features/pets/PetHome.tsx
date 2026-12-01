import { useRef, useState, type ReactNode } from 'react';
import { CompanionPet } from './CompanionPet';
import { DressedPets } from './usePetWorn';
import './pet-home.css';

// What the pet does, in the order a person meets it. Each line is something the app does today.
const steps = [
  ['고르고 맡겨요', '펫을 고르면 AI 채팅에 요청을 채워 줘요.'],
  ['끝나면 먼저 확인해요', '결과에 빈칸이 남았는지 세어 알려 줘요.'],
  ['잊을 때쯤 다시 불러요', '복습할 때가 되면 펫이 먼저 알려 줘요.'],
];

export function PetHome({ active, connectedCount, onBrowse, worn, children }: {
  active: boolean; connectedCount: number; onBrowse: () => void; worn?: Record<string, string>; children?: ReactNode;
}) {
  const choose = useRef<HTMLButtonElement>(null);
  const [interaction, setInteraction] = useState(0);
  const react = () => { setInteraction(value => value + 1); choose.current?.focus(); };
  return <section className="pet-home" aria-label="펫과 시작하기" data-agent-scope="home" data-agent-id="home.root">
    <div className="pet-home-start">
      <button type="button" className="pet-home-greeting" aria-label="펫에게 인사하고 펫 고르기" data-agent-id="home.greeting" onClick={react}>
        <DressedPets worn={worn}><CompanionPet state="idle" paused={!active} interaction={interaction} soft /></DressedPets>
      </button>
      <h1 data-agent-id="home.title">어떤 펫과 일할까요?</h1>
      <p className="pet-home-intro" id="home-codex-hint" data-agent-id="home.intro">펫을 고르고, 할 일은 쓰던 Codex에서 말해요.</p>
      <button type="button" ref={choose} className="button pet-home-find" aria-describedby="home-codex-hint" data-agent-id="home.choose-pet" onClick={onBrowse}>펫 고르기 <span aria-hidden="true">→</span></button>
      <p className="pet-home-connection" data-agent-id="home.connection" role="status" aria-live="polite" aria-atomic="true">{connectedCount ? `연결된 Codex 채팅 ${connectedCount}개` : '처음이라면 Codex에서 “AutoPets 켜줘”라고 말해보세요.'}</p>
      <ol className="pet-home-steps" aria-label="펫이 하는 일" data-agent-id="home.steps">
        {steps.map(([title, text], index) => <li key={title}><b aria-hidden="true">{index + 1}</b><strong>{title}</strong><span>{text}</span></li>)}
      </ol>
    </div>
    {children}
  </section>;
}
