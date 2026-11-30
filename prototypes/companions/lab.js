(() => {
  const $ = (id) => document.getElementById(id);
  const meta = {
    dog: {
      name: '모카',
      place: '자작나무 숲길',
      bio: '익숙한 단어의 냄새를 따라가는 강아지.',
      idle: '킁킁, 찾을 기억이 있나요?',
      pat: '꼬리를 흔들며 손등에 코를 톡 댔어요.',
      url: 'https://www.akc.org/sports/akc-scent-work/',
      source: 'AKC Scent Work',
      reference:
        '노즈워크에서는 강아지가 목표 냄새를 찾아 보호자에게 위치를 알려줘요. 모카는 부탁에 적힌 단어를 단서로 보관한 메모를 찾아와요.',
    },
    bird: {
      name: '피코',
      place: '오후의 온실',
      bio: '마음에 든 말에 씨앗을 주면 그 버릇을 익히는 앵무새.',
      idle: '어떤 소리를 다시 들려드릴까요?',
      pat: '눈을 깜박이며 고개를 갸웃했어요.',
      url: 'https://www.clickertraining.com/files/clickertraining.pdf',
      source: 'Karen Pryor Clicker Training',
      reference:
        '클리커 훈련은 마음에 든 행동을 바로 표시하고 보상해요. 피코에게는 문장 하나를 고르는 순간의 씨앗이 그 표시예요.',
    },
    cat: {
      name: '나비',
      place: '불 켜진 창가',
      bio: '평소엔 쉬다가 초안에 흔적이 보이면 다가오는 고양이.',
      idle: '창가에서 졸고 있어요.',
      pat: '가만히 눈을 감고 손에 볼을 비볐어요.',
      url: 'https://www.hit-point.co.jp/press/press_nekoatsume2_en.pdf',
      source: 'Hit-Point · Neko Atsume 2',
      reference:
        '네코아츠메에서는 마당에 간식과 장난감을 놓아 두면 고양이가 찾아와요. 나비는 내가 켜 둔 흔적이 실제 초안에 생길 때만 알려줘요.',
    },
  };
  const storageKey = 'autopets.companion-lab.v1';
  const seeds = [
    {
      id: 'poster',
      text: '전시 포스터는 흰 바탕에 진초록 활자를 써요. 초대 문구는 두 문장 이내로 적어요.',
    },
    { id: 'map', text: '전시 오시는 길에는 버스 정류장부터 입구까지의 도보 경로를 넣어요.' },
    {
      id: 'workshop',
      text: '워크숍 참가 신청은 금요일 오후 6시에 마감해요. 준비물은 노트 한 권이에요.',
    },
    { id: 'film', text: '단편 영상은 마지막 장면에만 배경 음악을 쓰고 나머지는 현장음을 살려요.' },
  ];
  const axes = {
    layout: ['한 문장', '두 줄'],
    tone: ['담백하게', '다정하게'],
    order: ['할 일 먼저', '마감 먼저'],
  };
  function restore() {
    let raw = {};
    try {
      raw = JSON.parse(localStorage.getItem(storageKey)) || {};
    } catch {
      /* An offline preview can run in memory. */
    }
    const notes = Array.isArray(raw.notes)
      ? raw.notes.filter(
          (n) => n && typeof n.id === 'string' && typeof n.text === 'string' && n.text.trim(),
        )
      : seeds.map((n) => ({ ...n }));
    const rules = {};
    for (const key of Object.keys(axes))
      if ([0, 1].includes(raw.rules?.[key])) rules[key] = raw.rules[key];
    return { notes, rules, slots: raw.slots !== false, editor: raw.editor !== false };
  }
  let data = restore(),
    pet = 'dog',
    hits = [],
    hitIndex = 0;
  const messages = { dog: meta.dog.idle, bird: meta.bird.idle, cat: meta.cat.idle };
  const moods = { dog: '대기 중', bird: '연습 중', cat: '쉬는 중' };
  const poses = { dog: 'idle', bird: 'idle', cat: 'idle' };
  let patTimer;
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
    } catch {
      $('save-status').textContent = '이 환경에서는 이번에 연 화면에서만 기억해요.';
    }
  }
  function say(who, txt, mood, pose) {
    messages[who] = txt;
    moods[who] = mood;
    poses[who] = pose;
    if (pet === who) {
      clearTimeout(patTimer);
      $('speech').textContent = txt;
      $('mood').textContent = mood;
      window.habitat.react(pose);
    }
  }
  function node(tag, text, className) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function button(text, fn) {
    const el = node('button', text, 'small');
    el.type = 'button';
    el.addEventListener('click', fn);
    return el;
  }
  function result(container, title, body) {
    const el = node('div', undefined, 'result');
    el.append(node('h3', title));
    if (body) el.append(node('p', body));
    container.replaceChildren(el);
    return el;
  }
  function copyButton(label, value) {
    const btn = button(label, async () => {
      try {
        await navigator.clipboard.writeText(value);
        btn.textContent = '복사했어요';
      } catch {
        const area = node('textarea');
        area.readOnly = true;
        area.setAttribute('aria-label', '복사할 글');
        area.value = value;
        btn.replaceWith(area);
        area.focus();
        area.select();
      }
    });
    return btn;
  }
  function visit() {
    const key = location.hash.slice(1);
    pet = Object.hasOwn(meta, key) ? key : 'dog';
    clearTimeout(patTimer);
    document.body.dataset.pet = pet;
    document.querySelectorAll('nav a').forEach((a) => {
      if (a.hash === '#' + pet) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    for (const key of Object.keys(meta)) $(key).hidden = key !== pet;
    const m = meta[pet];
    $('place').textContent = m.place;
    $('bio').textContent = m.bio;
    $('pet-title').textContent = m.name;
    $('speech').textContent = messages[pet];
    $('mood').textContent = moods[pet];
    const link = node('a', m.source + ' ↗');
    link.href = m.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    $('reference').replaceChildren(document.createTextNode(m.reference + ' '), link);
    window.habitat.show(pet, poses[pet]);
  }
  $('pat').addEventListener('click', () => {
    clearTimeout(patTimer);
    window.habitat.pat();
    $('speech').textContent = meta[pet].pat;
    patTimer = setTimeout(() => {
      $('speech').textContent = messages[pet];
    }, 2000);
  });
  $('touch-pet').addEventListener('click', () => $('pat').click());
  // Keep navigation in place even when the destination is below the habitat on a phone.
  document.querySelector('nav').addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (a.hash !== location.hash) history.pushState(null, '', a.hash);
    visit();
  });
  window.addEventListener('hashchange', visit);
  window.addEventListener('popstate', visit);

  const stopWords = new Set([
    '지난번',
    '기준',
    '기준으로',
    '지난',
    '이번',
    '부탁',
    '해줘',
    '써줘',
    '다시',
    '대해',
    '관련',
    '이내',
    '넣어',
    '넣어요',
  ]);
  function words(str) {
    const list =
      str
        .normalize('NFKC')
        .toLocaleLowerCase('ko')
        .match(/[가-힣a-z0-9]+/g) || [];
    return [
      ...new Set(
        list
          .map((w) =>
            w.replace(/(으로|에서|에게|에는|부터|처럼|까지|은|는|과|와|이|가|을|를|에|의)$/u, ''),
          )
          .filter((w) => w.length >= 2 && !stopWords.has(w)),
      ),
    ];
  }
  function findNotes(q) {
    const keywords = words(q);
    return data.notes
      .map((note) => {
        const tokens = words(note.text);
        const match = keywords.filter((k) =>
          tokens.some(
            (w) =>
              k === w ||
              (Math.min(k.length, w.length) >= 3 && (w.startsWith(k) || k.startsWith(w))),
          ),
        );
        return { note, match };
      })
      .filter((x) => x.match.length)
      .sort((a, b) => b.match.length - a.match.length);
  }
  function clearHits() {
    hits = [];
    hitIndex = 0;
    $('fetch-result').replaceChildren();
    say('dog', meta.dog.idle, '대기 중', 'idle');
  }
  function renderShelf() {
    $('shelf-count').textContent = data.notes.length + '개';
    const list = $('memory-list');
    list.replaceChildren();
    data.notes.forEach((n) => {
      const li = node('li');
      const remove = button('지우기', () => {
        data.notes = data.notes.filter((item) => item.id !== n.id);
        save();
        renderShelf();
        clearHits();
      });
      remove.setAttribute('aria-label', n.text + ' 지우기');
      li.append(node('span', n.text), remove);
      list.append(li);
    });
    if (!data.notes.length) list.append(node('li', '첫 메모를 넣어 주세요.'));
  }
  function showHit() {
    if (!hits.length) {
      result(
        $('fetch-result'),
        '아직 흔적이 없어요',
        '보관함에 관련 메모를 넣거나 부탁의 단어를 바꿔 보세요.',
      );
      say('dog', '한 바퀴 돌았지만 같은 단어를 못 찾았어요.', '못 찾음', 'idle');
      return;
    }
    const { note, match } = hits[hitIndex];
    const el = result(
      $('fetch-result'),
      '물어온 기억 · ' + (hitIndex + 1) + ' / ' + hits.length,
      note.text,
    );
    el.append(node('small', '찾은 단어 · ' + match.join(', ')));
    const row = node('div', undefined, 'buttons');
    el.append(row);
    row.append(
      button('요청에 붙이기', () => {
        const prompt = $('request').value.trim() + '\n\n참고할 기억\n' + note.text;
        const ready = result($('fetch-result'), 'AI에 건넬 요청', prompt);
        ready.append(copyButton('요청 복사', prompt), button('다른 기억 보기', showHit));
        say('dog', '메모를 챙겼어요. 이 요청을 쓰던 AI에 가져갈 수 있어요.', '전달 준비', 'active');
      }),
    );
    if (hits.length > 1)
      row.append(
        button('다음 기억', () => {
          hitIndex = (hitIndex + 1) % hits.length;
          showHit();
        }),
      );
    say('dog', '“' + match[0] + '” 냄새가 나는 메모예요.', '찾았어요', 'active');
  }
  $('request').addEventListener('input', clearHits);
  $('sniff').addEventListener('submit', (e) => {
    e.preventDefault();
    hits = findNotes($('request').value);
    hitIndex = 0;
    showHit();
  });
  $('save-memory').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = $('memory').value.trim();
    if (!text) return;
    if (!data.notes.some((n) => n.text === text))
      data.notes.unshift({ id: crypto.randomUUID(), text });
    save();
    renderShelf();
    clearHits();
    $('memory').value = '';
    say('dog', '새 메모의 냄새를 기억했어요.', '보관 완료', 'active');
  });

  function compose(rules, action, time) {
    const friendly = rules.tone === 1,
      deadlineFirst = rules.order === 1,
      stacked = rules.layout === 1;
    const last = action.codePointAt(action.length - 1);
    const objectEnding =
      last >= 0xac00 && last <= 0xd7a3 ? ((last - 0xac00) % 28 ? '을' : '를') : '';
    const first = friendly ? action + objectEnding + ' 부탁드려요' : action + ' 안내';
    const due = '마감은 ' + time + (friendly ? '까지예요' : '까지입니다');
    // Labels keep arbitrary user-entered nouns and times grammatical in either order.
    if (stacked)
      return (deadlineFirst ? ['마감 · ' + time, first] : [first, '마감 · ' + time]).join('\n');
    if (deadlineFirst) return time + ' 마감 · ' + first + (friendly ? '!' : '.');
    return first + ' · ' + due + '.';
  }
  function learnedText() {
    return Object.entries(axes)
      .filter(([k]) => Object.hasOwn(data.rules, k))
      .map(([k, labels]) => labels[data.rules[k]])
      .join(' · ');
  }
  function stylePrompt() {
    const instructions = {
      layout: ['공지 본문을 한 문장으로 적어 주세요.', '공지 본문을 두 줄로 나눠 주세요.'],
      tone: ['담백한 안내 말투를 써 주세요.', '다정하게 권하는 말투를 써 주세요.'],
      order: ['할 일을 먼저, 마감을 뒤에 적어 주세요.', '마감을 먼저, 할 일을 뒤에 적어 주세요.'],
    };
    return Object.keys(axes)
      .filter((k) => Object.hasOwn(data.rules, k))
      .map((k) => instructions[k][data.rules[k]])
      .join(' ');
  }
  function training() {
    const key = $('axis').value,
      choices = $('choices');
    choices.replaceChildren();
    axes[key].forEach((label, i) => {
      const candidate = { ...data.rules, [key]: i };
      const choice = node('button', undefined, 'choice');
      choice.type = 'button';
      choice.setAttribute('aria-pressed', String(data.rules[key] === i));
      choice.append(
        node('strong', compose(candidate, '작품 제출', '월요일 낮 12시')),
        node('small', data.rules[key] === i ? '✓ 배운 말버릇 · ' + label : '씨앗 주기 · ' + label),
      );
      choice.addEventListener('click', () => {
        data.rules[key] = i;
        save();
        training();
        $('choices').children[i].focus();
        $('practice').open = true;
        preview();
        say('bird', '씨앗 냠! 다음 공지도 ‘' + label + '’로 쓸게요.', '배웠어요', 'active');
      });
      choices.append(choice);
    });
    const prefs = learnedText();
    $('learned').replaceChildren(
      node('span', prefs ? '배운 말투 · ' + prefs : '씨앗을 받으면 여기에 배운 말투가 남아요.'),
    );
    if (prefs)
      $('learned').append(
        document.createElement('br'),
        copyButton('AI용 말투 지침 복사', stylePrompt()),
      );
    $('forget').hidden = !prefs;
  }
  function preview() {
    const action = $('action-text').value.trim(),
      time = $('time-text').value.trim();
    if (!action || !time) {
      $('bird-out').replaceChildren();
      return;
    }
    const out = compose(data.rules, action, time);
    result(
      $('bird-out'),
      learnedText() ? '배운 말투로 쓴 공지' : '기본 말투로 쓴 공지',
      out,
    ).append(copyButton('공지 복사', out));
  }
  $('axis').addEventListener('change', training);
  $('rehearse').addEventListener('submit', (e) => {
    e.preventDefault();
    preview();
  });
  for (const id of ['action-text', 'time-text'])
    $(id).addEventListener('input', () => $('bird-out').replaceChildren());
  $('forget').addEventListener('click', () => {
    data.rules = {};
    save();
    training();
    preview();
    $('axis').focus();
    say('bird', '새 말버릇을 배울 준비가 됐어요.', '연습 중', 'idle');
  });

  function inspectDraft() {
    const str = $('draft').value;
    const rules = [
      {
        on: $('slots').checked,
        re: /\[[^\]\n]{1,80}\](?!\s*\()|\{\{[^{}\n]{1,80}\}\}/g,
        label: '빈칸 후보',
      },
      {
        on: $('editor').checked,
        re: /\b(?:TODO|FIXME|TBD)\b[^\n]*|(?:추후 입력|나중에 수정|실제 내용으로 수정)[^\n]*/gi,
        label: '작성용 메모',
      },
    ];
    const found = [];
    for (const rule of rules.filter((r) => r.on))
      for (const m of str.matchAll(rule.re))
        found.push({ label: rule.label, start: m.index, text: m[0] });
    found.sort((a, b) => a.start - b.start);
    const el = $('cat-result');
    if (!rules.some((r) => r.on)) {
      result(el, '당번을 쉬고 있어요', '살피고 싶은 흔적을 하나 켜 주세요.');
      say('cat', meta.cat.idle, '쉬는 중', 'idle');
      return;
    }
    if (!str.trim()) {
      result(el, '초안을 기다려요', '예시 대신 확인하고 싶은 글을 넣어 보세요.');
      say('cat', meta.cat.idle, '기다리는 중', 'idle');
      return;
    }
    if (!found.length) {
      result(el, '고른 흔적이 없어요', '이 초안에서 켜 둔 항목을 확인했어요.');
      say('cat', '이제 다시 창가로 돌아갈게요.', '쉬는 중', 'idle');
      return;
    }
    const pane = result(
      el,
      '나비가 짚은 흔적 ' + found.length + '곳',
      '누르면 초안의 해당 부분을 선택해요.',
    );
    const list = node('ul', undefined, 'marks');
    pane.append(list);
    for (const hit of found) {
      const li = node('li'),
        item = button(hit.label + ' · ' + hit.text, () => {
          $('draft').focus();
          $('draft').setSelectionRange(hit.start, hit.start + hit.text.length);
        });
      li.append(item);
      list.append(li);
    }
    say('cat', '앞발로 고칠 자리를 톡 짚었어요.', '발견했어요', 'active');
  }
  let draftRevision = 0;
  function refreshDraft() {
    inspectDraft();
    const value = $('draft').value;
    $('draft-copy').replaceChildren();
    if (value.trim()) $('draft-copy').append(copyButton('검토한 초안 복사', value));
  }
  $('draft').addEventListener('input', () => {
    draftRevision++;
    refreshDraft();
  });
  $('pick-file').addEventListener('click', () => $('draft-file').click());
  $('draft-file').addEventListener('change', async () => {
    const file = $('draft-file').files[0];
    if (!file) return;
    $('draft-file').value = '';
    const revision = ++draftRevision;
    const status = $('file-status');
    if (!/\.(txt|md|markdown)$/i.test(file.name)) {
      status.textContent = '텍스트(.txt)나 Markdown(.md) 파일을 골라 주세요.';
      return;
    }
    const limit = $('draft').maxLength;
    if (file.size > limit * 4) {
      status.textContent = '6,000자 이내의 초안을 열 수 있어요.';
      return;
    }
    try {
      const content = await file.text();
      if (revision !== draftRevision) return;
      if (content.length > limit) {
        status.textContent = '6,000자 이내의 초안을 열 수 있어요.';
        return;
      }
      $('draft').value = content;
      status.textContent = file.name + '의 사본을 열었어요.';
      refreshDraft();
    } catch {
      if (revision === draftRevision)
        status.textContent = '파일을 읽지 못했어요. 다시 골라 주세요.';
    }
  });
  for (const key of ['slots', 'editor'])
    $(key).addEventListener('change', () => {
      data[key] = $(key).checked;
      save();
      inspectDraft();
    });
  function sync() {
    $('slots').checked = data.slots;
    $('editor').checked = data.editor;
    renderShelf();
    training();
    inspectDraft();
  }
  window.addEventListener('storage', (e) => {
    if (e.key !== storageKey && e.key !== null) return;
    data = restore();
    clearHits();
    sync();
    if ($('practice').open) preview();
  });
  sync();
  visit();
})();
