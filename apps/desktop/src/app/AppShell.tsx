import { useRef, type ReactNode } from 'react';
import { setSoftMotion, useSoftMotion } from '../features/pets/usePetSoftBody';
import { isDesktop } from '../bridge/command';

export type ManagerSection = 'home' | 'pets' | 'catalog' | 'saved' | 'connection' | 'assistance' | 'intro' | 'roles';
const sectionNames: Record<ManagerSection, string> = { home: '홈', pets: '내 작업', catalog: '펫 고르기', saved: '내 펫', connection: '연결 설정', assistance: '자동 도움', intro: '소개 자료', roles: '역할과 내 펫' };
function NavigationIcon({ section }: { section: ManagerSection }) {
  const paths: Record<ManagerSection, ReactNode> = {
    home: <><path d="M4 11 12 4l8 7v9H4z" /><path d="M9 20v-6h6v6" /></>,
    pets: <><rect x="4" y="4" width="16" height="17" rx="3" /><path d="m8 10 2 2 5-5M8 16h8" /></>,
    catalog: <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></>,
    saved: <path d="m12 3 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" />,
    connection: <><path d="m9 15 6-6M8 17l-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0M16 7l1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" transform="translate(1 -1) scale(.9)" /></>,
    assistance: <path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z" />,
    intro: <><rect x="4" y="3" width="16" height="18" rx="3" /><path d="M8 8h8M8 12h8M8 16h4" /></>,
    roles: <><circle cx="12" cy="8" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2" /></>,
  };
  return <svg className="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[section]}</svg>;
}
export function AppShell({ settings, bound, disconnected, busy, error, onNavigate, onQuit, children, dialogs }: { settings: ManagerSection; bound: number; disconnected: boolean; busy: boolean; error: string; onNavigate: (section: ManagerSection) => void; onQuit: () => void; children: ReactNode; dialogs: ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const softMotion = useSoftMotion();
  const navigation = (section: ManagerSection) => <button key={section} className={`nav-item ${settings === section ? 'active' : ''}`} disabled={busy} aria-label={sectionNames[section]} aria-current={settings === section ? 'page' : undefined} onClick={() => { onNavigate(section); if (menu.current) menu.current.open = false; }}><NavigationIcon section={section} /><span className="nav-text">{sectionNames[section]}</span>{section === 'pets' && bound > 0 && <span className="nav-count" aria-label={`연결한 펫 ${bound}마리`}>{bound}</span>}</button>;
  return <div className="app-shell">
    <a className="skip-to-content" href="#main-content">본문으로 건너뛰기</a>
    <header className="app-header">
      <button type="button" className="brand brand-home" disabled={busy} aria-label="AutoPets 홈으로" aria-current={settings === 'home' ? 'page' : undefined} onClick={() => { onNavigate('home'); if (menu.current) menu.current.open = false; }}><img className="brand-logo" src="/assets/brand/autopets-logo.svg" alt="" width="142" height="33" /></button>
      <nav aria-label="앱 메뉴">{settings !== 'home' && navigation('catalog')}{navigation('pets')}</nav>
      <details className="app-settings" ref={menu} onKeyDown={event => { if (event.key === 'Escape' && menu.current) { menu.current.open = false; menu.current.querySelector('summary')?.focus(); } }}>
        <summary>설정</summary><div className="settings-menu">{navigation('connection')}{navigation('assistance')}{navigation('intro')}{navigation('roles')}<label className="settings-trial" data-agent-id="settings.soft-motion"><input type="checkbox" checked={softMotion} onChange={event => setSoftMotion(event.target.checked)} /><span>펫 귀·꼬리 움직임<small>시험 기능</small></span></label><span className={`connection-pill ${disconnected ? 'offline' : ''}`}>{!isDesktop ? '미리보기 · 연결 없음' : disconnected ? '앱 연결 확인 필요' : '앱 실행 중'}</span><button className="text-button" disabled={!isDesktop || busy} onClick={onQuit}>AutoPets 종료</button><span className="version">이 PC에 저장돼요 · 0.1</span></div>
      </details>
    </header>
    <main className="main-content" id="main-content" tabIndex={-1}>
      {error && <div className="error" role="alert">{error}</div>}{children}
    </main>{dialogs}
  </div>;
}
