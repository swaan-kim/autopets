import { useState } from 'react';
import './skill-result-examples.css';

const editions = [
  { label: '매장 포스터', title: '딸기를 듬뿍 담은 봄 라테', text: '으깬 생딸기 위에 차가운 우유를 부었어요. 봄 신메뉴 딸기라테를 매장에서 만나보세요.', action: '메뉴 보기' },
  { label: 'SNS 게시물', title: '오늘은 딸기로 물든 오후', text: '우유에 딸기가 천천히 번져요. 한 모금 마시기 전에 가볍게 저어 보세요.', action: '매장 위치 보기' },
  { label: '메뉴 보드', title: '생딸기 라테', text: '딸기 과육과 우유를 담은 차가운 봄 음료예요. 한 잔에 5,500원이에요.', action: '음료 고르기' },
];
const menuRows: [string, string, boolean][] = [['생딸기 라테', '5,500', true], ['아메리카노', '4,000', false], ['바닐라 라테', '5,000', false]];
const reportSections = ['목표', '진행 현황', '남은 과제', '다음 일정'];

export const skillExamplePages: Partial<Record<string, string[]>> = {
  'marketing-copy': editions.map(edition => edition.label),
  'ui-webpage': ['PC', '휴대폰'],
  presentation: reportSections,
};
export const firstExamplePage = (_role: string) => 0;

function CafeExample({ page, compact }: { page: number; compact: boolean }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const edition = editions[page] ?? editions[0];
  const photo = !photoFailed && <img src="/assets/design-example-v1/strawberry-latte.webp" alt="딸기 과육과 우유가 층을 이룬 딸기라테" onError={() => setPhotoFailed(true)} />;
  return <span className="cafe-example" data-edition={page}>
    {page === 1 ? <span className="cafe-post">
      <span className="cafe-post-head"><i aria-hidden="true">여울</i><span><b>yeoul.coffee</b><small>여울 커피</small></span></span>
      <span className="cafe-post-photo">{photo}</span>
      <span className="cafe-post-actions" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 20 4.5 12.5C-1 7 6 1 12 7c6-6 13 0 7.5 5.5Z" /></svg>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M20.5 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5A8.5 8.5 0 1 1 20.5 11.5Z" /></svg>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M6 3h12v18l-6-4-6 4Z" /></svg>
      </span>
      <span className="cafe-post-text"><b>yeoul.coffee</b> {edition.title}. {edition.text}</span>
      <span className="cafe-post-tags">#딸기라테 #봄신메뉴 #여울커피</span>
    </span> : page === 2 ? <span className="cafe-board">
      <span className="cafe-board-head"><b>여울 커피</b><span>봄 메뉴</span></span>
      {menuRows.map(([name, price, fresh]) => <span className="cafe-board-row" key={name} data-new={fresh || undefined}><b>{name}{fresh && <em>새 메뉴</em>}</b><span>{price}</span></span>)}
      <span className="cafe-board-note">딸기 과육과 우유를 담은 차가운 봄 음료예요.</span>
    </span> : <span className="cafe-print">
      <span className="cafe-print-type">
        <span className="cafe-brand">여울 커피</span>
        <strong>{edition.title}</strong>
        <span className="cafe-foot">봄 신메뉴 <span>딸기 과육과 우유</span></span>
      </span>
      {photo}
      <span className="cafe-price" aria-hidden="true"><b>5,500</b>원</span>
    </span>}
    {!compact && <span className="cafe-copy">
      <span><b>제목</b><span>{edition.title}</span></span>
      <span><b>소개글</b><span>{edition.text}</span></span>
      <span><b>버튼 문구</b><span>{edition.action}</span></span>
    </span>}
  </span>;
}

// A service landing page the way this pet's skill builds one: a menu, one clear headline with a
// start button, a glimpse of the product and three features. Drawn in markup, so it stays sharp at
// any size; the same page reflows inside the phone frame.
const siteTasks: [string, boolean][] = [['장소 예약', true], ['참석 투표', true], ['준비물 나누기', true], ['회비 정산', false]];
const siteFeatures = [['일정 투표', '되는 날을 한 번에 모아요'], ['준비물 나누기', '누가 무엇을 챙길지 정해요'], ['회비 정산', '낸 사람과 남은 금액을 봐요']];

