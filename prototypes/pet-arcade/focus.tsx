import { useState, useEffect, useRef } from 'react';
import { useBook } from './recipes';
import { Dog, signal, type Look } from './shared';
import './focus.css';
import './focus-refinements.css';

type External = {
  active: boolean;
  since: number;
  minutes: number;
  strict: boolean;
  rest: number;
  returns: number;
};
function extension(op: string, settings: object = {}) {
  window.postMessage({ app: 'arcade-focus-request', op, ...settings }, location.origin);
}
// Award real browser returns even while the visitor is in a different room.
export function ReturnCredits() {
  const book = useBook();
  const tracking = !!book && book.recipe.trigger === 'returned' && book.done < book.recipe.count;
  useEffect(() => {
    if (!tracking) return;
    let baseline: number | null = null;
    const receive = (e: MessageEvent) => {
      if (e.source !== window || e.origin !== location.origin || e.data?.app !== 'arcade-focus-state') return;
      const count = e.data.state?.returns;
      if (!Number.isSafeInteger(count)) return;
      if (baseline !== null && count > baseline) {
        for (let i = 0; i < Math.min(5, count - baseline); i++) signal('returned');
      }
      baseline = count;
    };
    window.addEventListener('message', receive);
    const ask = () => extension('status');
    ask();
    const id = setInterval(ask, 1800);
    return () => {
      clearInterval(id);
      window.removeEventListener('message', receive);
    };
  }, [tracking]);
  return null;
}
export function Focus({ show }: { show: (v: Look) => void }) {
  const [live, setLive] = useState<External | null>(null);
  const [started, setStarted] = useState(false),
    [feed, setFeed] = useState(false),
    [rest, setRest] = useState(false);
  const [spent, setSpent] = useState(0),
    [returned, setReturned] = useState(false),
    [strict, setStrict] = useState(false);
  const [minutes, setMinutes] = useState(15),
    [suggestion, setSuggestion] = useState<number | null>(null);
  useEffect(() => {
    const read = () => {
      fetch('/api/focus-preferences')
        .then((r) => r.json())
        .then((r) => setSuggestion(r.minutes))
        .catch(() => {});
    };
    read();
    window.addEventListener('focus', read);
    return () => window.removeEventListener('focus', read);
  }, []);
  const [note, setNote] = useState(() => localStorage.getItem('arcade.focus.note') || '');
  const lastReturn = useRef<number | null>(null);
  useEffect(() => {
    const listener = (e: MessageEvent) => {
      if (
        e.source !== window ||
        e.origin !== location.origin ||
        e.data?.app !== 'arcade-focus-state' ||
        !e.data.state
      )
        return;
      const s = e.data.state as External;
      setLive(s);
      if (lastReturn.current !== null && s.returns > lastReturn.current) setReturned(true);
      if (s.since || !s.active) setReturned(false);
      lastReturn.current = s.returns;
    };
    window.addEventListener('message', listener);
    extension('status');
    const id = setInterval(() => extension('status'), 1200);
    return () => {
      clearInterval(id);
      window.removeEventListener('message', listener);
    };
  }, []);
  useEffect(() => {
    if (!started || !feed || rest || live?.active) return;
    let before = performance.now(),
      visible = !document.hidden;
    function tick() {
      const now = performance.now(),
        delta = now - before;
      before = now;
      if (visible) setSpent((t) => t + delta);
      visible = !document.hidden;
    }
    const id = setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [started, feed, rest, live?.active]);
  const real = !!live?.active;
  const seconds =
    real && live.since ? Math.max(0, (Date.now() - live.since) / 1000) : real ? 0 : spent / 1000;
  const limit = real ? live.minutes * 60 : 12;
  const tired = seconds >= limit,
    droop = seconds >= limit / 2;
  const breakTime = real ? Date.now() < live.rest : rest;
  const label = breakTime
    ? '같이 쉬는 중'
    : tired
      ? '슬슬 작업으로 돌아갈까요?'
      : droop
        ? '강아지가 꾸벅꾸벅 졸아요.'
        : returned
          ? '돌아왔네요!'
          : real || started
            ? '곁에서 기다릴게요.'
            : '작업을 맡겨 주세요.';
  const firstLine = note.trim().split(/\r?\n/)[0];
  const ticket = real ? '작업 탭' : firstLine ? Array.from(firstLine).slice(0, 14).join('') : '작업 메모';
  const look: Look = {
    state: returned && !feed ? 'complete' : 'idle',
    label,
    mood: breakTime ? 'nap' : tired ? 'sleepy' : droop ? 'drowsy' : returned ? 'fetch' : '',
    prop: tired ? '↶ ' + ticket : undefined,
  };
  useEffect(() => show(look), [label, look.mood, look.prop]);
  function goBack() {
    if (real) {
      extension('return');
      return;
    }
    if (tired) signal('returned');
    setReturned(true);
    setFeed(false);
    setSpent(0);
    setRest(false);
  }
  function begin() {
    setStarted(true);
    setReturned(false);
    setFeed(false);
    setRest(false);
    setSpent(0);
  }
  function prefs(s: boolean, m: number) {
    setStrict(s);
    setMinutes(m);
    if (live) {
      setLive({ ...live, strict: s, minutes: m });
      extension('settings', { strict: s, minutes: m });
    }
  }
  const cover = tired && (real ? live.strict : strict) && !breakTime;
  return (
    <>
      <header className="intro">
        <h1>집중 강아지</h1>
        <p>잠깐의 딴짓은 괜찮아요. 오래 머물면 강아지가 하던 일을 물고 와요.</p>
      </header>
      <div className="spread">
        <section
          className={'scene focus-scene ' + (feed || (real && live.since) ? 'away' : '')}
          aria-label="강아지 책상"
        >
          <div className="desk-window">
            <i />
            <i />
          </div>
          <div className="desk-floor" />
          <div className="focus-actor">
            <Dog look={look} />
          </div>
          <span className="scene-status" role="status">
            {label}
          </span>
        </section>
        <section className="panel focus-panel">
          {real ? (
            <>
              <h2>내 작업 탭에 연결됨</h2>
              <p className="hint">인스타그램을 앞에 둔 시간만 세요. {live.minutes}분 뒤 강아지가 찾아와요.</p>
              <button className="primary" onClick={goBack}>
                작업 탭으로 돌아가기
              </button>
              <button className="secondary" onClick={() => extension('rest')}>
                5분 쉬기
              </button>
              <button className="plain" onClick={() => extension('end')}>
                집중 종료
              </button>
            </>
          ) : !started ? (
            <>
              <h2>작업 메모 지키기</h2>
              <p className="hint">전시 체험에서는 피드에 12초 머물면 강아지가 찾아와요.</p>
              <button className="primary" onClick={begin}>
                집중 시작
              </button>
            </>
          ) : (
            <>
              <div className="tabbar">
                <button aria-pressed={!feed} onClick={goBack}>
                  작업 메모
                </button>
                <button
                  aria-pressed={feed}
                  onClick={() => {
                    if (!feed) {
                      setSpent(0);
                      setFeed(true);
                      setReturned(false);
                    }
                  }}
                >
                  쉬는 피드
                </button>
              </div>
              {!feed ? (
                <label>
                  내 작업 메모
                  <textarea
                    placeholder="이어 할 생각을 적어 두세요"
                    value={note}
                    onChange={(e) => {
                      setNote(e.target.value);
                      localStorage.setItem('arcade.focus.note', e.target.value);
                    }}
                  />
                </label>
              ) : cover ? (
                <div className="feed-cover">
                  <strong>피드를 잠시 덮었어요.</strong>
                  <button className="primary" onClick={goBack}>
                    메모로 돌아가기
                  </button>
                  <button
                    className="secondary"
                    onClick={() => {
                      setRest(true);
                      setSpent(0);
                    }}
                  >
                    지금은 쉬기
                  </button>
                </div>
              ) : (
                <>
                  <article className="postcard">
                    <div className="sun" />
                    <div className="hill" />
                    <b>주말의 작은 산책</b>
                  </article>
                  {tired && (
                    <button className="primary" onClick={goBack}>
                      메모로 돌아가기
                    </button>
                  )}
                  <button
                    className="secondary"
                    onClick={() => {
                      setRest(!rest);
                      setSpent(0);
                    }}
                  >
                    {rest ? '다시 함께 집중하기' : '지금은 쉬기'}
                  </button>
                </>
              )}
              <button
                className="textbtn"
                onClick={() => {
                  setStarted(false);
                  setSpent(0);
                  setFeed(false);
                  setRest(false);
                  setReturned(false);
                }}
              >
                체험 마치기
              </button>
            </>
          )}
          <details>
            <summary>기다리는 방식</summary>
            <label className="check">
              <input
                type="checkbox"
                checked={real ? live.strict : strict}
                onChange={(e) => prefs(e.target.checked, live?.minutes || minutes)}
              />
              오래 머물면 피드 가리기
            </label>
            {live && (
              <label>
                내 브라우저에서 기다릴 시간
                <select value={live.minutes} onChange={(e) => prefs(live.strict, Number(e.target.value))}>
                  {[1, 5, 15, 30].map((n) => (
                    <option key={n} value={n}>
                      {n}분
                    </option>
                  ))}
                </select>
              </label>
            )}
            {live && suggestion && live.minutes !== suggestion && (
              <button className="secondary" onClick={() => prefs(live.strict, suggestion)}>
                개인 AI에 맡긴 {suggestion}분 적용
              </button>
            )}
          </details>
          {!real && (
            <details>
              <summary>내 브라우저에서 쓰기</summary>
              {live ? (
                <p>작업할 탭에서 AutoPets 확장 아이콘을 누르면 시작해요.</p>
              ) : (
                <p>
                  데스크톱 Chrome·Edge에서 확장 파일을 풀고 확장 관리의 ‘압축해제된 확장 프로그램 로드’로
                  폴더를 선택하세요. 작업 탭에서 확장 아이콘을 한 번 누르면 시작해요.
                </p>
              )}
              <a className="action-link" href="/focus-extension.zip" download>
                브라우저 확장 받기 ↓
              </a>
            </details>
          )}
        </section>
      </div>
    </>
  );
}
