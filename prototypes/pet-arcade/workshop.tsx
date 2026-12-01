import { useEffect, useRef, useState } from 'react';
import { Dog, download, type Look } from './shared';
import {
  defaultRecipe,
  equip,
  hats,
  readProp,
  removeRecipe,
  saveRecipe,
  triggers,
  useBook,
  useCloset,
  validate,
  worn,
  type Recipe,
} from './recipes';
import './workshop.css';

export function Workshop({ show }: { show: (v: Look) => void }) {
  const book = useBook(),
    closet = useCloset();
  const [draft, setDraft] = useState<Recipe>(() => book?.recipe ?? defaultRecipe());
  const [editing, setEditing] = useState(!book);
  const [message, setMessage] = useState('');

  const upload = useRef<HTMLInputElement>(null),
    imp = useRef<HTMLInputElement>(null);
  const earned = book && book.done >= book.recipe.count;
  const recipe = editing ? draft : book?.recipe || draft;
  const name = recipe.image ? '내 소품' : hats[recipe.head];
  const status = editing
    ? '완성 모습 미리보기'
    : earned
      ? name + '을 얻었어요!'
      : triggers[recipe.trigger] + ' · ' + book?.done + ' / ' + recipe.count;
  const look: Look = {
    state: earned && !editing ? 'complete' : 'idle',
    label: status,
    atelier: true,
    ...(editing ? (recipe.image ? { image: recipe.image } : { head: recipe.head }) : worn(closet)),
  };
  useEffect(() => show(look), [status, look.head, look.image, look.state]);
  function change(values: Partial<Recipe>) {
    setDraft({ ...draft, ...values });
    setMessage('');
  }
  function save() {
    try {
      saveRecipe(draft);
      setEditing(false);
      setMessage('');
    } catch {
      setMessage('이 기기에 저장할 공간을 확인해 주세요.');
    }
  }
  return (
    <>
      <header className="intro">
        <h1>강아지 소품 공방</h1>
        <p>자주 하는 행동 하나를 정하면, 강아지에게 작은 변화가 생겨요.</p>
      </header>
      <div className="spread">
        <section className="scene atelier" data-unlocked={!!earned && !editing} aria-label="소품 작업대">
          <div className="pegwall" />
          <div className="wood-shelf" />
          <div className="atelier-stage">
            <Dog look={look} />
          </div>
          <span className="scene-status" role="status">
            {status}
          </span>
        </section>
        <section className="panel">
          <h2>{editing ? '소품 만드는 법' : '내 강아지의 규칙'}</h2>
          {editing ? (
            <>
              <label>
                이 행동을{' '}
                <select
                  value={draft.trigger}
                  onChange={(e) => change({ trigger: e.target.value as Recipe['trigger'] })}
                >
                  {Object.entries(triggers).map(([v, n]) => (
                    <option key={v} value={v}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <div className="count-set" role="group" aria-label="행동 횟수">
                {[1, 3, 5].map((n) => (
                  <button key={n} aria-pressed={recipe.count === n} onClick={() => change({ count: n })}>
                    {n}번
                  </button>
                ))}
              </div>
              <label>
                얻을 소품{' '}
                <select
                  value={draft.image ? 'custom' : draft.head}
                  onChange={(e) =>
                    e.target.value === 'custom'
                      ? upload.current?.click()
                      : change({ head: e.target.value as Recipe['head'], image: undefined })
                  }
                >
                  {Object.entries(hats).map(([v, n]) => (
                    <option value={v} key={v}>
                      {n}
                    </option>
                  ))}
                  <option value="custom">내 PNG 소품</option>
                </select>
              </label>
              <button className="primary" onClick={save}>
                이 규칙으로 시작
              </button>
              {book && (
                <button
                  className="plain"
                  onClick={() => {
                    setEditing(false);
                    setMessage('');
                  }}
                >
                  편집 취소
                </button>
              )}
            </>
          ) : (
            <>
              <p className="recipe-line">
                {triggers[recipe.trigger]} {recipe.count}번에 <b>{name}</b>
              </p>
              <progress value={book?.done || 0} max={recipe.count} />
              {earned ? (
                <a className="action-link" href="#hearing">
                  소품을 하고 카페로 ↗
                </a>
              ) : recipe.trigger === 'pet' ? (
                <p className="hint">작업대 위 강아지를 쓰다듬어 보세요.</p>
              ) : (
                <a
                  className="action-link"
                  href={
                    '#' + ({ heard: 'hearing', returned: 'focus', checked: 'coach' } as const)[recipe.trigger]
                  }
                >
                  행동하러 가기 ↗
                </a>
              )}
              <button
                className="secondary"
                onClick={() => {
                  setDraft(recipe);
                  setEditing(true);
                  setMessage('');
                }}
              >
                규칙 바꾸기
              </button>
            </>
          )}
          {!editing && closet.items.length > 0 && (
            <div className="closet">
              <strong>내 소품함</strong>
              <div className="count-set">
                {closet.items.map((item, i) => (
                  <button
                    key={i}
                    aria-pressed={
                      item.image
                        ? item.image === closet.equipped?.image
                        : item.head === closet.equipped?.head && !closet.equipped?.image
                    }
                    onClick={() => equip(item)}
                  >
                    {item.image ? (
                      <img width="32" height="32" src={item.image} alt={'내 소품 ' + (i + 1)} />
                    ) : (
                      hats[item.head]
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
          <details>
            <summary>규칙과 소품 가져오기</summary>
            <div className="detail-actions">
              <button onClick={() => imp.current?.click()}>규칙 파일 열기</button>
              <button
                onClick={() => download('mypet.json', JSON.stringify(recipe, null, 2), 'application/json')}
              >
                규칙 파일 저장
              </button>
              {editing && <button onClick={() => upload.current?.click()}>내 PNG 고르기</button>}
              {book && (
                <button
                  onClick={() => {
                    removeRecipe();
                    setDraft(defaultRecipe());
                    setEditing(true);
                    setMessage('규칙을 해제했어요.');
                  }}
                >
                  규칙 해제
                </button>
              )}
            </div>
          </details>
          <input
            hidden
            ref={upload}
            type="file"
            accept="image/png"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f)
                try {
                  change({ image: await readProp(f) });
                } catch {
                  setMessage('3MB 이하 PNG를 골라 주세요.');
                }
            }}
          />
          <input
            hidden
            ref={imp}
            type="file"
            accept=".json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f)
                try {
                  if (f.size > 200000) throw Error();
                  setDraft(validate(JSON.parse(await f.text())));
                  setEditing(true);
                  setMessage('불러온 규칙을 확인하고 시작해 주세요.');
                } catch {
                  setMessage('이 공방에서 저장한 규칙 파일을 골라 주세요.');
                }
            }}
          />
          {message && <small role="status">{message}</small>}
        </section>
      </div>
    </>
  );
}
