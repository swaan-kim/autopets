import type { ReactNode } from 'react';

export const resultSections: Record<string, { format: string; views?: string[]; takeaway: string; done?: string; ask?: string }> = {
  'daily-plan': {
    format: '시간표 · 여유 시간', done: '시간표 1장', ask: '보고서 초안, 장보기, 산책. 3시간 안에 할 수 있게 하루 계획 짜줘.', views: ['하루 계획', '시간 배분'],
    takeaway: '보고서 초안부터 시작하고, 할 일 사이에 여유 35분을 나눠 뒀어요.',
  },
  'travel-plan': {
    format: '여행 동선', done: '1박 2일 일정', ask: '부산 1박 2일 여행 일정 짜줘. 대중교통으로 다닐 거야.', views: ['첫째 날', '둘째 날'],
    takeaway: '첫날은 바다와 전시를 보고, 다음 날은 전포를 들렀다가 부산역으로 돌아와요.',
  },
  'study-helper': {
    format: '개념 노트 · 복습', done: '노트와 확인 문제 3개', ask: '기회비용을 쉽게 설명하고 확인 문제 3개 내줘.', views: ['개념 정리', '복습 문제'],
    takeaway: '일상에서 마주치는 선택으로 개념을 이해하고, 문제를 푼 뒤 해설을 확인해요.',
  },
  'review-helper': {
    format: '문제 묶음 · 복습 일정', done: '문제 10개 저장', ask: '방금 공부한 내용으로 문제 10개 내줘.', views: ['다음 복습', '저장한 묶음'],
    takeaway: '문제를 풀었던 채팅에서 다시 열고, 복습할 때가 된 문제부터 풀어요.',
  },
  'ui-webpage': {
    format: '서비스 소개 · 반응형 웹페이지', done: 'PC·휴대폰 화면', ask: '동아리 모임 관리 서비스 Planit의 소개 페이지 만들어줘.',
    takeaway: '첫 화면에 한 줄 소개와 시작 버튼을 두고, 휴대폰에서는 메뉴를 접어 한 줄로 보여 줘요.',
  },
  'marketing-copy': {
    format: '딸기라테 홍보 문구 · 포스터, SNS, 메뉴판', done: '문구 3종', ask: '봄 신메뉴 딸기라테를 포스터, SNS, 메뉴판에 쓸 문구로 써줘.',
    takeaway: '같은 딸기라테를 매장 포스터, SNS 게시물, 메뉴 보드에 맞춰 소개했어요.',
  },
  presentation: {
    format: '팀 중간보고 · HTML 슬라이드 4장', done: '슬라이드 4장', ask: '팀 프로젝트 중간보고를 슬라이드 4장으로 만들어줘.',
    takeaway: '목표부터 시안 진행 상황, 남은 과제와 다음 일정까지 네 장으로 구성했어요.',
  },
};

const day = [
  { time: '09:00', task: '보고서 초안', minutes: 90 },
  { time: '10:40', task: '장보기', minutes: 35 },
  { time: '11:30', task: '산책', minutes: 20 },
];
const bufferMinutes = 35;
const timeBudget = [...day, { task: '여유', minutes: bufferMinutes }];

const trip = {
  first: [
    { time: '10:00', title: '부산역', note: '짐 맡기고 출발' },
    { time: '11:20', title: '광안리', note: '바다 산책과 점심' },
    { time: '14:30', title: '전시 관람', note: '운영 시간·예매 확인' },
  ],
  second: [
    { time: '10:00', title: '전포 골목', note: '카페와 작은 가게' },
    { time: '12:00', title: '서면', note: '점심 후 이동' },
    { time: '13:30', title: '부산역', note: '열차 전 여유 30분' },
  ],
};

const questions = [
  { title: '책을 읽고 영화를 포기했다면?', answer: '영화에서 얻었을 즐거움이 기회비용이에요.' },
  { title: '친구를 만나려고 한 시간 일하는 걸 포기했다면?', answer: '시급이 1만 원이었다면, 일을 해서 받을 수 있던 1만 원이 기회비용이에요.' },
  { title: '포기한 선택지가 여러 개라면?', answer: '포기한 대안 중 가장 가치 있는 하나를 골라요.' },
];

