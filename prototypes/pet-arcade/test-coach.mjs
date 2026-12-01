import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
const b = await chromium.launch();
try {
  const p = await b.newPage();
  await p.goto('http://127.0.0.1:' + (process.env.ARCADE_PORT || 41877) + '/#coach');
  await p.getByRole('button', { name: '그대로 공유할래요' }).click();
  const finish = p.getByRole('button', { name: '확인한 수치 정리' });
  assert.equal(await finish.isDisabled(), true);
  await p.locator('input[type=range]').focus();
  await p.keyboard.press('Home');
  await finish.click();
  await p.getByRole('heading', { name: '4명 증가' }).waitFor();
  await p.screenshot({ path: '.local/arcade/coach.png' });
  const saved = p.waitForEvent('download');
  await p.getByText('확인 기록 저장').click();
  const content = await readFile(await (await saved).path(), 'utf8');
  assert.ok(
    content.includes('첫 판단 — 그대로 공유할래요') &&
      content.includes('4%') &&
      content.includes('추가로 확인할 점'),
  );
  await p.getByLabel('살펴볼 자료').selectOption('1');
  await p.getByRole('button', { name: '한번 더 볼래요' }).click();
  await p.getByRole('button', { name: '두 단위 펼쳐 보기' }).click();
  await finish.click();
  await p.getByRole('heading', { name: '15%p 증가' }).waitFor();
  await p.getByLabel('살펴볼 자료').selectOption('2');
  await p.getByRole('button', { name: '그대로 공유할래요' }).click();
  await p.getByRole('button', { name: '6월 40명' }).click();
  await p.getByRole('button', { name: '7월 80명' }).click();
  await finish.click();
  await p.getByRole('heading', { name: '40명 증가' }).waitFor();
  const file = p.locator('input[type=file]');
  await file.setInputFiles({
    name: 'sample.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('\uFEFF항목,값\n"겨울, 평일",0\n봄,12'),
  });
  await p.getByRole('heading', { name: '내가 가져온 수치' }).waitFor();
  await p.getByRole('button', { name: '두 값 비교하기' }).click();
  await p.getByRole('button', { name: '겨울, 평일 0' }).click();
  await p.getByRole('button', { name: '봄 12' }).click();
  await finish.click();
  await p.getByText('시작값이 0이어서 증가율을 계산할 수 없어요.', { exact: true }).waitFor();
  await file.setInputFiles({ name: 'invalid.csv', mimeType: 'text/csv', buffer: Buffer.from('only,one') });
  await p.getByRole('alert').waitFor();
  console.log(
    'Coach passed: misleading axis, percentage points, supported claim, CSV including zero and quoted comma, invalid file, editable download.',
  );
} finally {
  await b.close();
}
