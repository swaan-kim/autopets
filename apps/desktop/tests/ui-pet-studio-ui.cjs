const { openCatalog, chooseRole, openSaved, openTasks, dismissRoleDetail, openCopy, openPetSettings, openChange, closePetPanel, leaveComposer } = require('./entry-navigation.cjs');
const assert = require('node:assert/strict');
const path = require('node:path');
const uiTemplate = require('../../../packages/contracts/data/ui-pet.json');
const hosts = require('../../../packages/contracts/data/connections.json');
const catalog = require('../../../packages/contracts/data/pet-catalog.json');
const showMore = openPetSettings;
exports.runUiPetStudioChecks = async ({ newPage, mockBridge, fixture, origin, screenshotDir, checks }) => {
  const base = { ...structuredClone(fixture), sessions: [], slots: [], petLinks: [], setup: { version: 1, hosts, connectionMode: 'explicit-pet', connections: [{ hostId: 'codex-windows-local', configured: true, settingsVerified: { model: false, reasoning: false, submission: false } }] } };
  const images = [];
  { const page = await newPage({ width: 992, height: 688 }); await mockBridge(page, base); await page.goto(origin); await openCatalog(page);
    assert.equal(await page.getByRole('button', { name: '하루 정리 펫 선택', exact: true }).count(), 0, 'an unlisted pet has no card');
    await page.close(); }
  // 하루 정리 is no longer offered when picking a pet (it stays usable once saved), so it has no card.
  for (const entry of catalog.filter(item => item.id !== 'daily-plan')) {
    const page = await newPage({ width: 992, height: 688 }); await mockBridge(page, base); await page.goto(origin); await openCatalog(page);
    await page.getByRole('button', { name: entry.category === 'daily' ? '일상' : '업무', exact: true }).click();
    // The same authored example is shown on the card, in the detail screen and enlarged (#82).
    const card = page.getByRole('button', { name: `${entry.name} 펫 선택`, exact: true });
    const artwork = node => {
      const web = node.querySelector('.web-example');
      if (web) return web.dataset.device + (web.querySelector('img')?.getAttribute('src') ?? '');
      return node.querySelector('.cafe-print, .report-slide, .result-sample-art, .sample-travel-cover')?.textContent
        ?? node.querySelector('[data-sample-kind]')?.textContent;
    };
    const cardArtwork = await card.evaluate(artwork);
    assert.ok(cardArtwork, 'the card shows a result example');
    assert.equal(await card.locator('button, details').count(), 0, 'a card preview has no nested controls');
    if (entry.id === 'travel-plan' || entry.id === 'marketing-copy') {
      const expected = entry.id === 'travel-plan' ? ['gwangalli.webp'] : ['strawberry-latte.webp'];
      const assets = await card.locator('.result-thumbnail img').evaluateAll(images => Promise.all(images.map(async image => {
        image.loading = 'eager';
        await image.decode();
        return new URL(image.src).pathname.split('/').pop();
      })));
      assert.deepEqual(assets, expected, 'the location and drink photos load from bundled examples');
    }
    await card.click();
    // The card opens one detail screen: preview on the left, the request and one start button on the right.
    const flow = page.locator('.workspace-role-detail.pet-start');
    assert.equal(await flow.getAttribute('data-agent-scope'), 'pet-selection');
    assert.equal(await flow.getByRole('button', { name: 'Codex에서 시작', exact: true }).getAttribute('data-agent-id'), 'pet-selection.composer.start');
    assert.equal(await flow.getByRole('button', { name: '시작 설정', exact: true }).getAttribute('data-agent-id'), 'pet-selection.composer.change');
    const preview = flow.locator('.result-preview');
    assert.equal(await preview.count(), 1, 'the result preview is shown once, beside the request');
    assert.equal(await preview.getAttribute('data-evidence'), 'design-example');
    assert.equal(await preview.locator('figcaption small').innerText(), '디자인 예시');
    assert.equal(await preview.evaluate(artwork), cardArtwork, 'the card and the detail screen show the same example');
    const enlarge = flow.getByRole('button', { name: '크게 보기 ↗', exact: true });
    await enlarge.click();
    const enlarged = page.getByRole('dialog');
    await enlarged.waitFor();
    assert.equal(await enlarged.evaluate(artwork), cardArtwork, 'enlarging keeps the same example');
    await page.keyboard.press('Escape');
    await enlarged.waitFor({ state: 'detached' });
    assert.equal(await enlarge.evaluate(node => node === document.activeElement), true, 'Escape returns focus to the button that opened it');
    assert.deepEqual(await page.evaluate(() => window.__uiTest.calls.filter(call => /open_pet|save_pet|connect_ai/.test(call.name))), [], 'looking at an example starts nothing');
    assert.equal(await flow.locator('.pet-start-change').count(), 0, 'less common settings stay folded');
    assert.equal(await flow.locator('.composer-identity .pet-source-line').count(), 1, 'the introduction names the bundled source');
    assert.equal(await flow.locator('.pet-skill-source').isVisible(), false, 'full source information starts folded');
    assert.equal(await flow.getByRole('region', { name: '사용 안내', exact: true }).getByText(entry.limit, { exact: true }).isVisible(), true, 'the output limitation stays visible');
    const example = flow.locator('.pet-detail-example');
    assert.equal(await example.getAttribute('data-evidence'), 'design-example');
    assert.equal(await example.getByText(entry.example, { exact: true }).isVisible(), false);
    const exampleToggle = example.locator('summary');
    await exampleToggle.press('Enter');
    assert.equal(await example.getByText(entry.example, { exact: true }).isVisible(), true);
    await exampleToggle.press('Enter');
    const gallery = preview.getByRole('group', { name: '미리보기 화면', exact: true });
    assert.equal(await gallery.getByRole('button').count(), ({ 'marketing-copy': 3, presentation: 4 }[entry.id] ?? 2));
    const initialPage = entry.id === 'presentation' ? 1 : 0;
    const full = gallery.getByRole('button').nth(initialPage);
    const section = gallery.getByRole('button').nth(initialPage + 1);
    await section.focus();
    await page.keyboard.press('Enter');
    assert.equal(await full.getAttribute('aria-pressed'), 'false');
    assert.equal(await section.getAttribute('aria-pressed'), 'true');
    const sectionArtwork = await preview.evaluate(artwork);
    assert.notEqual(sectionArtwork, cardArtwork, 'the second view shows a different part of the example');
    if (entry.id === 'ui-webpage') {
      assert.equal(await preview.locator('.web-example').getAttribute('data-device'), 'mobile');
      assert.ok((await preview.locator('.web-example img').getAttribute('src')).endsWith('/mobile.webp'), 'the phone page shows the phone render of the same page');
      assert.equal(await preview.locator('.web-example img').evaluate(image => image.complete && image.naturalWidth > 0), true, 'the page render loads');
    }
    if (entry.id === 'study-helper') {
      // The first question is shown worked out, the way the pet asks it: four choices, one marked.
      assert.equal(await preview.locator('.sample-choice li').count(), 4);
      assert.deepEqual(await preview.locator('.sample-choice li[data-correct]').allTextContents(), ['②영화에서 얻었을 즐거움정답']);
      const question = preview.getByText('친구를 만나려고 한 시간 일하는 걸 포기했다면?', { exact: true });
      const answer = preview.getByText('시급이 1만 원이었다면, 일을 해서 받을 수 있던 1만 원이 기회비용이에요.', { exact: true });
      assert.equal(await answer.isVisible(), false, 'the practice answer stays hidden until asked for');
      await question.press('Enter');
      assert.equal(await answer.isVisible(), true);
      await question.press('Enter');
    }
    await enlarge.focus(); await page.keyboard.press('Enter'); await enlarged.waitFor();
    assert.equal(await enlarged.evaluate(artwork), sectionArtwork, 'enlarging keeps the selected example section');
    await enlarged.getByRole('group', { name: '미리보기 화면', exact: true }).getByRole('button').nth(initialPage).click();
    assert.equal(await enlarged.evaluate(artwork), cardArtwork, 'the enlarged view can switch parts without closing');
    await page.keyboard.press('Escape'); await enlarged.waitFor({ state: 'detached' });
    assert.equal(await full.getAttribute('aria-pressed'), 'true', 'the page keeps the part chosen in the enlarged view');
    await flow.locator('summary').getByText('스킬 출처', { exact: true }).click();
    const source = flow.getByRole('region', { name: '이 펫의 스킬 출처' });
    await source.waitFor();
    const originLink = source.getByRole('link', { name: 'GitHub 원본 보기 ↗', exact: true });
    if (entry.source) assert.equal(await originLink.getAttribute('href'), entry.source);
    else { assert.equal(await originLink.count(), 0); assert.ok((await source.innerText()).includes('자체 제작')); }
    assert.ok((await source.innerText()).includes(['marketing-copy', 'presentation'].includes(entry.id) ? '원본 수정' : entry.source ? '원본 포함' : '자체 제작'));
    assert.equal(await source.getByRole('link', { name: '원작자 결과 예시 ↗', exact: true }).count(), entry.id === 'presentation' ? 1 : 0);
    if (entry.id === 'presentation') assert.ok((await source.locator(':scope > strong').innerText()).startsWith('frontend-slides'));
    const input = flow.getByLabel('펫에게 맡길 일', { exact: true });
    assert.equal(await input.inputValue(), '', 'the request starts empty');
    assert.equal(await flow.getByRole('button', { name: 'Codex에서 시작', exact: true }).isDisabled(), true, 'an empty request cannot start');
    const emptyHint = flow.locator('[data-agent-id="pet-selection.composer.empty-hint"]');
    assert.equal(await emptyHint.innerText(), '할 일을 적으면 시작할 수 있어요. 떠오르지 않으면 ‘예시 넣기’를 눌러 보세요.', 'the disabled start says what is missing');
    await exampleToggle.press('Enter');
    await example.getByRole('button', { name: '이 요청 써보기', exact: true }).click();
    assert.equal(await input.inputValue(), entry.example);
    assert.equal(await emptyHint.count(), 0, 'the hint leaves once there is a request');
    assert.equal(await input.evaluate(node => node === document.activeElement), true, 'the filled example is ready to edit');
    assert.deepEqual(await page.evaluate(() => window.__uiTest.calls.filter(call => /open_pet|save_pet|connect_ai/.test(call.name))), [], 'using the example only fills the draft');
    await openCopy(flow);
    assert.equal(await flow.locator('input[aria-label="Figma 시안 활용"]').count(), entry.id === 'ui-webpage' ? 1 : 0);
    await input.fill(`${entry.example}\n한글 추가 조건`);
    assert.equal(await example.getByRole('button', { name: '이 요청 써보기', exact: true }).count(), 0, 'the example cannot replace a draft');
    await leaveComposer(flow); await dismissRoleDetail(page);
    await chooseRole(page, entry.name);
    await openCopy(flow);
    assert.ok((await input.inputValue()).endsWith('한글 추가 조건'));
    await flow.getByRole('button', { name: '요청만 복사', exact: true }).click();
    assert.ok((await flow.getByLabel('Codex에 보낼 시작 요청', { exact: true }).inputValue()).includes('한글 추가 조건'));
    await flow.getByRole('button', { name: '시작 요청 복사', exact: true }).click();
    await flow.getByText('쓸 Codex 채팅에 붙여넣고 보내세요.', { exact: true }).waitFor();
    const actual = await page.evaluate(() => ({ pet: window.__uiTest.roles.pets[0], prompt: window.__uiTest.clipboard, links: window.__uiTest.state.petLinks, calls: window.__uiTest.calls }));
    assert.deepEqual(actual.pet.template, entry.template); assert.ok(actual.prompt.includes('한글 추가 조건'));
    assert.equal(actual.prompt.includes('계획만 세워줘') || actual.prompt.includes('recipe=presentation'), entry.template.planFirst); assert.equal(actual.links.length, 0);
    assert.equal(actual.calls.filter(call => call.name === 'connect_ai').length, 0, 'prepared host skips setup');
    await page.close();
  }
  checks.push('every catalog role preserves multiline drafts and pinned methods; plan-first only for page/slides; prepared setup is skipped; copy never connects or executes');
  const page = await newPage({ width: 992, height: 688 });
  const initial = structuredClone(base); initial.setup.connections[0].configured = false;
  await mockBridge(page, initial); await page.goto(origin); await openCatalog(page);
  const flow = page.locator('.pet-start');
  const selectWeb = () => chooseRole(page, '웹페이지 만들기');
  const count = name => page.evaluate(name => window.__uiTest.calls.filter(call => call.name === name).length, name);
  const capture = async name => { const file = path.join(screenshotDir, `ux-v2-${name}.png`); await page.screenshot({ path: file, fullPage: true, animations: 'disabled' }); images.push(file); };
  assert.equal(await page.locator('.workspace-role-card').count(), catalog.length - 1, 'every pet has a card except the unlisted one');
  assert.equal(await page.getByRole('button',{name:'펫 고르기',exact:true}).getAttribute('aria-current'),'page');
  assert.deepEqual(await page.locator('.app-header > nav .nav-text').allTextContents(),['펫 고르기','내 작업']);
  assert.equal(await page.locator('.pet-journey').count(), 0);
  assert.equal(await page.locator('.pet-card').count(), 0);
  await page.locator('.workspace-role-card .companion-pet[data-assets="ready"]').first().waitFor();
  assert.equal(await page.locator('.workspace-role-card .companion-pet[data-playing="true"]').count(), 0);
  await page.locator('.app-settings > summary').click(); await page.getByRole('button', { name: '연결 설정', exact: true }).click();
  assert.equal(await page.locator('.workspace-role-card .companion-pet[data-playing="true"]').count(), 0, 'hidden catalog has no active motion');
  await page.getByRole('button', { name: '펫 고르기', exact: true }).click();
  await capture('home');
  for (const [width, height, name] of [[992,688,'desktop'],[794,550,'125-layout'],[661,459,'150-layout'],[375,812,'narrow']]) {
    await page.setViewportSize({width,height}); await selectWeb();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name);
    const button = flow.getByRole('button', { name: 'Codex에서 시작', exact: true }); await button.scrollIntoViewIfNeeded();
    assert.equal(await button.evaluate(button => { const box=button.getBoundingClientRect(); return box.y>=0 && box.bottom<=innerHeight+1 && button.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)); }), true);
    await capture(name); await leaveComposer(flow); await dismissRoleDetail(page);
  }
  await page.setViewportSize({width:992,height:688}); await selectWeb();
  await page.waitForFunction(() => window.__uiTest.onboardingActive);
  await showMore(flow);
  assert.equal(await flow.locator('[data-agent-id="pet-selection.composer.profile"]').getAttribute('open'), null);
  await flow.getByRole('radio',{name:'가볍게',exact:true}).focus(); await page.keyboard.press('ArrowRight');
  assert.equal(await flow.locator('input[aria-label="표준"]').isChecked(),true);
  await openCopy(flow);
  await flow.getByLabel('펫에게 맡길 일',{exact:true}).fill('학과 행사 소개\n날짜와 프로그램 포함');
  await leaveComposer(flow); await dismissRoleDetail(page);
  await page.getByRole('button',{name:'일상',exact:true}).click(); await chooseRole(page, '여행 일정');
  await leaveComposer(flow); await dismissRoleDetail(page); await page.getByRole('button',{name:'업무',exact:true}).click(); await selectWeb();
  assert.ok((await flow.locator('.pet-start-summary').innerText()).includes('Codex · 표준'),'the folded summary shows the kept help style');
  await showMore(flow);
  assert.equal(await flow.locator('input[aria-label="표준"]').isChecked(),true);
  await closePetPanel(flow);
  assert.equal(await flow.getByLabel('펫에게 맡길 일',{exact:true}).inputValue(),'학과 행사 소개\n날짜와 프로그램 포함');
  // First use: the button names the place, so start asks one thing only: the consent to connect Codex.
  await page.evaluate(() => { window.__uiTest.connectionError='fixture unavailable'; });
  await flow.getByRole('button',{name:'Codex에서 시작',exact:true}).click();
  assert.equal(await count('connect_ai'),0,'nothing connects before the user agrees');
  assert.equal(await flow.getByRole('group',{name:'어디서 시작할까요?'}).count(),0,'the place is not asked twice');
  const consent = flow.getByRole('alert').filter({hasText:'Codex와 연결할게요'});
  assert.ok((await consent.innerText()).includes('Claude에서 하려면 위의 ‘시작할 곳’에서 바꿔 주세요.'));
  await consent.getByRole('button',{name:'연결하고 시작',exact:true}).click();
  await flow.getByRole('alert').filter({hasText:'처리하지 못했어요'}).waitFor(); assert.equal(await count('connect_ai'),1);
  assert.equal(await count('open_pet_in_codex'),0,'a failed connection stops before opening Codex');
  assert.equal(await flow.getByText('펫 저장 ✓ · Codex 연결 · 새 대화 열림',{exact:true}).isVisible(),true,'the status line shows where it stopped');
  await page.evaluate(() => { window.__uiTest.connectionError=null; window.__uiTest.holdConnection=true; });
  await flow.getByRole('button',{name:'Codex에서 시작',exact:true}).evaluate(b=>{b.click();b.click();});
  await page.waitForFunction(()=>typeof window.__uiTest.releaseConnection==='function');
  assert.equal(await count('connect_ai'),2,'the choice is remembered and a double click connects once'); assert.equal(await page.getByRole('button',{name:'내 작업',exact:true}).isDisabled(),true);
  await flow.getByText('펫 저장 ✓ · Codex 연결 … · 새 대화 열림',{exact:true}).waitFor();
  await page.evaluate(()=>{window.__uiTest.holdConnection=false;window.__uiTest.releaseConnection();});
  await flow.getByText('펫 저장 ✓ · Codex 연결 ✓ · 새 대화 열림 ✓',{exact:true}).waitFor();
  assert.equal(await count('open_pet_in_codex'),1);
  await showMore(flow);
  await flow.getByRole('radio',{name:'꼼꼼하게',exact:true}).check();
  await flow.getByRole('radio',{name:'표준',exact:true}).check();
  await openCopy(flow);
  await flow.getByRole('button',{name:'요청만 복사',exact:true}).waitFor();
  await page.evaluate(()=>{window.__uiTest.savePetError='fixture save unavailable';});
  await flow.getByRole('button',{name:'요청만 복사',exact:true}).click();
  await flow.getByRole('alert').filter({hasText:'처리하지 못했어요'}).waitFor(); assert.equal(await page.evaluate(()=>window.__uiTest.roles.pets.length),1);
  assert.equal(await flow.getByRole('button',{name:'시작 요청 복사',exact:true}).count(),0,'a failed confirmation offers nothing to copy');
  await page.evaluate(()=>{window.__uiTest.savePetError=null;window.__uiTest.holdSavePet=true;});
  await flow.getByRole('button',{name:'요청만 복사',exact:true}).evaluate(b=>{b.click();b.click();});
  await page.waitForFunction(()=>typeof window.__uiTest.releaseSavePet==='function'); assert.equal(await count('save_pet'),3);
  await page.evaluate(()=>{window.__uiTest.holdSavePet=false;window.__uiTest.releaseSavePet();});
  await flow.getByRole('button',{name:'시작 요청 복사',exact:true}).click();
  await flow.getByText('쓸 Codex 채팅에 붙여넣고 보내세요.',{exact:true}).waitFor();
  assert.equal(await count('save_pet'),3,'copying a confirmed request does not save again');
  assert.ok((await page.evaluate(()=>window.__uiTest.clipboard)).includes('petRevision=2'));
  await showMore(flow);
  await flow.getByRole('checkbox',{name:'Figma 시안 활용',exact:true}).check();
  await openCopy(flow);
  assert.equal(await flow.getByRole('button',{name:'시작 요청 다시 복사',exact:true}).count(),0,'a settings change clears the confirmed request');
  await page.evaluate(()=>{window.__uiTest.clipboardError=true;});
  await flow.getByRole('button',{name:'요청만 복사',exact:true}).click();
  await flow.getByRole('button',{name:'시작 요청 복사',exact:true}).click(); await flow.getByText(/자동 복사가 되지 않았어요/).waitFor();
  const prompt=flow.getByLabel('Codex에 보낼 시작 요청',{exact:true});
  assert.equal(await prompt.isVisible(),true); assert.ok((await prompt.inputValue()).includes('petRevision=3')); assert.ok((await prompt.inputValue()).includes('프레임 링크'));
  assert.equal(await page.evaluate(()=>window.__uiTest.state.petLinks.length),0);
  await page.evaluate(()=>{window.__uiTest.clipboardError=false;});
  await flow.getByRole('button',{name:'시작 요청 복사',exact:true}).click(); await flow.getByText('쓸 Codex 채팅에 붙여넣고 보내세요.',{exact:true}).waitFor();
  const previous=await page.evaluate(()=>window.__uiTest.clipboard);
  await closePetPanel(flow);
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.evaluate(()=>{window.__uiTest.roles.pets[0].revision++;});
  await openCopy(flow);
  await flow.getByRole('button',{name:'시작 요청 다시 복사',exact:true}).click();
  const conflict=flow.getByRole('alert').filter({hasText:'저장한 펫이 다른 곳에서 바뀌었어요'});
  await conflict.waitFor();
  await page.waitForFunction(()=>{const box=document.querySelector('.composer-feedback')?.getBoundingClientRect();return box && box.y>=-1 && box.bottom<=innerHeight+1;});
  const conflictBox=await conflict.boundingBox();
  await capture('revision-conflict');
  assert.ok(conflictBox.y>=-1 && conflictBox.y+conflictBox.height<=689,'revision error and recovery remain visible next to primary action');
  assert.equal(await page.evaluate(()=>window.__uiTest.clipboard),previous); assert.equal(await prompt.count(),0);
  await conflict.getByRole('button',{name:'구성 다시 선택',exact:true}).focus(); await page.keyboard.press('Enter');
  await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='저장한 구성');
  assert.equal(await flow.getByLabel('저장한 구성',{exact:true}).evaluate(el=>document.activeElement===el),true,'recovery focuses latest saved configuration');
  await flow.getByLabel('저장한 구성',{exact:true}).selectOption('ui-pet-0');
  await openCopy(flow);
  await flow.getByRole('button',{name:'요청만 복사',exact:true}).click();
  await flow.getByRole('button',{name:'시작 요청 복사',exact:true}).click(); await flow.getByText('쓸 Codex 채팅에 붙여넣고 보내세요.',{exact:true}).waitFor();
  assert.ok((await page.evaluate(()=>window.__uiTest.clipboard)).includes('petRevision=4'));
  await page.evaluate(uiTemplate=>{
    window.__uiTest.state.petLinks=['11111111-2222-4333-8444-555555555555','11111111-2222-4333-8444-666666666666'].map((threadId,slot)=>({version:1,target:{sourceId:'codex-windows-local',threadId,cwd:'C:/UI fixture only'},slot,revision:1,connected:true,enabled:true,profile:'light',template:uiTemplate,run:null}));
    window.__uiTest.emitEvent('autopets://snapshot',window.__uiTest.state);
  },uiTemplate);
  const beforeB=await page.evaluate(()=>structuredClone(window.__uiTest.state.petLinks[1]));
  await openChange(flow);
  await flow.getByLabel('UI 펫을 적용할 채팅',{exact:true}).selectOption(JSON.stringify(['codex-windows-local','11111111-2222-4333-8444-555555555555','C:/UI fixture only']));
  await flow.getByRole('button',{name:'이 채팅에서 시작',exact:true}).click();
  await flow.locator('.composer-applied').waitFor();
  await flow.getByText('펫 설정을 적용했어요.',{exact:true}).waitFor();
  assert.deepEqual(await page.evaluate(()=>window.__uiTest.state.petLinks[1]),beforeB);
  assert.equal(await page.evaluate(()=>window.__uiTest.state.petLinks[0].profile),'standard');
  await leaveComposer(flow); await dismissRoleDetail(page);
  await page.waitForFunction(()=>!window.__uiTest.onboardingActive);
  assert.deepEqual(await page.evaluate(()=>window.__uiTest.petVisibility),[true,true,true]);
  await page.evaluate(()=>{
    window.__uiTest.state.petLinks[0].run={id:'a-plan',state:'waiting',profile:'plan',model:'gpt-6-luna',effort:'low'};
    window.__uiTest.state.petLinks[1].run={id:'b-done',state:'complete',profile:'light',model:'gpt-6-luna',effort:'low'};
    window.__uiTest.emitEvent('autopets://snapshot',window.__uiTest.state);
  });
  await page.getByRole('button',{name:'내 작업',exact:true}).click();
  await page.getByRole('heading',{name:'확인이 필요해요1',exact:true}).waitFor();
  assert.deepEqual(await page.locator('.workspace-activity > h2').allTextContents(),['확인이 필요해요1','최근 결과1']);
  await page.locator('.pet-card-0 .explicit-chat-help > summary').click();
  await page.locator('.pet-card-0').getByRole('button',{name:'구현 요청 복사',exact:true}).click();
  assert.equal(await page.evaluate(()=>window.__uiTest.clipboard),'그대로 구현해줘');
  assert.equal(await page.evaluate(()=>window.__uiTest.calls.some(c=>/submit|send|execute_pet/.test(c.name))),false);
  await capture('returning');
  checks.push('single-screen composer: per-role drafts, keyboard profiles, failed setup/save, duplicate locking, clipboard fallback, stale revision recovery, exact A apply with unchanged B, home priority, temporary overlay suppression and no auto submission; small viewports approximate DPI, not native DPI evidence');
  await page.getByRole('button',{name:'펫 고르기',exact:true}).click(); await selectWeb();
  await openCopy(flow);
  await showMore(flow);
  await page.evaluate(template=>{window.__uiTest.roles.pets.push({id:'unsupported',revision:1,template:{...template,planning:{model:'gpt-6-sol',reasoning:'xhigh'}}});window.__uiTest.emitEvent('autopets://roles-changed',{});},uiTemplate);
  await flow.getByLabel('저장한 구성',{exact:true}).selectOption('unsupported');
  await openCopy(flow);
  await flow.getByRole('alert').filter({hasText:'사용할 수 없는 작업 설정이에요'}).waitFor();
  assert.equal(await flow.getByRole('button',{name:'요청만 복사',exact:true}).isDisabled(),true);
  await showMore(flow);
  await flow.getByLabel('저장한 구성',{exact:true}).selectOption('ui-pet-0');
  await openCopy(flow);
  const prior=await page.evaluate(()=>window.__uiTest.clipboard);
  // Copy re-verifies the confirmed request; an unreadable host clears it without copying.
  await flow.getByRole('button',{name:'요청만 복사',exact:true}).click();
  await flow.getByLabel('Codex에 보낼 시작 요청',{exact:true}).waitFor();
  await page.evaluate(()=>{
    const invoke=window.__TAURI_INTERNALS__.invoke;let once=true;
    window.__TAURI_INTERNALS__.invoke=async(name,args)=>{if(name==='roles_snapshot'&&once){once=false;return null;}return invoke(name,args);};
  });
  await flow.getByRole('button',{name:'시작 요청 복사',exact:true}).click();
  await flow.getByRole('alert').filter({hasText:'처리하지 못했어요'}).waitFor();
  assert.equal(await page.evaluate(()=>window.__uiTest.clipboard),prior);
  assert.equal(await flow.getByLabel('Codex에 보낼 시작 요청',{exact:true}).count(),0);
  await showMore(flow);
  await flow.getByRole('radio',{name:'꼼꼼하게',exact:true}).check();
  await openCopy(flow);
  await page.evaluate(()=>{
    const invoke=window.__TAURI_INTERNALS__.invoke;
    window.__TAURI_INTERNALS__.invoke=async(name,args)=>{const value=await invoke(name,args);if(name==='save_pet')window.__uiTest.roles.pets.find(p=>p.id===value.id).revision++;return value;};
  });
  await flow.getByRole('button',{name:'요청만 복사',exact:true}).click();
  await flow.getByRole('alert').filter({hasText:'저장한 펫이 다른 곳에서 바뀌었어요'}).waitFor();
  assert.equal(await page.evaluate(()=>window.__uiTest.clipboard),prior);
  assert.equal(await flow.getByLabel('Codex에 보낼 시작 요청',{exact:true}).count(),0);
  await leaveComposer(flow);
  await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='웹페이지 만들기 펫 선택');
  checks.push('unsupported routing, unavailable fresh snapshot and revision changed immediately after save never produce a request; closing restores keyboard focus');
  await page.close();

  // `$autopets` from a Codex chat: choosing the pet type is enough; start types the request into that same chat.
  const CALLING = '22222222-3333-4444-8555-666666666666';
  const chatPage = await newPage({ width: 992, height: 688 });
  const chatState = structuredClone(base);
  chatState.setup.setupChat = { sourceId: 'codex-windows-local', threadId: CALLING, cwd: 'C:/UI fixture only/calling' };
  await mockBridge(chatPage, chatState);
  await chatPage.addInitScript(() => {
    const original = window.__TAURI_INTERNALS__.invoke;
    window.__TAURI_INTERNALS__.invoke = async (name, args) => {
      if (name === 'open_pet_in_codex_chat') {
        window.__uiTest.calls.push({ name, args: structuredClone(args) });
        if (window.__uiTest.holdChat) await new Promise(resolve => { window.__uiTest.releaseChat = resolve; });
        if (window.__uiTest.chatPromptTooLong) throw 'prompt-too-long';
        return null;
      }
      return original(name, args);
    };
  });
  await chatPage.goto(origin); await chooseRole(chatPage, '웹페이지 만들기');
  const chatFlow = chatPage.locator('.pet-start');
  await chatFlow.locator('.pet-start-chat').waitFor();
  assert.ok((await chatFlow.locator('.pet-start-summary').innerText()).includes('Codex 채팅 calling · 66666666'), 'a chat Codex has not named yet keeps folder · id');
  // Codex named (or renamed) the chat meanwhile: coming back to the app shows that name; the id stays on hover.
  await chatPage.evaluate(id => { window.__uiTest.chatTitles = { [id]: '학과 행사 페이지' }; window.dispatchEvent(new Event('focus')); }, CALLING);
  await chatPage.waitForFunction(() => document.querySelector('.pet-start-summary')?.textContent?.includes('Codex 채팅 학과 행사 페이지 ·'));
  assert.equal(await chatFlow.locator('.pet-start-chat strong').innerText(), '학과 행사 페이지', 'the calling chat is named next to the request');
  assert.match(await chatFlow.locator('.pet-start-summary > span').first().getAttribute('title'), new RegExp(`calling · ${CALLING}$`), 'hover keeps the folder and full chat id');
  const startHere = chatFlow.getByRole('button', { name: '이 채팅에서 시작', exact: true });
  assert.equal(await startHere.getAttribute('data-agent-id'), 'pet-selection.composer.start');
  assert.equal(await startHere.isEnabled(), true, 'from the calling chat the extra request is optional');
  assert.equal(await chatPage.evaluate(() => window.__uiTest.calls.some(call => /continue_pet|save_pet|connect_ai|open_pet/.test(call.name))), false, 'choosing a pet sends nothing');
  await chatPage.waitForFunction(() => window.__uiTest.onboardingActive === true);
  await chatPage.evaluate(() => { window.__uiTest.holdChat = true; });
  await startHere.evaluate(button => { button.click(); button.click(); });
  await chatFlow.getByText('펫 저장 ✓ · 채팅 열기 …', { exact: true }).waitFor();
  await chatPage.evaluate(() => { window.__uiTest.holdChat = false; window.__uiTest.releaseChat(); });
  await chatFlow.getByText('펫 저장 ✓ · 채팅 열기 ✓', { exact: true }).waitFor();
  await chatFlow.getByText('Codex 채팅을 열었어요. 입력칸의 요청을 확인하고 보내 주세요.', { exact: true }).waitFor();
  // The pet now works in Codex: minimizing Codex focuses this screen, which must not hide the working pet.
  await chatPage.waitForFunction(() => window.__uiTest.onboardingActive === false);
  const typed = await chatPage.evaluate(() => window.__uiTest.calls.filter(call => call.name === 'open_pet_in_codex_chat').map(call => call.args));
  assert.equal(typed.length, 1, 'a double click opens the chat once');
  assert.equal(typed[0].threadId, CALLING); assert.equal(typed[0].cwd, 'C:/UI fixture only/calling');
  assert.ok(typed[0].prompt.includes(`petId=${typed[0].petId}, petRevision=${typed[0].expectedRevision}`));
  assert.ok(typed[0].prompt.includes('이 채팅에서 앞서 요청한 일을 이 펫으로'), 'without extra text the pet takes over the request already in the chat');
  assert.equal(await chatPage.evaluate(() => window.__uiTest.calls.some(call => /continue_pet|open_pet_in_codex$|apply_pet|connect_ai|submit|send|execute/.test(call.name))), false,
    'it only types into the calling chat: never queues or sends, opens another chat, or reconnects (which would forget the calling chat)');
  // A request too long for the link falls back to copying, as for a new chat.
  await chatFlow.getByLabel('펫에게 맡길 일', { exact: true }).fill('추가 조건');
  await chatPage.waitForFunction(() => window.__uiTest.onboardingActive === true);
  await chatPage.evaluate(() => { window.__uiTest.chatPromptTooLong = true; });
  await startHere.click();
  await chatFlow.getByText('쓸 Codex 채팅에 붙여넣고 보내세요.', { exact: true }).waitFor();
  assert.ok((await chatPage.evaluate(() => window.__uiTest.clipboard)).includes('추가 조건'));
  const callingImage = path.join(screenshotDir, 'ux-v2-calling-chat.png'); await chatPage.screenshot({ path: callingImage, fullPage: true, animations: 'disabled' }); images.push(callingImage);
  await chatPage.close();

  // A pet recommended for a linked chat: the chat's request is shown, and start applies the pet to that chat.
  const R = '33333333-4444-4555-8666-777777777777';
  const recPage = await newPage({ width: 992, height: 688 });
  const recState = structuredClone(base);
  const recLink = { version: 1, target: { sourceId: 'codex-windows-local', threadId: R, cwd: 'C:/UI fixture only/rec' }, slot: 0, revision: 2, connected: true, enabled: true, profile: 'light', template: structuredClone(uiTemplate), run: null };
  recState.petLinks = [recLink];
  recState.petRecommendations = [{ id: 'rec-1', target: recLink.target, turnId: 'turn-1', source: 'hook', state: 'shown', request: '동아리 소개 페이지를 만들어줘', requestTruncated: false,
    candidates: [{ petId: 'ui-webpage', reason: '웹페이지 요청', cues: [] }], acceptedPetId: null, createdAt: 1, updatedAt: 1 }];
  await mockBridge(recPage, recState);
  await recPage.goto(origin);
  // The app opens the pet after the user accepts the recommendation on the card or the desktop pet.
  await recPage.getByRole('button', { name: '웹페이지 만들기 펫 사용하기', exact: true }).waitFor();
  await recPage.evaluate(() => window.__uiTest.emitEvent('autopets://open-recommendation', { id: 'rec-1', petId: 'ui-webpage' }));
  const recFlow = recPage.locator('.pet-start');
  const fromChat = recFlow.getByRole('region', { name: 'Codex 채팅에서 온 요청', exact: true });
  await fromChat.waitFor();
  assert.ok((await fromChat.innerText()).includes('동아리 소개 페이지를 만들어줘'));
  assert.equal(await recFlow.getByLabel('펫에게 맡길 일', { exact: true }).count(), 0, 'the chat request replaces the input; editing it is under "시작 설정"');
  await recFlow.getByRole('button', { name: '이 채팅에서 시작', exact: true }).click();
  await recFlow.locator('.composer-applied').waitFor();
  const recCalls = await recPage.evaluate(() => window.__uiTest.calls);
  assert.deepEqual(recCalls.filter(call => call.name === 'apply_pet_link_template').map(call => call.args.target.threadId), [R]);
  assert.equal(recCalls.some(call => /continue_pet|open_pet_in_codex|submit|send|execute/.test(call.name)), false, 'applying never sends the request for the user');
  await recPage.close();
  checks.push('calling chat: pet choice alone types the request into the chat that ran $autopets, once, with a save/type status line, no queue/send, no reconnect and no new chat; too-long requests are copied; a recommended chat shows its request and start applies only to that chat without sending');
  return images;
};
