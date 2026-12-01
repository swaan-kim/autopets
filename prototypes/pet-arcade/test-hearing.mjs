import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';

const port = process.env.ARCADE_PORT || 41877;
const origin = 'http://127.0.0.1:' + port;
const audio = fileURLToPath(new URL('audio/counter-b.wav', import.meta.url));
const browser = await chromium.launch({
  args: [
    '--use-fake-ui-for-media-stream',
    '--use-fake-device-for-media-stream',
    '--use-file-for-fake-audio-capture=' + audio,
  ],
});
try {
  const p = await browser.newPage();
  await p.goto(origin);
  await p.getByRole('button', { name: '다른 앱 위에 펫 띄우기' }).click();
  await p.waitForFunction(() =>
    documentPictureInPicture.window?.document
      .querySelector('iframe')
      ?.contentDocument?.body.innerText.includes('주문표'),
  );
  await p.getByRole('button', { name: '방송 예시 들어보기' }).click();
  await p.getByText('68번 방송이 지나갔어요 · 82번 대기', { exact: true }).waitFor();
  await p.getByRole('button', { name: '픽업했어요' }).waitFor();
  await p.waitForFunction(() =>
    documentPictureInPicture.window.document
      .querySelector('iframe')
      .contentDocument.body.innerText.includes('82번, 찾았어요!'),
  );
  await p.getByRole('button', { name: '펫 창 닫기' }).click();
  await p.screenshot({ path: '.local/arcade/hearing.png' });
  await p.getByRole('button', { name: '픽업했어요' }).click();
  await p.getByRole('button', { name: '마이크로 듣기' }).click();
  await p.getByRole('button', { name: '픽업했어요' }).waitFor({ timeout: 35000 });
  assert.equal(await p.locator('.dog-prop').innerText(), '№ 82');
  await p.getByRole('button', { name: '픽업했어요' }).click();
  await p.getByLabel('내 주문번호').fill('0');
  assert.equal(await p.getByRole('button', { name: '마이크로 듣기' }).isDisabled(), true);
  console.log(
    'Hearing passed: two recordings, fake device via real capture path, guard for invalid numbers.',
  );
} finally {
  await browser.close();
}
