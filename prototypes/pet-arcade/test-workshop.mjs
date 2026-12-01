import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
const b = await chromium.launch();
try {
  const p = await b.newPage();
  await p.goto('http://127.0.0.1:' + (process.env.ARCADE_PORT || 41877) + '/#workshop');
  await p.getByRole('button', { name: '이 규칙으로 시작' }).click();
  const dog = p.getByRole('button', { name: '강아지 쓰다듬기' });
  const box = await dog.boundingBox(),
    x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await p.mouse.move(x, y);
  await p.mouse.down();
  for (const dx of [35, -15, 35]) await p.mouse.move(x + dx, y, { steps: 6 });
  await p.mouse.up();
  await p.getByRole('status').filter({ hasText: '새싹을 얻었어요' }).waitFor();
  await p.reload();
  assert.equal(await p.locator('progress').getAttribute('value'), '3');
  await p.screenshot({ path: '.local/arcade/workshop.png' });
  await p.getByText('귀 밝은 강아지', { exact: true }).first().click();
  assert.equal(await p.locator('.companion-wear').count(), 1);
  await p.getByRole('link', { name: '소품 공방' }).click();
  await p.getByRole('button', { name: '규칙 바꾸기' }).click();
  await p.getByLabel('얻을 소품').selectOption('ribbon');
  await p.getByRole('button', { name: '1번', exact: true }).click();
  await p.getByRole('button', { name: '이 규칙으로 시작' }).click();
  await dog.click();
  await p.getByRole('status').filter({ hasText: '리본을 얻었어요' }).waitFor();
  await p.getByRole('button', { name: '새싹', exact: true }).click();
  await p.locator('.pet-dressed-item[data-item="sprout"]').waitFor({ state: 'attached' });
  await p.getByRole('button', { name: '규칙 바꾸기' }).click();
  const image = await p.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 12;
    c.height = 12;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'red';
    ctx.fillRect(0, 0, 12, 12);
    return c.toDataURL().split(',')[1];
  });
  await p
    .locator('input[accept="image/png"]')
    .setInputFiles({ name: 'pin.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') });
  await p.locator('img.own-prop').waitFor();
  await p.locator('summary').filter({ hasText: '규칙과 소품' }).click();
  const saving = p.waitForEvent('download');
  await p.getByRole('button', { name: '규칙 파일 저장' }).click();
  const json = await readFile(await (await saving).path(), 'utf8');
  const recipe = JSON.parse(json);
  assert.ok(recipe.image.startsWith('data:image/png'));
  await p
    .locator('input[accept=".json"]')
    .setInputFiles({ name: 'recipe.json', mimeType: 'application/json', buffer: Buffer.from(json) });
  await p.getByText('불러온 규칙을 확인하고 시작해 주세요.').waitFor();
  await p.getByRole('button', { name: '이 규칙으로 시작' }).click();
  await dog.click();
  await p.getByRole('status').filter({ hasText: '내 소품을 얻었어요' }).waitFor();
  console.log(
    'Workshop passed: strokes, persistence, inventory, cross-room accessory, custom PNG and recipe round-trip.',
  );
} finally {
  await b.close();
}