// Wrong answers come back tomorrow and right ones after a few days, as the review helper schedules them.
const reviewSteps = [
  { when: '오늘', note: '10문제 풀이', state: 'done' },
  { when: '내일', note: '틀린 2문제 다시', state: 'next' },
  { when: '3일 뒤', note: '맞힌 8문제 확인', state: 'later' },
  { when: '그다음', note: '간격이 점점 늘어요', state: 'far' },
];
const batches = [
  { name: '기회비용', count: 10, right: 8, when: '내일 2', next: true },
  { name: '수요와 공급', count: 8, right: 6, when: '내일', next: false },
  { name: '한계효용', count: 6, right: 6, when: '5일 뒤', next: false },
];
const choices = ['책을 사는 데 쓴 돈', '영화에서 얻었을 즐거움', '책을 읽은 시간', '책과 영화 둘 다'];

function Sample({ kind, detail, title, meta, children }: { kind: string; detail: boolean; title: string; meta: string; children: ReactNode }) {
  const Surface = detail ? 'div' : 'span';
  const travelCover = kind === 'travel-plan' && !detail;
  return <Surface className="result-sample-art" data-sample-kind={kind} data-sample-view={detail ? 'detail' : 'full'}>
    <span className={`sample-heading ${travelCover ? 'sample-travel-cover' : ''}`}>
      {travelCover && <img className="sample-travel-photo" src="/assets/design-example-v1/gwangalli.webp" alt="해가 떠오르는 광안리 해변" title="Gregory Foster · CC BY 2.0" loading="lazy" />}
      <span className="sample-meta">{meta}</span>
      <strong className="sample-title">{title}</strong>
    </span>
    {children}
  </Surface>;
}

