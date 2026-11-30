import { useEffect, useId, useRef, useState } from 'react';
import { Pet, type PetMotion } from './Pet';
import type { PetCatalogEntry } from './petCatalog';
import { SourceLogo, skillSourceFor } from './PetSkillSource';
import { CompanionPet } from './CompanionPet';
import { SkillResultExample, firstExamplePage, skillExamplePages } from './SkillResultExamples';
import { ResultSample, resultSections } from './ResultSamples';
import type { CompanionState } from './companionMotion';
import type { PetMotionInput } from './petMotionInput';
import './visual-cards.css';
import './result-preview.css';

// Presentation only: a prop describes the role, never a connected or running tool.
export function TaskPetArt({
  entry, motion = 'idle', paused = true, small = false, state, runKey,
  interactive = true, example = false, motionInput, soft = false, showOriginBadge = true,
}: {
  entry?: PetCatalogEntry; motion?: PetMotion; paused?: boolean; small?: boolean;
  state?: CompanionState; runKey?: string; interactive?: boolean; example?: boolean;
  motionInput?: PetMotionInput; soft?: boolean; showOriginBadge?: boolean;
}) {
  const id = useId().replace(/:/g, '');
  const role = entry?.id ?? 'ui-webpage';
  const root = useRef<HTMLSpanElement>(null);
  const [hovered, setHovered] = useState(false);
  const [interaction, setInteraction] = useState(0);
  const companion = Boolean(entry);
  const companionView: CompanionState = state ?? ({ idle: 'idle', research: 'planning', thinking: 'planning', writing: 'working', tool: 'working', dizzy: 'waiting', celebrate: 'complete', angry: 'error' } as const)[motion];
  useEffect(() => {
    if (!companion || !interactive) return;
    // Listen on the existing button/card: keep its click and keyboard semantics.
    const target = root.current?.closest('button, .workspace-role-card, .workspace-saved-card') ?? root.current;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const enter = () => { clearTimeout(timer); timer = setTimeout(() => { setHovered(true); setInteraction(value => value + 1); }, 350); };
    const leave = () => { clearTimeout(timer); setHovered(false); };
    const touch = () => setInteraction(value => value + 1);
    target?.addEventListener('pointerenter', enter); target?.addEventListener('pointerleave', leave);
    target?.addEventListener('focusin', enter); target?.addEventListener('focusout', leave); target?.addEventListener('pointerdown', touch);
    return () => { clearTimeout(timer); target?.removeEventListener('pointerenter', enter); target?.removeEventListener('pointerleave', leave); target?.removeEventListener('focusin', enter); target?.removeEventListener('focusout', leave); target?.removeEventListener('pointerdown', touch); };
  }, [companion, interactive]);
  return <span ref={root} className={`task-pet-art ${small ? 'compact' : ''}`} data-role={role} data-companion={companion} data-companion-state={companionView}>
    {companion ? <CompanionPet state={companionView} paused={paused && !hovered} runKey={runKey} interaction={interaction} example={example} motionInput={motionInput} soft={soft} /> : <Pet motion={motion} paused={paused} />}
    <svg className="task-pet-prop" viewBox="0 0 96 88" aria-hidden="true">
      <defs><linearGradient id={`${id}-paper`} x2=".8" y2="1"><stop stopColor="#fffef9" /><stop offset="1" stopColor="#e1e7d7" /></linearGradient><linearGradient id={`${id}-body`} x2=".8" y2="1"><stop stopColor="#679482" /><stop offset="1" stopColor="#274f43" /></linearGradient></defs>
      <ellipse cx="49" cy="79" rx="35" ry="5" fill="#173a2c" opacity=".12" />
      {role === 'daily-plan' ? <g transform="rotate(-8 48 45)"><rect x="24" y="10" width="49" height="65" rx="8" fill={`url(#${id}-body)`} /><rect x="29" y="16" width="39" height="53" rx="4" fill={`url(#${id}-paper)`} /><rect x="38" y="6" width="20" height="13" rx="5" fill="#caaa68" /><path d="m35 31 3 3 5-6m-8 20 3 3 5-6m-8 20 3 3 5-6M49 31h12M49 48h12M49 65h9" fill="none" stroke="#5e806e" strokeWidth="3" strokeLinecap="round" /></g>
      : role === 'travel-plan' ? <g><path d="m11 26 23-9 26 8 25-9v54l-25 8-26-8-23 9z" fill={`url(#${id}-paper)`} stroke="#b5c5b8" strokeWidth="2" /><path d="M34 18v51m26-43v50M19 54l18-12 15 13 20-20" fill="none" stroke="#90ad98" strokeWidth="3" strokeDasharray="4 4" /><path d="M77 26c0 9-13 23-13 23S51 35 51 26a13 13 0 0 1 26 0" fill="#db986e" /><circle cx="64" cy="25" r="5" fill="#fff9e8" /></g>
      : role === 'study-helper' || role === 'review-helper' ? <g><path d="M11 19q22-8 37 2 15-10 37-2v54q-21-6-37 2-16-8-37-2z" fill={`url(#${id}-body)`} /><path d="M17 13q17-4 31 5 14-9 31-5v52q-16-4-31 5-15-9-31-5z" fill={`url(#${id}-paper)`} /><path d="M48 20v48M25 28l14 3m-14 10 14 3m-14 10 14 3m18-26 14-3m-14 16 14-3m-14 16 14-3" stroke="#aabca7" strokeWidth="2" strokeLinecap="round" /></g>
      : role === 'marketing-copy' ? <g transform="rotate(5 48 45)"><rect x="16" y="17" width="51" height="58" rx="7" fill={`url(#${id}-paper)`} stroke="#c3cebb" /><path d="M26 31h30M26 42h25M26 53h29M26 64h17" stroke="#a8bda7" strokeWidth="3" strokeLinecap="round" /><g transform="rotate(24 68 40)"><rect x="63" y="8" width="12" height="54" rx="3" fill="#d2ad60" /><path d="m63 61 6 14 6-14" fill="#e6c9a0" /><path d="m66 69 3 6 3-6" fill="#466156" /><path d="M69 14v44" stroke="#f5dca5" strokeWidth="3" /></g></g>
      : role === 'presentation' ? <g><path d="M46 56 26 80m22-24 22 24" stroke="#a5b2a0" strokeWidth="5" strokeLinecap="round" /><rect x="10" y="13" width="76" height="51" rx="6" fill={`url(#${id}-body)`} /><rect x="15" y="18" width="66" height="40" rx="3" fill={`url(#${id}-paper)`} /><path d="M23 28h39" stroke="#789482" strokeWidth="4" strokeLinecap="round" /><rect x="23" y="40" width="11" height="10" rx="2" fill="#ccaa68" /><rect x="39" y="35" width="11" height="15" rx="2" fill="#a7bba1" /><rect x="55" y="31" width="11" height="19" rx="2" fill="#618a75" /></g>
      : <g><rect x="15" y="13" width="68" height="48" rx="6" fill={`url(#${id}-body)`} /><rect x="20" y="18" width="58" height="37" rx="3" fill="#e8efe0" /><rect x="27" y="25" width="26" height="5" rx="2" fill="#799b87" /><rect x="27" y="35" width="22" height="12" rx="3" fill="#b1c6ae" /><rect x="55" y="25" width="16" height="22" rx="3" fill="#d3b47b" /><path d="M15 61h68l10 11q0 5-8 5H13q-8 0-8-5z" fill="#b5c2b2" /><path d="M39 63h20l4 5H35z" fill="#839a87" /></g>}
    </svg>
    {entry && showOriginBadge && <span className="pet-origin-badge" title={skillSourceFor(entry).source ? 'GitHub에 공개된 스킬 기반' : 'AutoPets 자체 제작'}><SourceLogo external={!!skillSourceFor(entry).source} /></span>}
  </span>;
}
function ResultArtwork({ entry, page, compact = false }: { entry: PetCatalogEntry; page: number; compact?: boolean }) {
  if (skillExamplePages[entry.id]) return <SkillResultExample role={entry.id} page={page} compact={compact} />;
  const detail = page === 1;
  const Surface = detail ? 'div' : 'span';
  return <Surface className={`result-thumbnail sample-output sample-${entry.id}`}>
    {resultSections[entry.id] ? <ResultSample kind={entry.id} detail={detail} /> : <span className="result-thumbnail-fallback">{entry.output}</span>}
  </Surface>;
}

