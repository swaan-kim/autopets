let host;
let showing = '';
async function check() {
  let s;
  try {
    s = await chrome.runtime.sendMessage({ op: 'status' });
  } catch {
    s = null;
  }
  const due =
    s?.active &&
    s.since &&
    Date.now() - s.since >= s.minutes * 60000 &&
    document.visibilityState === 'visible';
  const half =
    s?.active &&
    s.since &&
    Date.now() - s.since >= s.minutes * 30000 &&
    document.visibilityState === 'visible';
  const next = due ? (s.strict ? 'cover' : 'nudge') : half ? 'sleep' : '';
  if (next === showing) return;
  host?.remove();
  showing = next;
  if (!next) return;
  host = document.createElement('div');
  host.style.cssText =
    'all:initial;position:fixed;z-index:2147483647;' +
    (next === 'cover' ? 'inset:0;' : 'bottom:16px;right:16px;');
  const shadow = host.attachShadow({ mode: 'closed' });
  const panel = document.createElement('section');
  panel.style.cssText =
    'box-sizing:border-box;height:100%;display:grid;align-content:center;justify-items:center;gap:12px;padding:24px;background:#fff6df;color:#354a3d;border-radius:16px;border:1px solid #ada88c;box-shadow:0 4px 24px #0002;font:600 18px system-ui;';
  const pet = document.createElement('img');
  pet.src = chrome.runtime.getURL('resting.webp');
  pet.alt = '기다리다 턱을 괸 강아지';
  pet.width = s.strict ? 140 : 80;
  if (next === 'sleep') {
    host.style.pointerEvents = 'none';
    pet.width = 64;
    pet.alt = '조용히 졸기 시작한 강아지';
    shadow.append(pet);
    document.documentElement.append(host);
    return;
  }
  const title = document.createElement('strong');
  title.textContent = '맡긴 작업으로 같이 갈까요?';
  panel.append(pet, title);
  for (const [text, op] of [
    ['작업으로 돌아가기', 'return'],
    ['5분 더 쉬기', 'rest'],
  ]) {
    const btn = document.createElement('button');
    btn.textContent = text;
    btn.style.cssText =
      'border:1px solid #426153;background:white;color:#234e40;border-radius:8px;padding:8px 12px;font:inherit;cursor:pointer;';
    btn.onclick = async () => {
      await chrome.runtime.sendMessage({ op });
      host.remove();
      showing = '';
    };
    panel.append(btn);
  }
  shadow.append(panel);
  document.documentElement.append(host);
}
setInterval(() => {
  if (!document.hidden || host?.isConnected) void check();
}, 1500);
document.addEventListener('visibilitychange', check);