function WebExample({ mobile }: { mobile: boolean }) {
  return <span className="web-example" data-device={mobile ? 'mobile' : 'desktop'}>
    <span className="web-frame">
      {!mobile && <span className="web-bar" aria-hidden="true"><i /><i /><i /><span>planit.example</span></span>}
      <span className="web-site">
        <span className="site-nav">
          <b className="site-logo"><i aria-hidden="true" />Planit</b>
          <span className="site-menu"><em>홈</em><em>기능</em><em>사용법</em><em>소개</em></span>
          <span className="site-actions"><em>로그인</em><strong>시작하기</strong></span>
        </span>
        <span className="site-hero">
          <span className="site-copy">
            <small>동아리 모임을 한곳에서</small>
            <strong>모임 준비,<br />Planit으로 끝내요</strong>
            <span>일정부터 회비까지 한곳에서 함께 챙겨요.</span>
            <span className="site-cta"><b>무료로 시작하기 →</b><em>둘러보기</em></span>
          </span>
          <span className="site-panel" aria-hidden="true">
            <span className="site-panel-head">이번 주 모임<small>3 / 4 완료</small></span>
            <span className="site-panel-date"><span><small>수</small><b>10</b></span><span><small>목</small><b>11</b></span><span data-selected=""><small>금</small><b>12</b></span><span><small>토</small><b>13</b></span></span>
            <span className="site-bar"><i /></span>
            {siteTasks.map(([name, done]) => <span className="site-row" key={name} data-done={done || undefined}><i />{name}</span>)}
          </span>
        </span>
        <span className="site-features">{siteFeatures.map(([name, note], index) => <span key={name}><i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{index === 0 ? <><rect x="4" y="6" width="16" height="14" rx="2"/><path d="M4 10h16M8 3v5m8-5v5m-7 7 2 2 4-4"/></> : index === 1 ? <><path d="m4 8 8-4 8 4v10l-8 4-8-4Z"/><path d="m4 8 8 4 8-4m-8 4v10"/></> : <><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18m-5 4h2"/></>}</svg></i><b>{name}</b><small>{note}</small></span>)}</span>
      </span>
    </span>
  </span>;
}

const statusRows = [
  ['메인 화면', '완료'], ['작업 목록', '완료'], ['상세 화면', '검토 중'],
];
const remainingRows = [
  ['문구 정리', '상세 화면의 버튼 이름 확정', '6월 10일까지'], ['사용성 확인', '작업을 찾는 순서 점검', '6월 11일까지'],
];
const scheduleRows = [
  ['6월 10일', '상세 시안 검토', '화요일'], ['6월 12일', '세 화면 최종 공유', '목요일'],
];
const screens = ['메인 화면', '작업 목록', '상세 화면'];
const slideTitles = ['팀 작업을 한눈에 보는 화면', '시안 3개 중 2개를 완성했어요', '상세 화면의 두 가지를 점검해요', '6월 12일에 세 화면을 공유해요'];

function ReportSlide({ page, compact }: { page: number; compact: boolean }) {
  const rows = page === 1 ? statusRows : page === 2 ? remainingRows : scheduleRows;
  const done = statusRows.filter(([, value]) => value === '완료').length;
  // Each slide carries one picture of its point, so the middle of the slide is never empty.
  return <span className="report-deck">
    {compact && <span className="report-mini-pages" aria-hidden="true">{reportSections.map((label, index) => <span key={label} data-active={page === index || undefined}><span className="report-mini-slide" data-mini-slide={index}><i /><i /><i /></span><small>{index + 1} · {label}</small></span>)}</span>}
    <span className="report-slide-frame"><span className="report-slide" data-slide={page}>
      <span className="report-mast"><b>팀 프로젝트 중간보고</b><span>{String(page + 1).padStart(2, '0')} / 04</span></span>
      {page === 0 ? <span className="report-cover-body">
        <span className="report-cover-copy">
          <strong className="report-title">{slideTitles[page]}</strong>
          <span className="report-goal">메인·목록·상세 화면의 첫 시안을 팀에 공유해요.</span>
          <span className="report-byline">디자인 2팀 · 6월 중간보고</span>
        </span>
        <span className="report-screens" aria-hidden="true">{screens.map(name => <span key={name}><span className="report-wireframe"><i /><i /><i /></span>{name}</span>)}</span>
      </span> : <>
        <strong className="report-title">{slideTitles[page]}</strong>
        {page === 1 && <span className="report-meter"><b>{done} / {statusRows.length} 완료</b><span aria-hidden="true"><i style={{ width: `${done / statusRows.length * 100}%` }} /></span></span>}
        <span className="report-rows" data-kind={page === 1 ? 'status' : page === 2 ? 'todo' : 'schedule'}>{rows.map(([label, value, extra]) => <span key={label} data-complete={value === '완료' || undefined}>
          {page === 1 && <span className="report-wireframe" aria-hidden="true"><i /><i /><i /></span>}
          <b>{label}</b><span>{value}</span>{extra && <small>{extra}</small>}
        </span>)}</span>
      </>}
    </span></span>
  </span>;
}

export function SkillResultExample({ role, page, compact }: { role: string; page: number; compact: boolean }) {
  return <span className="result-thumbnail skill-result-example" data-sample-kind={role}>
    {role === 'marketing-copy' && <CafeExample page={page} compact={compact} />}
    {role === 'ui-webpage' && <WebExample mobile={page === 1} />}
    {role === 'presentation' && <ReportSlide page={page} compact={compact} />}
  </span>;
}
