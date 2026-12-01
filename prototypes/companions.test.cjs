// Run with the repository's Playwright dependency. No HTTP server or AI account is needed.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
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
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        get() {
          throw new Error('Clipboard is disabled');
        },
      });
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
    await text('fetch-result', '물어온 기억');
    await id('request').fill('작은 사진전 전시 장소');
    await submit('sniff');
    await text('fetch-result', '모퉁이');
    await shot('moka');
    await id('fetch-result').getByRole('button', { name: '다음 기억' }).click();
    await text('fetch-result', '도보');
    await id('fetch-result').getByRole('button', { name: '작업 문서에 넣기' }).click();
    await text('fetch-result', '작업 문서에 넣었어요');
    assert.match(await id('draft').inputValue(), /도보 5분/);
    await id('fetch-result').getByRole('button', { name: '작업 문서에 넣기' }).click();
    await text('fetch-result', '이미 문서에 있어요');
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
    assert.match(
      await id('draft').inputValue(),
      /마감 · 목요일 오후 2시\n영화제 자원활동 신청을 부탁드려요/,
    );
    await shot('pico');
    await page.reload();
    await text('learned', '두 줄 · 다정하게 · 마감 먼저');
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
    await page.getByText('선택한 파일의 사본을 열었어요.').waitFor();
    await text('cat-result', '흔적 1곳');
    assert.equal(await id('draft').inputValue(), '워크숍은 [장소]에서 열려요.');
    await id('draft').evaluate((el) => el.setSelectionRange(0, 3));
    await id('remember-selection').click();
    await text('file-status', '모카의 보관함에 넣었어요');
    await tab('dog');
    await page.locator('summary').filter({ hasText: '기억 보관함' }).click();
    assert.ok(await id('memory-list').getByText('워크숍', { exact: true }).isVisible());
    await submit('sniff');
    await id('fetch-result').getByRole('button', { name: '작업 문서에 넣기' }).click();
    await tab('bird');
    await id('choices').getByRole('button', { name: /두 줄/ }).click();
    await submit('rehearse');
    await tab('cat');
    assert.match(await id('draft').inputValue(), /워크숍은 \[장소\]에서 열려요\.[\s\S]*마감 ·/);
    await text('cat-result', '흔적 1곳');
    const beforeRejectedFile = await id('draft').inputValue();
    await id('draft-file').setInputFiles({
      name: '긴 초안.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('가'.repeat(6001)),
    });
    await page.getByText('6,000자 이내의 문서를 열 수 있어요.').waitFor();
    assert.equal(await id('draft').inputValue(), beforeRejectedFile);
    await id('draft').fill('전시장소는 강당입니다.\nTODO: 지도 넣기');
    await text('cat-result', '흔적 1곳');
    await id('editor').uncheck();
    await text('cat-result', '고른 흔적이 없어요');
    const downloadWait = page.waitForEvent('download');
    await id('save-file').click();
    const download = await downloadWait;
    assert.equal(download.suggestedFilename(), '초안-편집본.md');
    assert.equal(await fs.readFile(await download.path(), 'utf8'), await id('draft').inputValue());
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
    if (served) {
      // Use Chromium's own file handle and writer in an isolated test directory.
      await page.evaluate(async () => {
        const dir = await navigator.storage.getDirectory();
        const file = await dir.getFileHandle('생활.md', { create: true });
        const stream = await file.createWritable();
        await stream.write('\uFEFF워크숍\r\n장소 안내');
        await stream.close();
        window.showOpenFilePicker = async () => [file];
        window.testDocument = file;
      });
      page.once('dialog', (dialog) => dialog.accept());
      await id('pick-file').click();
      await id('doc-name').filter({ hasText: '생활.md' }).waitFor();
      await id('draft').fill('워크숍\n준비물은 노트예요.');
      await id('save-file').click();
      await page.getByText('생활.md에 저장했어요.').waitFor();
      assert.deepEqual(
        await page.evaluate(async () => [
          ...new Uint8Array(await (await window.testDocument.getFile()).arrayBuffer()),
        ]),
        [...Buffer.from('\uFEFF워크숍\r\n준비물은 노트예요.')],
      );
      await page.evaluate(async () => {
        const stream = await window.testDocument.createWritable();
        await stream.write('다른 편집기에서 바꾼 글');
        await stream.close();
      });
      await id('draft').fill('내가 고친 글');
      await id('save-file').click();
      await page.getByText(/다른 곳에서 파일이 바뀌었어요/).waitFor();
      assert.equal(
        await page.evaluate(async () => (await window.testDocument.getFile()).text()),
        '다른 편집기에서 바꾼 글',
      );
    }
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
      url.startsWith('file:') ? '(offline file)' : '(served, shared file and conflict check)',
    );
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
