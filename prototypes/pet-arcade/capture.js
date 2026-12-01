// Buffer only one spoken phrase; flush after silence or eight seconds.
class PhraseCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.reset();
  }
  reset() {
    this.parts = [];
    this.pre = [];
    this.samples = 0;
    this.quiet = 0;
  }
  process(inputs) {
    const frame = inputs[0]?.[0];
    if (!frame?.length) return true;
    let power = 0;
    const pcm = Int16Array.from(frame, (x) => {
      power += x * x;
      return Math.round(Math.min(1, Math.max(-1, x)) * 32767);
    });
    const loud = power / frame.length > 0.00008;
    if (!loud && !this.parts.length) {
      this.pre.push(pcm);
      if (this.pre.length > 30) this.pre.shift();
      return true;
    }
    if (!this.parts.length) this.parts.push(...this.pre);
    this.parts.push(pcm);
    this.samples += pcm.length;
    this.quiet = loud ? 0 : this.quiet + pcm.length;
    if (this.quiet > sampleRate * 0.48 || this.samples >= sampleRate * 8) {
      if (this.samples - this.quiet > sampleRate * 0.15) {
        const joined = new Int16Array(this.parts.reduce((n, p) => n + p.length, 0));
        let off = 0;
        for (const p of this.parts) {
          joined.set(p, off);
          off += p.length;
        }
        this.port.postMessage(joined.buffer, [joined.buffer]);
      }
      this.reset();
    }
    return true;
  }
}
registerProcessor('phrase-capture', PhraseCapture);
