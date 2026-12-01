// Store only our work-tab ID, time and preferences, never titles or visited URLs.
const fresh = () => ({ work: null, since: 0, away: null, rest: 0, strict: false, minutes: 15, returns: 0 });
const instagram = (url) => {
  try {
    return ['instagram.com', 'www.instagram.com'].includes(new URL(url).hostname);
  } catch {
    return false;
  }
};
let chain = Promise.resolve();
function serial(fn) {
  const task = chain.then(fn);
  chain = task.catch(() => {});
  return task;
}
async function load() {
  return { ...fresh(), ...(await chrome.storage.session.get('focus')).focus };
}
async function put(s) {
  await chrome.storage.session.set({ focus: s });
  await chrome.action.setBadgeText({ text: s.work === null ? '' : 'ON' });
}
async function refresh(s) {
  if (s.work === null) return;
  const window = await chrome.windows.getLastFocused();
  const [tab] = window.focused ? await chrome.tabs.query({ active: true, windowId: window.id }) : [];
  const id = tab && tab.id !== s.work && instagram(tab.url) && Date.now() >= s.rest ? tab.id : null;
  if (id !== s.away) {
    if (tab?.id === s.work && s.away !== null && s.since && Date.now() - s.since >= s.minutes * 60000)
      s.returns++;
    s.away = id;
    s.since = id === null ? 0 : Date.now();
    await put(s);
  }
}
function publicState(s) {
  return {
    active: s.work !== null,
    since: s.since,
    rest: s.rest,
    strict: s.strict,
    minutes: s.minutes,
    returns: s.returns,
  };
}
async function toggleWork(tabId) {
  if (!tabId) return;
  const s = await load();
  if (s.work === tabId) {
    await put({ ...fresh(), strict: s.strict, minutes: s.minutes, returns: s.returns });
    return;
  }
  await put({ ...s, work: tabId, since: 0, away: null, rest: 0 });
}
chrome.action.onClicked.addListener((tab) => void serial(() => toggleWork(tab.id)));
function resync() {
  void serial(async () => refresh(await load())).catch(() => {});
}
chrome.tabs.onActivated.addListener(resync);
chrome.tabs.onUpdated.addListener((_id, c) => {
  if (c.status === 'complete' || c.url) resync();
});
chrome.windows.onFocusChanged.addListener(resync);
chrome.tabs.onRemoved.addListener(
  (id) =>
    void serial(async () => {
      const s = await load();
      if (s.work === id) {
        await put({ ...fresh(), minutes: s.minutes, strict: s.strict, returns: s.returns });
      } else await refresh(s);
    }),
);
chrome.runtime.onMessage.addListener((m, from, reply) => {
  const u = from.url || '';
  const studio = u.startsWith('http://127.0.0.1:41877/');
  const feed = instagram(u);
  if (!studio && !feed) return;
  serial(async () => {
    const s = await load();
    await refresh(s);
    if (feed && from.tab?.id !== s.away) return { active: false };
    if (m.op === 'return' && s.work !== null) {
      const rescued = !!s.since && Date.now() - s.since >= s.minutes * 60000;
      const tab = await chrome.tabs.get(s.work);
      await chrome.windows.update(tab.windowId, { focused: true });
      await chrome.tabs.update(tab.id, { active: true });
      s.away = null;
      s.since = 0;
      if (rescued) s.returns++;
      await put(s);
    } else if (m.op === 'rest') {
      s.rest = Date.now() + 300000;
      s.since = 0;
      s.away = null;
      await put(s);
    } else if (
      studio &&
      m.op === 'settings' &&
      [1, 5, 15, 30].includes(m.minutes) &&
      typeof m.strict === 'boolean'
    ) {
      s.minutes = m.minutes;
      s.strict = m.strict;
      await put(s);
    } else if (studio && m.op === 'end') {
      await put({ ...fresh(), minutes: s.minutes, strict: s.strict, returns: s.returns });
      return publicState(await load());
    }
    return publicState(s);
  }).then(reply, () => reply({ active: false, error: true }));
  return true;
});
