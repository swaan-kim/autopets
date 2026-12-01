import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
const origin = 'http://127.0.0.1:41877';
const browser = await chromium.launch();
try {
  const p = await browser.newPage();
  await p.goto(origin + '/#focus');
  await p.clock.install();
  await p.getByText('집중 시작', { exact: true }).click();
  await p.locator('textarea').fill('포스터 색상 정하기');
  await p.getByText('기다리는 방식', { exact: true }).click();
  await p.locator('input[type=checkbox]').check();
  await p.getByRole('button', { name: '쉬는 피드' }).click();
  await p.clock.runFor(6300);
  await p.getByRole('status').filter({ hasText: '꾸벅' }).waitFor();
  await p.clock.runFor(6300);
  await p.getByText('피드를 잠시 덮었어요.').waitFor();
  await p.getByText('↶ 포스터 색상 정하기').waitFor();
  await p.screenshot({ path: '.local/arcade/focus.png' });
  await p.getByRole('button', { name: '지금은 쉬기' }).click();
  assert.equal(await p.locator('.feed-cover').count(), 0);
  await p.getByRole('button', { name: '작업 메모' }).click();
  assert.equal(await p.locator('textarea').inputValue(), '포스터 색상 정하기');
} finally {
  await browser.close();
}

const ext = fileURLToPath(new URL('focus-extension/', import.meta.url));
const ctx = await chromium.launchPersistentContext('', {
  channel: 'chromium',
  headless: true,
  args: ['--disable-extensions-except=' + ext, '--load-extension=' + ext],
});
try {
  const worker = ctx.serviceWorkers()[0] || (await ctx.waitForEvent('serviceworker'));
  const work = await ctx.newPage();
  await work.goto(origin + '/#focus');
  await worker.evaluate(async () => {
    const [t] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    await toggleWork(t.id);
  });
  await work.getByText('내 작업 탭에 연결됨').waitFor();
  await work.getByText('기다리는 방식', { exact: true }).click();
  await work.locator('input[type=checkbox]').check();
  await work.locator('select').selectOption('1');
  await ctx.route('https://www.instagram.com/**', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<title>Test feed</title><p>Original fixture</p>' }),
  );
  const feed = await ctx.newPage();
  await feed.goto('https://www.instagram.com/');
  await feed.bringToFront();
  await feed.waitForFunction(() => document.visibilityState === 'visible');
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let s;
  for (let i = 0; i < 30; i++) {
    s = await worker.evaluate(async () => {
      const s = await load();
      await refresh(s);
      return s;
    });
    if (s.since) break;
    await sleep(200);
  }
  assert.ok(s.since, 'Foreground feed starts the clock');
  const cdp = await ctx.newCDPSession(feed);
  await worker.evaluate(async () => {
    const s = await load();
    await put({ ...s, since: Date.now() - 33000 });
  });
  let sleepy = false;
  for (let i = 0; i < 30; i++) {
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    sleepy = nodes.some((n) => n.name?.value === '조용히 졸기 시작한 강아지');
    if (sleepy) break;
    await sleep(200);
  }
  assert.ok(sleepy, 'Quiet half-time pet appears before the guard');
  await worker.evaluate(async () => {
    const s = await load();
    await put({ ...s, since: Date.now() - 61000 });
  });
  // Read accessible controls including the extension's closed shadow root.
  async function findButton(name) {
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    return nodes.find((n) => n.role?.value === 'button' && n.name?.value === name);
  }
  let button;
  for (let i = 0; i < 30; i++) {
    button = await findButton('작업으로 돌아가기');
    if (button) break;
    await sleep(200);
  }
  assert.ok(button, 'Guard appears over the fixture');
  const { object } = await cdp.send('DOM.resolveNode', { backendNodeId: button.backendDOMNodeId });
  await cdp.send('Runtime.callFunctionOn', {
    objectId: object.objectId,
    functionDeclaration: 'function(){this.click()}',
  });
  await work.waitForFunction(() => !document.hidden);
  assert.equal(await feed.locator('p').innerText(), 'Original fixture');
  assert.equal(await worker.evaluate(async () => (await load()).returns), 1);
  await work.getByRole('button', { name: '집중 종료' }).click();
  console.log(
    'Focus passed: dog posture, voluntary break, reversible cover, note retention, extension guard and actual tab return.',
  );
} finally {
  await ctx.close();
}
