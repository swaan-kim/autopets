// Run with the repository's Playwright dependency. No HTTP server or AI account is needed.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: chromium.executablePath(),
  });
  try {
    const served = process.env.COMPANION_PREVIEW_URL;
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      reducedMotion: served ? 'no-preference' : 'reduce',
    });
    if (served)
      await context.grantPermissions(['clipboard-read', 'clipboard-write'], {
        origin: new URL(served).origin,
      });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const url = served || pathToFileURL(path.join(__dirname, 'companions', 'index.html')).href;
    await page.goto(url);
    const id = (name) => page.locator('#' + name);
    const tab = (name) => page.locator('nav a[href="#' + name + '"]').click();
    const text = async (name, expected) =>
      assert.ok(
        (await id(name).innerText()).includes(expected),
        name + ' should contain ' + expected,
      );
    const submit = (name) =>
      id(name).locator('button[type=submit],button:not([type])').first().click();
    const shot = async (name) => {
      if (process.env.COMPANION_SCREENSHOTS)
        await page.screenshot({
          path: path.join(process.env.COMPANION_SCREENSHOTS, name + '.png'),
          fullPage: true,
        });
    };
    await submit('sniff');
    await text('fetch-result', '진초록');
    await shot('moka');
    await id('fetch-result').getByRole('button', { name: '다음 기억' }).click();
    await text('fetch-result', '도보');
    await id('fetch-result').getByRole('button', { name: '요청에 붙이기' }).click();
    await text('fetch-result', '참고할 기억');
    await text('fetch-result', '초대 문구 써줘');
    if (served) {
      await id('fetch-result').getByRole('button', { name: '요청 복사' }).click();
      assert.match(
        await page.evaluate(() => navigator.clipboard.readText()),
        /참고할 기억\r?\n.*도보/,
      );
    }
    await id('request').fill('자몽에이드 가격표');
    await submit('sniff');
    await text('fetch-result', '아직 흔적이 없어요');
    await page.locator('summary').filter({ hasText: '기억 보관함' }).click();
    await id('memory').fill('자몽에이드 가격표는 4천 원이에요.');
    await submit('save-memory');
    await page.reload();
    await id('request').fill('자몽에이드 가격표');
    await submit('sniff');
    await text('fetch-result', '4천 원');
    await page.locator('summary').filter({ hasText: '기억 보관함' }).click();
    await id('memory-list')
      .getByRole('button', { name: /자몽에이드.*지우기/ })
      .click();
    await submit('sniff');
    await text('fetch-result', '아직 흔적이 없어요');
    await tab('bird');
    await id('choices').getByRole('button', { name: /두 줄/ }).click();
    await id('axis').selectOption('tone');
    await id('choices')
      .getByRole('button', { name: /다정하게/ })
      .click();
    await id('axis').selectOption('order');
    await id('choices')
      .getByRole('button', { name: /마감 먼저/ })
      .click();
    await id('action-text').fill('영화제 자원활동 신청');
    await id('time-text').fill('목요일 오후 2시');
    await submit('rehearse');
    await text('bird-out', '마감 · 목요일 오후 2시\n영화제 자원활동 신청을 부탁드려요');
    await shot('pico');
    await page.reload();
    await text('learned', '두 줄 · 다정하게 · 마감 먼저');
    if (served) {
      await id('learned').getByRole('button', { name: 'AI용 말투 지침 복사' }).click();
      assert.match(
        await page.evaluate(() => navigator.clipboard.readText()),
        /두 줄.*다정.*마감을 먼저/,
      );
    }
    await id('forget').click();
    await text('learned', '씨앗을 받으면');
    await tab('cat');
    await text('cat-result', '흔적 2곳');
    await shot('nabi');
    await id('cat-result')
      .getByRole('button', { name: /빈칸 후보/ })
      .click();
    const selection = await id('draft').evaluate((el) =>
      el.value.slice(el.selectionStart, el.selectionEnd),
    );
    assert.equal(selection, '[전시장 이름]');
    await id('draft-file').setInputFiles({
      name: '초안.md',
      mimeType: 'text/markdown',
      buffer: Buffer.from('워크숍은 [장소]에서 열려요.'),
    });
    await page.getByText('초안.md의 사본을 열었어요.').waitFor();
    await text('cat-result', '흔적 1곳');
    assert.equal(await id('draft').inputValue(), '워크숍은 [장소]에서 열려요.');
    await id('draft-file').setInputFiles({
      name: '긴 초안.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('가'.repeat(6001)),
    });
    await page.getByText('6,000자 이내의 초안을 열 수 있어요.').waitFor();
    assert.equal(await id('draft').inputValue(), '워크숍은 [장소]에서 열려요.');
    await id('draft').fill('전시장소는 강당입니다.\nTODO: 지도 넣기');
    await text('cat-result', '흔적 1곳');
    await id('editor').uncheck();
    await text('cat-result', '고른 흔적이 없어요');
    await id('slots').uncheck();
    await text('cat-result', '당번을 쉬고 있어요');
    await id('slots').check();
    await id('editor').check();
    await id('draft').fill('');
    await text('cat-result', '초안을 기다려요');
    await id('draft').fill('자세한 [안내](https://example.org)를 참고하세요.');
    await text('cat-result', '고른 흔적이 없어요');
    await id('pat').click();
    await text('speech', '손에 볼을');
    await page.goBack();
    assert.equal(await page.locator('nav a[aria-current]').getAttribute('href'), '#bird');
    await page.setViewportSize({ width: 360, height: 800 });
    for (const key of ['dog', 'bird', 'cat']) {
      await tab(key);
      assert.ok(await id(key).isVisible());
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'mobile width ' + key,
      );
      await page.locator('.ref summary').click();
      assert.match(await id('reference').locator('a').getAttribute('href'), /^https:/);
      await page.locator('.ref summary').click();
    }
    assert.deepEqual(errors, []);
    console.log(
      'PASS: three service loops, state, correction, empty states, references, mobile navigation and layout',
      url.startsWith('file:') ? '(offline file)' : '(served, clipboard)',
    );
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
