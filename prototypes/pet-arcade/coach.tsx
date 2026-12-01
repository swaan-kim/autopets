import { useState, useEffect, useRef } from 'react';
import { cases, csvCase, evidence, fmt, type Case } from './chart-data';
import { Dog, download, signal, type Look } from './shared';
import './coach.css';

export function Coach({ show }: { show: (v: Look) => void }) {
  const [data, setData] = useState(cases[0]),
    [axis, setAxis] = useState(data.baseline);
  const [first, setFirst] = useState(''),
    [touched, setTouched] = useState<number[]>([]);
  const [done, setDone] = useState(false),
    [hint, setHint] = useState(false),
    [rate, setRate] = useState(false);
  const [final, setFinal] = useState(''),
    [err, setErr] = useState(''),
    [claim, setClaim] = useState('');
  const file = useRef<HTMLInputElement>(null);
  function open(c: Case) {
    setData(c);
    setAxis(c.baseline);
    setFirst('');
    setTouched([]);
    setDone(false);
    setHint(false);
    setRate(false);
    setFinal('');
    setErr('');
    setClaim('');
  }
  const { delta, change, unknown } = evidence(data),
    [a, b] = data.values;
  const top = Math.max(...data.values, 1),
    maxAxis = Math.max(0, Math.min(a, b) - Math.min(1, Math.min(a, b) / 10));
  const canFinish =
    !!first && (data.kind === 'rate' ? rate : data.baseline > 0 ? axis === 0 : touched.length === 2);
  const original = data.source === 'file' ? claim.trim() : data.claim;
  const finding =
    data.baseline > 0
      ? '막대는 다섯 배처럼 보였죠? 실제로는 4% 늘었어요.'
      : data.kind === 'rate'
        ? '15%p 차이예요. 처음 비율의 절반만큼 늘었어요.'
        : data === cases[2]
          ? '40명에서 80명, 두 배가 맞아요.'
          : change;
  const prompt = done
    ? '확인한 수치를 챙겼어요.'
    : canFinish
      ? finding
      : !first
        ? data.source === 'file'
          ? '비교할 두 값을 가져왔어요.'
          : '먼저 당신의 판단을 들려주세요.'
        : data.kind === 'rate'
          ? '비율의 차이와 증가율을 비교해 보세요.'
          : data.baseline > 0
            ? '세로축을 0까지 내려 보세요.'
            : '막대 두 개를 눌러 원값을 확인해 보세요.';
  const look: Look = {
    state: done ? 'complete' : first ? 'receive' : 'idle',
    label: prompt,
    prop: done ? '✓ 근거' : first ? '⌕' : undefined,
  };
  useEffect(() => show(look), [prompt]);
  function finish() {
    if (!canFinish || done) return;
    setDone(true);
    signal('checked');
    setFinal(
      data.labels[0] +
        ' ' +
        fmt(a) +
        data.unit +
        ' → ' +
        data.labels[1] +
        ' ' +
        fmt(b) +
        data.unit +
        '. ' +
        change,
    );
  }
  function save() {
    const lines = [
      data.title,
      data.source === 'file' ? '불러온 CSV 두 행' : '전시 연습 자료',
      ...(original ? ['처음 읽은 문장 — ' + original] : []),
      '첫 판단 — ' + first,
      ...data.labels.map((n, i) => n + ' ' + fmt(data.values[i]) + data.unit),
      delta,
      change,
      '확인한 문장 — ' + final,
      '추가로 확인할 점 — ' + unknown,
    ];
    download('그래프-확인기록.txt', lines.join('\n'), 'text/plain;charset=utf-8');
  }
  return (
    <>
      <header className="intro">
        <h1>눈썰미 강아지</h1>
        <p>공유하기 전, 그래프가 정말 그 말을 뒷받침하는지 강아지와 살펴보세요.</p>
      </header>
      <div className="spread coach-spread">
        <section className="chart-board">
          <div className="chart-heading">
            <span>{data.source === 'practice' ? '전시 연습 자료' : '내 CSV'}</span>
            <h2>{data.title}</h2>
          </div>
          <div className="plot">
            <div className="gridline top">
              <span>
                {fmt(top)}
                {data.unit}
              </span>
            </div>
            <div className="gridline mid">
              <span>
                {fmt((top + axis) / 2)}
                {data.unit}
              </span>
            </div>
            <div className="gridline bottom">
              <span>
                {fmt(axis)}
                {data.unit}
              </span>
            </div>
            <div className="bars">
              {data.labels.map((n, i) => (
                <div className="bar-wrap" key={i}>
                  <button
                    className={'bar b' + i}
                    style={{ height: Math.max(0, ((data.values[i] - axis) / (top - axis)) * 100) + '%' }}
                    aria-label={n + ' ' + fmt(data.values[i]) + data.unit}
                    aria-pressed={touched.includes(i)}
                    disabled={!first || done}
                    onClick={() => setTouched((x) => (x.includes(i) ? x : [...x, i]))}
                  >
                    <strong>{fmt(data.values[i])}</strong>
                  </button>
                  <span className="bar-name">{n}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="chart-pet">
            <Dog look={look} />
            <span role="status">{prompt}</span>
          </div>
        </section>
        <section className="panel">
          <div className="case-menu">
            <label htmlFor="example-case">살펴볼 자료</label>
            <select
              id="example-case"
              value={data.source === 'file' ? 'file' : String(cases.indexOf(data))}
              onChange={(e) => open(cases[Number(e.target.value)])}
            >
              {cases.map((c, i) => (
                <option key={i} value={i}>
                  {c.title}
                </option>
              ))}
              {data.source === 'file' && <option value="file">내 CSV</option>}
            </select>
          </div>
          {!done ? (
            <>
              <h2>
                {data.source === 'file' ? (original && first ? original : '두 값 비교하기') : data.claim}
              </h2>
              {!first ? (
                data.source === 'file' ? (
                  <>
                    <label>
                      확인하고 싶은 문장 · 선택
                      <textarea
                        value={claim}
                        placeholder="예: 신청자가 두 배가 됐다."
                        maxLength={220}
                        onChange={(e) => setClaim(e.target.value)}
                      />
                    </label>
                    <button
                      className="primary"
                      onClick={() => setFirst(original ? '내 문장 확인' : '두 값 직접 비교')}
                    >
                      두 값 비교하기
                    </button>
                  </>
                ) : (
                  <div className="first-choice">
                    {['그대로 공유할래요', '한번 더 볼래요'].map((v) => (
                      <button className="secondary" key={v} onClick={() => setFirst(v)}>
                        {v}
                      </button>
                    ))}
                  </div>
                )
              ) : (
                <>
                  {data.kind === 'rate' ? (
                    <>
                      <p className="hint">30%에서 45%가 됐어요. ‘15%p 증가’와 ‘15% 증가’는 같은 말일까요?</p>
                      <button className="secondary" onClick={() => setRate(true)}>
                        두 단위 펼쳐 보기
                      </button>
                      {rate && <strong>15%p 증가 · 처음보다 50% 증가</strong>}
                    </>
                  ) : data.baseline > 0 ? (
                    <label>
                      세로축 시작값 <b>{fmt(axis)}</b>
                      <input
                        className="ruler"
                        type="range"
                        min="0"
                        max={Math.max(data.baseline, maxAxis)}
                        step="1"
                        value={axis}
                        onChange={(e) => setAxis(+e.target.value)}
                      />
                    </label>
                  ) : (
                    <p className="hint">원값 확인 {touched.length} / 2</p>
                  )}
                  <button className="primary" disabled={!canFinish} onClick={finish}>
                    확인한 수치 정리
                  </button>
                  {!hint ? (
                    <button className="textbtn" onClick={() => setHint(true)}>
                      강아지에게 힌트 받기
                    </button>
                  ) : (
                    <small>
                      {data.kind === 'rate'
                        ? '처음 비율에 비해 얼마나 늘었는지 보세요.'
                        : data.baseline
                          ? '막대의 길이와 실제 수치의 비율을 비교해 보세요.'
                          : '축과 두 값이 같은 단위를 쓰는지 보세요.'}
                    </small>
                  )}
                </>
              )}
            </>
          ) : (
            <>
              <h2>{delta}</h2>
              {original && (
                <div className="first-reading">
                  <small>처음 읽은 문장 · {first}</small>
                  <p>{original}</p>
                </div>
              )}
              <p className="hint">{change}</p>
              <label>
                내가 공유할 문장
                <textarea value={final} maxLength={500} onChange={(e) => setFinal(e.target.value)} />
              </label>
              <small>더 알아볼 점 · {unknown}</small>
              <button className="primary" disabled={!final.trim()} onClick={save}>
                확인 기록 저장
              </button>
              <button
                className="secondary"
                onClick={() => open(cases[(cases.indexOf(data) + 1) % cases.length])}
              >
                다른 그래프 보기
              </button>
            </>
          )}
          <details>
            <summary>내 수치로 확인하기</summary>
            <p>두 항목의 이름과 값을 담은 CSV를 열어 보세요. 이 기기에서만 읽어요.</p>
            <div className="detail-actions">
              <button onClick={() => file.current?.click()}>CSV 열기</button>
              <button
                onClick={() =>
                  download('두-항목.csv', '\uFEFF항목,값\n지난달,100\n이번달,104', 'text/csv;charset=utf-8')
                }
              >
                샘플 CSV
              </button>
            </div>
          </details>
          <input
            type="file"
            hidden
            ref={file}
            accept=".csv,text/csv"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f)
                try {
                  if (f.size > 12000) throw Error();
                  open(csvCase(await f.text()));
                } catch {
                  setErr(
                    '서로 다른 두 항목과 0 이상의 숫자를 입력해 주세요. 샘플 CSV에서 형식을 볼 수 있어요.',
                  );
                }
            }}
          />
          {err && <small role="alert">{err}</small>}
        </section>
      </div>
    </>
  );
}