// These examples illustrate the bundled skills. They are authored, local content.
export function ResultSample({ kind, detail = false }: { kind: string; detail?: boolean }) {
  const mode = { kind, detail };
  switch (kind) {
    case 'daily-plan': {
      if (detail) return <Sample {...mode} title="할 일 145분, 여유 35분" meta="09:00–12:00">
        <span className="sample-budget" aria-hidden="true">{timeBudget.map(item => <span key={item.task} style={{ flexGrow: item.minutes }} />)}</span>
        <span className="sample-budget-key">
          {timeBudget.map(item => <span key={item.task}><strong>{item.minutes}분</strong>{item.task}</span>)}
        </span>
        <span className="sample-note">초안 뒤 10분, 장보기 뒤 15분, 마무리 전에 10분을 남겼어요.</span>
      </Sample>;
      const [first, ...next] = day;
      return <Sample {...mode} title="3시간 하루 계획" meta="09:00–12:00">
        <span className="sample-day-plan">
          <span className="sample-first-task">
            <small>{first.time} 시작</small>
            <strong>{first.task}</strong>
            <span className="sample-focus-time">{first.minutes}<small>분 집중</small></span>
          </span>
          <span className="sample-next-tasks" role="list">
            {next.map(item => <span role="listitem" key={item.task}>
              <time>{item.time}</time><strong>{item.task}</strong><small>{item.minutes}분</small>
            </span>)}
            <span className="sample-buffer" role="listitem"><strong>여유 시간</strong><small>{bufferMinutes}분</small></span>
          </span>
        </span>
        <span className="sample-day-footer">
          <span className="sample-day-caption"><b>시간 배분</b><small>할 일 145분 · 여유 35분</small></span>
          <span className="sample-budget" aria-label="보고서 90분, 장보기 35분, 산책 20분, 여유 35분">{timeBudget.map(item => <span key={item.task} style={{ flexGrow: item.minutes }} />)}</span>
        </span>
      </Sample>;
    }
    case 'travel-plan':
      return <Sample {...mode} title={detail ? '전포에서 부산역까지' : '부산 1박 2일'} meta={detail ? '둘째 날 · 대중교통' : '첫째 날 · 대중교통'}>
        <span className="sample-route" role="list">
          {(detail ? trip.second : trip.first).map(stop => <span className="sample-stop" role="listitem" key={stop.time}>
            <time className="sample-stop-time">{stop.time}</time>
            <span className="sample-stop-place"><strong>{stop.title}</strong><small>{stop.note}</small></span>
          </span>)}
        </span>
        {detail && <svg className="sample-map" viewBox="0 0 320 84" role="img" aria-label="전포 골목에서 서면을 지나 부산역으로 가는 길">
          <path className="sample-map-sea" d="M0 66 Q70 50 150 62 T320 52 V84 H0Z" />
          <path className="sample-map-road" d="M34 30 C86 8 118 54 164 36 S246 14 288 40" />
          {[[34, 30, '전포 골목'], [164, 36, '서면'], [288, 40, '부산역']].map(([x, y, name]) => <g key={name}>
            <circle cx={x} cy={y} r="6" /><text x={x} y={Number(y) + 20} textAnchor="middle">{name}</text>
          </g>)}
        </svg>}
        <span className="sample-note">{detail ? '열차 시간에 맞춰 마지막 이동을 조정해요.' : '도착 뒤 바다와 전시를 순서대로 둘러봐요.'}</span>
        {!detail && <small className="sample-photo-credit">광안리 사진 · Gregory Foster · CC BY 2.0</small>}
      </Sample>;
    case 'study-helper':
      if (detail) return <Sample {...mode} title="기회비용 복습" meta="문제 3개 · 눌러서 해설 보기">
        <div className="sample-quiz">
          <div className="sample-choice">
            <strong><b>1.</b> 책을 읽느라 영화를 포기했다면, 기회비용은?</strong>
            <ol>{choices.map((choice, index) => <li key={choice} data-correct={index === 1 || undefined}><span aria-hidden="true">{'①②③④'[index]}</span>{choice}{index === 1 && <em>정답</em>}</li>)}</ol>
            <p>고르지 않은 것 가운데 가장 좋은 대안, 영화에서 얻었을 즐거움이에요.</p>
          </div>
          {questions.slice(1).map(question => <details key={question.title}>
            <summary>{question.title}</summary>
            <p>{question.answer}</p>
          </details>)}
        </div>
      </Sample>;
      return <Sample {...mode} title="기회비용" meta="경제 개념 노트">
        <span className="sample-definition">선택 때문에 놓친 <strong>가장 좋은 대안</strong>의 가치예요.</span>
        <span className="sample-study-pair">
          <span>
            <span className="sample-book" aria-hidden="true" />
            <span><small>고른 것</small><strong>책 읽기</strong></span>
          </span>
          <span>
            <span className="sample-film" aria-hidden="true" />
            <span><small>놓친 것</small><strong>영화 보기</strong></span>
          </span>
        </span>
        <span className="sample-note-rows">
          <span><b>왜 중요해요?</b><span>돈만이 아니라 시간과 즐거움도 비용으로 볼 수 있어요.</span></span>
          <span><b>헷갈리는 점</b><span>포기한 것 전부가 아니라, 그중 가장 좋은 하나만 세요.</span></span>
        </span>
        <span className="sample-summary"><b>한 줄 요약</b>기회비용 = 포기한 최선의 대안의 가치</span>
      </Sample>;
    case 'review-helper':
      if (detail) return <Sample {...mode} title="문제 묶음 3개" meta="다음 복습 · 내일 2문제">
        <span className="sample-batches" role="list">
          {batches.map(batch => <span role="listitem" key={batch.name}>
            <span className="sample-batch-name"><strong>{batch.name}</strong><small>{batch.count}문제 · 지난번 {batch.right}/{batch.count}</small></span>
            <span className="sample-batch-bar" aria-hidden="true"><i style={{ width: `${batch.right / batch.count * 100}%` }} /></span>
            <em data-next={batch.next || undefined}>{batch.when}</em>
          </span>)}
        </span>
        <span className="sample-note">복습할 때가 된 묶음부터, 문제를 풀었던 Codex 채팅에서 다시 풀어요.</span>
      </Sample>;
      return <Sample {...mode} title="틀린 2문제는 내일 다시" meta="경제 개념 · 기회비용 · 8/10 정답">
        <span className="sample-review-score">
          <span><strong>8<span className="sample-score-total">/10</span></strong>맞힌 문제</span>
          <span data-again=""><strong>2</strong>다시 볼 문제</span>
        </span>
        <span className="sample-review-again">
          <small>내일 다시 물어볼 문제</small>
          <span><b>4</b><span>기회비용에는 시간도 들어가나요?</span></span>
          <span><b>7</b><span>매몰비용과는 무엇이 다른가요?</span></span>
        </span>
        <span className="sample-review-track" role="list" aria-label="복습 일정">
          {reviewSteps.map(step => <span role="listitem" key={step.when} data-step={step.state}><i aria-hidden="true" /><strong>{step.when}</strong><small>{step.note}</small></span>)}
        </span>
      </Sample>;
    default:
      return null;
  }
}
