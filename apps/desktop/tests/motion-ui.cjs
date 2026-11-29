const { openCatalog, chooseRole } = require('./entry-navigation.cjs');
const assert = require('node:assert/strict');

// App motion (app/motion.ts + the Motion section of style.css). Fixture only.
// Every check waits for the motion to finish instead of sleeping a fixed time.
const settle = page => page.waitForFunction(() => document.getAnimations()
  .filter(animation => animation.playState === 'running' && animation.effect?.getComputedTiming().iterations !== Infinity).length === 0);
const pill = bar => bar.evaluate(element => {
  const thumb = element.querySelector(':scope > .seg-thumb').getBoundingClientRect();
  const selected = [...element.querySelectorAll(':scope > button')].find(button => button.getAttribute('aria-pressed') === 'true' || button.getAttribute('aria-selected') === 'true');
  const box = selected.getBoundingClientRect();
  return { selected: selected.textContent, thumb: { x: thumb.x, w: thumb.width, cx: thumb.x + thumb.width / 2 }, box: { x: box.x, w: box.width, cx: box.x + box.width / 2 } };
});
const assertPillOn = async (bar, name, message) => {
  const state = await pill(bar);
  assert.equal(state.selected, name, message);
  assert.ok(Math.abs(state.thumb.x - state.box.x) < 1.5 && Math.abs(state.thumb.w - state.box.w) < 1.5, `${message}: the pill sits on ${name}`);
};
const centerOf = async locator => { const box = await locator.boundingBox(); return { x: box.x + box.width / 2, y: box.y + box.height / 2 }; };
const activeName = page => page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');

async function tabBars(page, checks) {
  await openCatalog(page);
  const shelf = page.locator('.workspace-shelf-tabs');
  await settle(page);
  await assertPillOn(shelf, '펫 둘러보기', 'shelf starts on 펫 둘러보기');
  // Click: the pill slides to the clicked tab and its content shows.
  await shelf.getByRole('button', { name: '스킬·도구', exact: true }).click();
  await settle(page);
  await assertPillOn(shelf, '스킬·도구', 'click selects 스킬·도구');
  assert.equal(await page.locator('.workspace-role-grid').count(), 0, 'the pet cards left with the tab');
  await shelf.getByRole('button', { name: '펫 둘러보기', exact: true }).click();
  await page.locator('.workspace-role-grid').waitFor();

  // Drag: press 전체, drag across 일상 to past 업무, release.
  const bar = page.locator('.pet-category-tabs');
  const names = ['전체', '일상', '업무'];
  const [all, daily, work] = await Promise.all(names.map(name => centerOf(bar.getByRole('button', { name, exact: true }))));
  const cardsFor = () => page.locator('.workspace-role-card').count();
  const allCards = await cardsFor();
  await page.mouse.move(all.x, all.y); await page.mouse.down();
  assert.equal(await bar.getAttribute('data-pressing'), '', 'pressing grows the pill');
  await settle(page);
  assert.equal(await bar.locator('.seg-thumb').evaluate(element => getComputedStyle(element).scale), '1.1 1.28', 'the pressed pill is 1.1 × 1.28');
  await page.mouse.move(daily.x, daily.y, { steps: 8 });
  assert.equal(await bar.getByRole('button', { name: '일상', exact: true }).getAttribute('aria-pressed'), 'true', 'passing 일상 selects it at once');
  const pastEnd = work.x + 200;
  await page.mouse.move(pastEnd, work.y, { steps: 10 });
  assert.equal(await bar.getByRole('button', { name: '업무', exact: true }).getAttribute('aria-pressed'), 'true', 'passing 업무 selects it');
  const stretched = await pill(bar);
  assert.ok(stretched.thumb.cx > work.x + 20 && stretched.thumb.cx < work.x + 200 * .22 + 2, `past the end the pill follows only 0.22× (center ${stretched.thumb.cx - work.x}px past 업무)`);
  await page.mouse.up();
  await settle(page);
  await assertPillOn(bar, '업무', 'release snaps to the nearest tab');
  assert.equal(await bar.getAttribute('data-pressing'), null, 'the pill is back to its size');
  assert.ok(await cardsFor() < allCards, 'the cards follow the dragged selection');

  // Keyboard: arrows, Home and End move selection and focus.
  await bar.getByRole('button', { name: '업무', exact: true }).focus();
  await page.keyboard.press('Home');
  assert.equal(await activeName(page), '전체'); await settle(page); await assertPillOn(bar, '전체', 'Home');
  await page.keyboard.press('ArrowRight');
  assert.equal(await activeName(page), '일상'); await settle(page); await assertPillOn(bar, '일상', 'ArrowRight');
  await page.keyboard.press('End');
  await settle(page); await assertPillOn(bar, '업무', 'End');
  await page.keyboard.press('Home'); await settle(page);
  checks.push('motion tabs: click, drag (selection follows, 0.22× past the end, snaps on release) and Home/Arrow/End move one floating pill');
}

