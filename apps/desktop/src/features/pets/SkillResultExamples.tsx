import { useState } from 'react';
import './skill-result-examples.css';

const editions = [
  { label: '매장 포스터', title: '딸기를 듬뿍 담은 봄 라테', text: '으깬 딸기 위에 차가운 우유를 부었어요. 봄 신메뉴 딸기라테를 매장에서 만나보세요.', action: '메뉴 보기' },
  { label: 'SNS 게시물', title: '오늘은 딸기로 물든 오후', text: '우유에 딸기가 천천히 번져요. 한 모금 마시기 전, 가볍게 저어 보세요.', action: '매장 위치 보기' },
  { label: '메뉴 보드', title: '생딸기 라테', text: '딸기 과육과 우유를 담은 차가운 봄 음료예요. 한 잔에 5,500원이에요.', action: '음료 고르기' },
];
const reportSections = ['목표', '진행 현황', '남은 과제', '다음 일정'];

export const skillExamplePages: Partial<Record<string, string[]>> = {
  'marketing-copy': editions.map(edition => edition.label),
  'ui-webpage': ['PC', '휴대폰'],
  presentation: reportSections,
};
export const firstExamplePage = (role: string) => role === 'presentation' ? 1 : 0;

function CafeExample({ page, compact }: { page: number; compact: boolean }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const edition = editions[page] ?? editions[0];
  return <span className="cafe-example" data-edition={page}>
    <span className="cafe-print">
      <span className="cafe-print-type">
        <span className="cafe-brand">여울 커피</span>
        <strong>{edition.title}</strong>
        <span className="cafe-foot">{page === 2 ? '아이스 · 5,500원' : '봄 신메뉴 · 딸기라테'}</span>
      </span>
      {!photoFailed && <img src="/assets/design-example-v1/strawberry-latte.webp" alt="딸기 과육과 우유가 층을 이룬 딸기라테" onError={() => setPhotoFailed(true)} />}
    </span>
    {!compact && <span className="cafe-copy">
      <span><b>소개글</b><span>{edition.text}</span></span>
      <span><b>버튼 문구</b><span>{edition.action}</span></span>
    </span>}
  </span>;
}

// A real page, not a drawing: these are renders of the local open-campus page in
// public/assets/design-example-v1 (index.html), the kind of page this pet's skill is for.
function WebExample({ mobile }: { mobile: boolean }) {
  const [failed, setFailed] = useState(false);
  return <span className="web-example" data-device={mobile ? 'mobile' : 'desktop'}>
    <span className="web-frame">
      {!mobile && <span className="web-bar" aria-hidden="true"><i /><i /><i /><span>moru.example/open-campus</span></span>}
      {failed ? <span className="web-fallback"><b>모루 오픈캠퍼스</b>5월 22일 토요일 · 방문 안내</span>
        : <img src={`/assets/design-example-v1/${mobile ? 'mobile' : 'desktop'}.webp`} alt={`모루대학교 디자인학과 오픈캠퍼스 소개 페이지를 ${mobile ? '휴대폰' : 'PC'}에서 본 모습`} onError={() => setFailed(true)} />}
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

function ReportSlide({ page }: { page: number }) {
  const rows = page === 1 ? statusRows : page === 2 ? remainingRows : scheduleRows;
  const done = statusRows.filter(([, value]) => value === '완료').length;
  // Each slide carries one picture of its point, so the middle of the slide is never empty.
  return <span className="report-slide" data-slide={page}>
    <span className="report-mast"><b>팀 프로젝트 중간보고</b><span>{String(page + 1).padStart(2, '0')} / 04</span></span>
    <strong className="report-title">{slideTitles[page]}</strong>
    {page === 0 ? <>
      <span className="report-goal">메인·목록·상세 화면의 첫 시안을 팀에 공유해요.</span>
      <span className="report-screens" aria-hidden="true">{screens.map(name => <span key={name}><span className="report-wireframe"><i /><i /><i /></span>{name}</span>)}</span>
    </> : <>
      {page === 1 && <span className="report-meter"><b>{done} / {statusRows.length} 완료</b><span aria-hidden="true"><i style={{ width: `${done / statusRows.length * 100}%` }} /></span></span>}
      <span className="report-rows" data-kind={page === 1 ? 'status' : page === 2 ? 'todo' : 'schedule'}>{rows.map(([label, value, extra]) => <span key={label} data-complete={value === '완료' || undefined}>
        {page === 1 && <span className="report-wireframe" aria-hidden="true"><i /><i /><i /></span>}
        <b>{label}</b><span>{value}</span>{extra && <small>{extra}</small>}
      </span>)}</span>
    </>}
  </span>;
}

export function SkillResultExample({ role, page, compact }: { role: string; page: number; compact: boolean }) {
  return <span className="result-thumbnail skill-result-example" data-sample-kind={role}>
    {role === 'marketing-copy' && <CafeExample page={page} compact={compact} />}
    {role === 'ui-webpage' && <WebExample mobile={page === 1} />}
    {role === 'presentation' && <ReportSlide page={page} />}
  </span>;
}