// A static, local design sample for discovery. The detail gallery remains the
// authored, interactive example for its own request; no AI run is implied.
const generatedCatalogExamples: Partial<Record<string, { alt: string; format: string }>> = {
  'travel-plan': { alt: '부산 1박 2일 여행 일정. 첫날 해운대와 광안리, 둘째 날 태종대와 국제시장.', format: '1박 2일 · 여행 동선' },
  'study-helper': { alt: '기회비용 개념과 선택 사례를 보여 주는 학습 노트.', format: '개념 노트 · 학습 예시' },
  'review-helper': { alt: '이번 주 복습 현황 75퍼센트, 복습 완료와 오답 및 아직 복습하지 않은 문제 목록.', format: '복습 기록 · 오답 목록' },
  'ui-webpage': { alt: '가상의 일정 관리 서비스 Planit의 데스크톱 및 모바일 반응형 웹페이지.', format: '서비스 소개 · 반응형 웹페이지' },
  'marketing-copy': { alt: '바닐라 라테 신메뉴 홍보 포스터와 SNS 소개 문구.', format: '신메뉴 홍보 · 포스터와 소개글' },
  presentation: { alt: '코딩 동아리 신입 모집 발표자료 표지와 동아리 소개, 활동 내용, 모집 안내 슬라이드.', format: '동아리 신입 모집 · 슬라이드 4장' },
};

