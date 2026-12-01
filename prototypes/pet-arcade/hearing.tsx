import { useEffect, useRef, useState } from 'react';
import { Dog, OverlayButton, signal, type Look } from './shared';

export function Hearing({ show }: { show: (look: Look) => void }) {
  const [number, setNumber] = useState('82');
  const [mode, setMode] = useState('idle');
  const [status, setStatus] = useState('주문표를 맡겨 주세요.');
  const resources = useRef<(() => void)[]>([]);
  const generation = useRef(0);
  const dispose = () => {
    generation.current++;
    for (const stop of resources.current.splice(0)) stop();
  };
  useEffect(() => dispose, []);
  function stop() {
    dispose();
    setMode('idle');
    setStatus('듣기를 마쳤어요.');
  }
  const found = mode === 'found';
  const look: Look = {
    state: found ? 'complete' : mode === 'live' || mode === 'sample' ? 'receive' : 'idle',
    label: found ? number + '번, 찾았어요!' : status,
    prop: found ? '№ ' + number : undefined,
    mood: found ? 'fetch' : '',
  };
  useEffect(() => show(look), [mode, status, number]);
  const valid = /^[1-9]\d?$/.test(number);
  async function analyze(data: ArrayBuffer, wav: boolean, token: number) {
    const res = await fetch('/api/hear', {
      method: 'POST',
      headers: { 'Content-Type': wav ? 'audio/wav' : 'audio/pcm', 'X-Ticket': number },
      body: data,
    });
    if (!res.ok) throw Error('decode');
    const { match } = await res.json();
    if (token !== generation.current) return;
    if (match) {
      dispose();
      setMode('found');
      setStatus(number + '번, 찾았어요!');
      signal('heard');
    } else setStatus('내 번호를 기다리고 있어요.');
    return match;
  }
  function fail(token: number, note: string) {
    if (token !== generation.current) return;
    dispose();
    setMode('idle');
    setStatus(note);
  }
  async function sample() {
    dispose();
    const token = generation.current;
    setMode('sample');
    setStatus('매장 방송을 듣고 있어요.');
    try {
      for (const filename of ['counter-a', 'counter-b']) {
        const url = '/audio/' + filename + '.wav';
        const player = new Audio(url);
        resources.current.push(() => {
          player.pause();
          player.removeAttribute('src');
          player.load();
        });
        const ended = new Promise<void>((resolve) => {
          player.onended = () => resolve();
          resources.current.push(resolve);
        });
        const data = fetch(url).then((r) => {
          if (!r.ok) throw Error();
          return r.arrayBuffer();
        });
        const [, bytes] = await Promise.all([player.play(), data]);
        await ended;
        if (token !== generation.current) return;
        const match = await analyze(bytes, true, token);
        if (token !== generation.current) return;
        if (!match && filename === 'counter-a') setStatus('68번 방송이 지나갔어요 · ' + number + '번 대기');
      }
      dispose();
      setMode('idle');
      setStatus('예시 방송이 끝났어요. 내 번호는 들리지 않았어요.');
    } catch {
      fail(token, '예시를 들을 수 없어요. 로컬 음성 모델과 소리 출력을 확인해 주세요.');
    }
  }
  async function listen() {
    dispose();
    const token = generation.current;
    setMode('asking');
    setStatus('마이크를 여는 중…');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true },
      });
      const release = () => stream.getTracks().forEach((t) => t.stop());
      if (token !== generation.current) {
        release();
        return;
      }
      resources.current.push(release);
      const ctx = new AudioContext({ sampleRate: 16000 });
      resources.current.push(() => {
        void ctx.close();
      });
      await ctx.audioWorklet.addModule('/capture.js');
      if (token !== generation.current) return;
      const mic = ctx.createMediaStreamSource(stream),
        node = new AudioWorkletNode(ctx, 'phrase-capture');
      const silent = ctx.createGain();
      silent.gain.value = 0;
      mic.connect(node).connect(silent).connect(ctx.destination);
      let pending = Promise.resolve();
      let queued = 0;
      node.port.onmessage = (e) => {
        if (queued >= 2 || token !== generation.current) return;
        queued++;
        pending = pending
          .then(() => (token === generation.current ? analyze(e.data, false, token) : undefined))
          .catch(() => fail(token, '인식을 멈췄어요. 로컬 음성 모델을 확인해 주세요.'))
          .finally(() => {
            queued--;
          });
      };
      resources.current.push(() => {
        node.port.onmessage = null;
        mic.disconnect();
        node.disconnect();
      });
      stream.getAudioTracks()[0].onended = () => fail(token, '마이크 연결이 끝났어요.');
      await ctx.resume();
      if (token === generation.current) {
        setMode('live');
        setStatus(number + '번을 기다리는 중');
      }
    } catch {
      fail(token, '마이크를 열지 못했어요. 방송 예시로도 체험할 수 있어요.');
    }
  }
  const busy = ['sample', 'asking', 'live'].includes(mode);
  return (
    <>
      <header className="intro">
        <h1>귀 밝은 강아지</h1>
        <p>헤드폰을 쓴 동안, 강아지에게 내 주문번호를 맡겨 보세요.</p>
      </header>
      <div className="spread">
        <section className="scene cafe" aria-label="카페 픽업대">
          <div className="awning" />
          <div className="shop-sign">PICKUP</div>
          <div className="tiles" />
          <div className="stage-dog">
            <Dog look={look} />
          </div>
          <div className="scene-status" role="status">
            {status}
          </div>
        </section>
        <section className="panel">
          <div className="receipt">
            <label htmlFor="ticket">내 주문번호</label>
            <div>
              <span>№</span>
              <input
                id="ticket"
                type="text"
                inputMode="numeric"
                maxLength={2}
                disabled={busy}
                value={number}
                onChange={(e) => {
                  setNumber(e.target.value);
                  setMode('idle');
                  setStatus('주문표를 맡겨 주세요.');
                }}
              />
            </div>
            <div className="perforation" />
            <small>카페 픽업 · 1–99번</small>
          </div>
          {found ? (
            <button className="primary" onClick={stop}>
              픽업했어요 ✓
            </button>
          ) : busy ? (
            <button className="primary" onClick={stop}>
              듣기 중지
            </button>
          ) : (
            <button className="primary" disabled={!valid} onClick={listen}>
              마이크로 듣기
            </button>
          )}
          {!busy && !found && (
            <button className="secondary" disabled={!valid} onClick={sample}>
              ▷ 방송 예시 들어보기
            </button>
          )}
          <OverlayButton look={look} />
          <small>소리는 이 기기에서만 확인하고, 번호를 찾으면 마이크가 꺼져요.</small>
        </section>
      </div>
    </>
  );
}
