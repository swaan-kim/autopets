// Only the local exhibition app can exchange a narrow set of focus actions.
if (location.origin === 'http://127.0.0.1:41877') {
  window.addEventListener('message', async (e) => {
    if (e.source !== window || e.origin !== location.origin || e.data?.app !== 'arcade-focus-request') return;
    const { op, minutes, strict } = e.data;
    if (!['status', 'return', 'rest', 'settings', 'end'].includes(op)) return;
    try {
      const state = await chrome.runtime.sendMessage({ op, minutes, strict });
      window.postMessage({ app: 'arcade-focus-state', state }, location.origin);
    } catch {}
  });
}
