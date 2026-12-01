(() => {
  const draft = document.getElementById('draft');
  const status = document.getElementById('file-status');
  const picker = document.getElementById('draft-file');
  const openButton = document.getElementById('pick-file');
  const saveButton = document.getElementById('save-file');
  const copyButton = document.getElementById('save-as');
  let handle = null;
  let name = '전시 초대장.md';
  let baseline = draft.value;
  let rawBaseline = baseline;
  let busy = false;

  const normalize = (text) => text.replace(/\r\n?/g, '\n');
  const dirty = () => draft.value !== baseline;
  function locked(on) {
    busy = on;
    openButton.disabled = saveButton.disabled = copyButton.disabled = on;
    draft.readOnly = on;
  }
  function recordChange() {
    status.textContent = dirty() ? '편집한 내용이 있어요.' : '';
  }
  draft.addEventListener('input', recordChange);

  window.workDocument = {
    append(text) {
      if (busy) return '파일 작업을 마친 뒤 다시 눌러 주세요.';
      if (draft.value.split(/\n\s*\n/).some((part) => part.trim() === text.trim()))
        return '이미 문서에 있어요.';
      const separator = draft.value.trim()
        ? draft.value.endsWith('\n\n')
          ? ''
          : draft.value.endsWith('\n')
            ? '\n'
            : '\n\n'
        : '';
      const next = draft.value + separator + text;
      if (next.length > draft.maxLength) return '문서가 6,000자를 넘어 추가할 수 없어요.';
      draft.value = next;
      draft.dispatchEvent(new Event('input', { bubbles: true }));
      return '작업 문서에 넣었어요.';
    },
  };

  async function read(file) {
    if (!/\.(txt|md|markdown)$/i.test(file.name))
      throw new Error('텍스트(.txt)나 Markdown(.md) 파일을 골라 주세요.');
    if (file.size > draft.maxLength * 4 + 3) throw new Error('6,000자 이내의 문서를 열 수 있어요.');
    const bytes = await file.arrayBuffer();
    let raw;
    try {
      raw = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
    } catch {
      throw new Error('UTF-8로 저장한 텍스트 파일을 골라 주세요.');
    }
    const value = normalize(raw.replace(/^\uFEFF/, ''));
    if (value.length > draft.maxLength) throw new Error('6,000자 이내의 문서를 열 수 있어요.');
    return { raw, value };
  }
  async function open(file, target) {
    const { raw, value } = await read(file);
    if (dirty() && !window.confirm('편집한 문서를 닫고 선택한 파일을 열까요?')) return;
    name = file.name;
    handle = target;
    baseline = value;
    rawBaseline = raw;
    draft.value = value;
    document.getElementById('doc-name').textContent = name;
    saveButton.textContent = handle ? '이 파일에 저장' : '문서 내려받기';
    copyButton.hidden = !handle;
    draft.dispatchEvent(new Event('input', { bubbles: true }));
    draft.dispatchEvent(new Event('documentopened'));
    status.textContent = handle ? '선택한 파일을 열었어요.' : '선택한 파일의 사본을 열었어요.';
  }
  openButton.addEventListener('click', async () => {
    if (busy) return;
    if (!window.showOpenFilePicker) {
      picker.click();
      return;
    }
    locked(true);
    try {
      const [target] = await window.showOpenFilePicker({
        types: [
          { description: '작업 문서', accept: { 'text/plain': ['.txt', '.md', '.markdown'] } },
        ],
      });
      await open(await target.getFile(), target);
    } catch (error) {
      if (error.name === 'SecurityError') picker.click();
      else if (error.name !== 'AbortError')
        status.textContent = error.message || '파일을 열지 못했어요.';
    } finally {
      locked(false);
    }
  });
  picker.addEventListener('change', async () => {
    const file = picker.files[0];
    picker.value = '';
    if (!file || busy) return;
    locked(true);
    try {
      await open(file, null);
    } catch (error) {
      status.textContent = error.message || '파일을 열지 못했어요.';
    } finally {
      locked(false);
    }
  });
  function encoded() {
    const value = rawBaseline.includes('\r\n') ? draft.value.replace(/\n/g, '\r\n') : draft.value;
    return (rawBaseline.startsWith('\uFEFF') ? '\uFEFF' : '') + value;
  }
  function download() {
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob([encoded()], { type: 'text/plain;charset=utf-8' }));
    a.href = url;
    a.download = name.replace(/(\.[^.]+)$/, '-편집본$1');
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    status.textContent = '편집본 내려받기를 시작했어요.';
  }
  copyButton.addEventListener('click', download);
  saveButton.addEventListener('click', async () => {
    if (busy) return;
    if (!handle) {
      download();
      return;
    }
    locked(true);
    let stream;
    try {
      // Acquire the writer before checking the on-disk revision. An aborted stream leaves the original intact.
      stream = await handle.createWritable({ mode: 'exclusive' });
      const { raw } = await read(await handle.getFile());
      if (raw !== rawBaseline) {
        await stream.abort();
        stream = null;
        status.textContent = '다른 곳에서 파일이 바뀌었어요. 편집본은 사본으로 보관할 수 있어요.';
        return;
      }
      const next = encoded();
      await stream.write(next);
      await stream.close();
      stream = null;
      baseline = draft.value;
      rawBaseline = next;
      status.textContent = name + '에 저장했어요.';
    } catch {
      if (stream) await stream.abort().catch(() => {});
      status.textContent = '파일에 저장하지 못했어요. 편집본은 사본으로 보관할 수 있어요.';
    } finally {
      locked(false);
    }
  });
})();