async function previewTabsAndPopup(page, checks) {
  await chooseRole(page, '발표자료 만들기');
  const views = page.locator('.pet-start .example-page-picker').first();
  await views.waitFor();
  await views.getByRole('button', { name: '목표', exact: true }).click(); await settle(page);
  await assertPillOn(views, '목표', 'the pill moves to 목표');
  const art = page.locator('.pet-start figure.result-preview').first();
  const before = await art.innerText();
  await views.getByRole('button', { name: '진행 현황', exact: true }).click();
  await settle(page);
  await assertPillOn(views, '진행 현황', 'the pill moves to 진행 현황');
  assert.notEqual(await art.innerText(), before, 'the preview shows 진행 현황');
  await page.keyboard.press('ArrowRight'); await settle(page);
  await assertPillOn(views, '남은 과제', 'ArrowRight on the preview tabs');

  // 크게 보기: rises in, the app steps back; Escape and the backdrop close it, focus returns.
  const opener = page.locator('.pet-start').getByRole('button', { name: '크게 보기 ↗', exact: true }).first();
  const shellScale = () => page.locator('.app-shell').evaluate(element => getComputedStyle(element).scale);
  for (const close of ['Escape', 'backdrop']) {
    await opener.click();
    const dialog = page.locator('dialog.result-example-dialog[open]');
    await dialog.waitFor(); await settle(page);
    assert.equal(await shellScale(), '0.965', 'the app behind steps back while the popup is open');
    if (close === 'Escape') await page.keyboard.press('Escape'); else await page.mouse.click(6, 6);
    await page.waitForFunction(() => !document.querySelector('dialog.result-example-dialog[open]'));
    assert.equal(await activeName(page), '크게 보기 ↗', `${close} returns focus to the button`);
    await page.locator('dialog.result-example-dialog').waitFor({ state: 'detached' });   // it leaves after its motion
    await settle(page);
    assert.match(await shellScale(), /^(none|1)$/, 'the app is back to full size');
  }
  checks.push('motion popup: 크게 보기 rises in with the app scaled to .965; Escape and backdrop close it after the motion and focus returns');
  await page.locator('.pet-start').getByRole('button', { name: '← 돌아가기', exact: true }).click();
  await page.locator('.workspace-shelf-tabs').waitFor();
}

async function modal(page, checks) {
  // Through the floating settings menu (fades and grows) to the earlier task list.
  await page.locator('.app-settings > summary').click();
  await page.getByRole('button', { name: '연결 설정', exact: true }).click();
  await page.getByText('이전에 연결한 작업', { exact: true }).click();
  const trigger = page.getByRole('button', { name: '근거 자료 조사 작업 상세', exact: true }).first();
  await trigger.waitFor();
  for (const close of ['Escape', 'backdrop']) {
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: '근거 자료 조사', exact: true });
    await dialog.waitFor(); await settle(page);
    if (close === 'Escape') await page.keyboard.press('Escape'); else await page.mouse.click(6, 6);
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), '근거 자료 조사 작업 상세', `${close} returns focus to the task button`);
    await settle(page);
    assert.equal(await page.locator('[data-exiting]').count(), 0, 'the closing copy is removed after its motion');
  }
  checks.push('motion modal: task details close with Escape and the backdrop, focus returns to the opener, the exit copy is removed');
}