function CatalogResultPreview({ entry }: { entry: PetCatalogEntry }) {
  const [imageFailed, setImageFailed] = useState(false);
  const sample = generatedCatalogExamples[entry.id];
  const generated = sample && !imageFailed;
  const format = generated ? sample.format : resultSections[entry.id]?.format ?? entry.output;
  return <span className="role-result-preview visual-result-preview designed-result" data-evidence="design-example">
    {generated ? <span className="result-thumbnail generated-result-thumbnail" data-sample-kind={entry.id}>
      <img src={`/assets/design-example-v2/${entry.id}.webp`} alt={sample.alt}
        width={960} height={600} loading="lazy" decoding="async" onError={() => setImageFailed(true)} />
    </span> : <ResultArtwork entry={entry} page={firstExamplePage(entry.id)} compact />}
    <span className="result-card-label"><span>{format}</span><small>예시</small></span>
  </span>;
}

export function ResultPreview({ entry, compact = false }: { entry: PetCatalogEntry; compact?: boolean }) {
  const [page, setPage] = useState(() => firstExamplePage(entry.id));
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => { setPage(firstExamplePage(entry.id)); setOpen(false); }, [entry.id]);
  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    element.showModal();
    close.current?.focus();
    return () => { element.close(); trigger.current?.focus(); };
  }, [open]);

  const sections = resultSections[entry.id];
  const format = sections?.format ?? entry.output;
  if (compact) return <CatalogResultPreview key={entry.id} entry={entry} />;

  const pages = skillExamplePages[entry.id] ?? sections?.views ?? [];
  const viewPicker = pages.length > 1 && <div className="result-gallery-views example-page-picker" role="group" aria-label="미리보기 화면"
    onKeyDown={event => {
      const keys: Record<string, number> = { ArrowLeft: Math.max(0, page - 1), ArrowRight: Math.min(pages.length - 1, page + 1), Home: 0, End: pages.length - 1 };
      if (!(event.key in keys)) return;
      event.preventDefault();
      const next = keys[event.key];
      setPage(next);
      event.currentTarget.querySelectorAll('button')[next]?.focus();
    }}>
    {pages.map((label, index) => <button type="button" key={label} aria-pressed={page === index} onClick={() => setPage(index)}>{label}</button>)}
  </div>;
  return <figure className="result-preview visual-result-preview designed-result"
    aria-label={`${entry.name} 결과 예시`} data-evidence="design-example">
    <div className="result-preview-toolbar">
      {viewPicker || <span className="result-preview-caption">결과 미리보기</span>}
      <button type="button" ref={trigger} className="result-live-open" onClick={() => setOpen(true)}>크게 보기 ↗</button>
    </div>
    {/* The request that was typed, and what came out of it. The request is the pet's own example text. */}
    <div className="example-flow" data-agent-id="pet-selection.detail.example-flow">
      <div className="example-ask"><small>이렇게 말하면</small><p>{sections?.ask ?? entry.example}</p></div>
      <span className="example-arrow" aria-hidden="true">→</span>
      <div className="example-result">
        <div className="example-result-head"><small>이렇게 만들어져요</small>{sections?.done && <span className="example-done">✓ {sections.done} 완성</span>}</div>
        <ResultArtwork entry={entry} page={page} />
      </div>
    </div>
    <figcaption><span>{format}</span><small>디자인 예시</small></figcaption>
    {open && <dialog ref={dialog} className="result-example-dialog"
      aria-label={`${entry.name} 디자인 예시`}
      onCancel={() => setOpen(false)}
      onClick={event => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) setOpen(false);
      }}>
      <div className="result-example-bar">
        <strong>{entry.name} · 디자인 예시</strong>
        <button type="button" ref={close} onClick={() => setOpen(false)}>닫기 ×</button>
      </div>
      {viewPicker && <div className="result-example-nav">{viewPicker}</div>}
      <div className="result-example-full"><ResultArtwork entry={entry} page={page} /></div>
    </dialog>}
  </figure>;
}