async function details(page, checks) {
  await openCatalog(page);
  const fold = page.locator('details.pet-disclosure');
  const summary = fold.locator('summary');
  const gallery = page.getByRole('region', { name: '이미지와 영상 아이디어', exact: true });
  const contentHeight = () => fold.evaluate(element => parseFloat(getComputedStyle(element, '::details-content').height) || 0);
  // Three quick presses while it is still moving: it ends open, with its content, and stays open.
  await summary.click(); await summary.click(); await summary.click();
  await settle(page);
  assert.equal(await fold.evaluate(element => element.open), true, 'an odd number of presses leaves it open');
  await gallery.waitFor();
  assert.ok(await contentHeight() > 100, 'the content is at its full height');
  await page.waitForTimeout(300);
  assert.equal(await fold.evaluate(element => element.open), true, 'it stays open after the motion');
  // Close and reopen mid-close.
  await summary.click(); await summary.click();
  await settle(page);
  assert.equal(await fold.evaluate(element => element.open), true, 'reopening while it closes keeps it open');
  assert.ok(await gallery.isVisible() && await contentHeight() > 100, 'and its content is shown');
  await summary.click(); await settle(page);
  assert.equal(await contentHeight(), 0, 'closing folds it to 0');
  assert.equal(await gallery.count(), 0, 'its content leaves with it');
  checks.push('motion details: repeated presses while folding end in the right state, open stays open, closed folds to 0');
}

async function fastNavigation(page, checks) {
  const nav = name => page.locator('.app-header nav').getByRole('button', { name, exact: true });
  await nav('내 작업').click(); await nav('펫 고르기').click(); await nav('내 작업').click(); await nav('펫 고르기').click();
  await settle(page);
  assert.equal(await page.locator('.pet-workspace-v2').getAttribute('data-view'), 'catalog', 'the last screen pressed is shown');
  assert.equal(await page.locator('.main-content').evaluate(element => getComputedStyle(element).opacity), '1');
  const shelf = page.locator('.workspace-shelf-tabs');
  for (const name of ['스킬·도구', '내 펫', '펫 둘러보기', '내 펫']) await shelf.getByRole('button', { name, exact: true }).click();
  await settle(page);
  await assertPillOn(shelf, '내 펫', 'the last tab pressed is selected');
  await page.getByRole('heading', { name: '즐겨찾기', exact: true }).waitFor();
  checks.push('motion: quick screen and tab changes end on the last one pressed, fully shown');
}

async function reduced(page, checks) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openCatalog(page);
  await page.getByRole('button', { name: '펫 둘러보기', exact: true }).click();
  const bar = page.locator('.pet-category-tabs');
  await bar.getByRole('button', { name: '일상', exact: true }).click();
  await assertPillOn(bar, '일상', 'with reduced motion the pill is there at once');
  const durations = await page.evaluate(() => {
    const of = (element, pseudo) => getComputedStyle(element, pseudo).transitionDuration.split(',').map(value => parseFloat(value));
    return [...of(document.querySelector('.seg-thumb')), ...of(document.querySelector('details.pet-disclosure'), '::details-content'),
      ...of(document.querySelector('.app-shell')), ...of(document.querySelector('.app-shell button'))];
  });
  assert.ok(durations.every(value => value === 0), `every transition is 0 s (${durations})`);
  await page.locator('.app-header nav').getByRole('button', { name: '내 작업', exact: true }).click();
  assert.equal(await page.evaluate(() => document.getAnimations().filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity).length), 0, 'no screen or popup motion runs');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  checks.push('motion: with prefers-reduced-motion every new transition is 0 s and nothing animates');
}

exports.runMotionChecks = async ({ newPage, mockBridge, fixture, origin, checks, recordVideo = false }) => {
  const page = await newPage({ width: 1120, height: 880 }, recordVideo);
  await mockBridge(page, structuredClone(fixture));
  await page.goto(origin);
  await tabBars(page, checks);
  await details(page, checks);
  await previewTabsAndPopup(page, checks);
  await modal(page, checks);
  await fastNavigation(page, checks);
  await reduced(page, checks);
  const video = page.video();
  await page.close();
  return video ? [await video.path()] : [];
};
