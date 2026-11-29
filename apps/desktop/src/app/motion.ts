import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';

/**
 * App motion (manager window only; the floating pet window keeps its own motion).
 * Visual values (pill size, shadows, radii, press scale, fallback curves) live in style.css `:root`.
 * This module holds the springs and the few numbers that script-driven motion needs.
 */

/** A damped spring sampled into a CSS `linear()` curve. `resp` is the response time in seconds. */
export function spring(zeta: number, resp: number) {
  const w = 2 * Math.PI / resp, wd = w * Math.sqrt(Math.max(0, 1 - zeta * zeta));
  const f = (t: number) => zeta >= 1
    ? 1 - Math.exp(-w * t) * (1 + w * t)
    : 1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + (zeta * w / wd) * Math.sin(wd * t));
  let T = 3; while (T > .1 && Math.abs(1 - f(T)) < .001) T -= .01; T += .02;
  const n = 44, p: string[] = []; for (let i = 0; i <= n; i++) p.push((i === n ? 1 : f(T * i / n)).toFixed(4));
  return { T, css: 'linear(' + p.join(',') + ')' };
}

const SP = spring(1, .44);    // no overshoot, about 0.66 s → --spring, --spring-d (large things: height, popups)
const BO = spring(.72, .38);  // slight overshoot, about 0.63 s → --bounce, --bounce-d (small things: pill, buttons)
const linearSupported = typeof CSS !== 'undefined' && CSS.supports('transition-timing-function', 'linear(0, 1)');

export const motion = {
  spring: linearSupported ? { easing: SP.css, ms: Math.round(SP.T * 1000) } : { easing: 'cubic-bezier(.32,.72,0,1)', ms: 500 },
  bounce: linearSupported ? { easing: BO.css, ms: Math.round(BO.T * 1000) } : { easing: 'cubic-bezier(.34,1.4,.64,1)', ms: 450 },
  /** New content: fades in over this long (ease) while it rises `rise` px with the spring. */
  fadeMs: 200, rise: 8,
  /** Popups enter from 60px lower at 90 %. */
  sheetRise: 60, sheetScale: .9,
  /** Tab pill: how far it follows the pointer past either end. */
  rubber: .22,
  /** Pointer travel before a press becomes a drag. */
  dragSlop: 4,
};

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Computes the springs once and keeps `--scroll-y` current for the popup's scale-back origin. */
export function installMotion() {
  const root = document.documentElement;
  if (linearSupported) {
    root.style.setProperty('--spring', SP.css); root.style.setProperty('--spring-d', `${SP.T.toFixed(2)}s`);
    root.style.setProperty('--bounce', BO.css); root.style.setProperty('--bounce-d', `${BO.T.toFixed(2)}s`);
  }
  const scroll = () => root.style.setProperty('--scroll-y', `${Math.round(scrollY)}px`);
  scroll(); addEventListener('scroll', scroll, { passive: true });
}

const running = new WeakMap<Element, Animation[]>();
/** New content appears in place: opacity 0→1 and 8px up, never sideways. Restarts if called again. */
export function enter(elements: Iterable<Element | null | undefined>) {
  if (reducedMotion()) return;
  for (const element of elements) {
    if (!(element instanceof HTMLElement) || element.hidden) continue;
    running.get(element)?.forEach(animation => animation.cancel());
    running.set(element, [
      element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: motion.fadeMs, easing: 'ease' }),
      element.animate([{ translate: `0 ${motion.rise}px` }, { translate: '0 0' }], { duration: motion.spring.ms, easing: motion.spring.easing }),
    ]);
  }
}

/** Runs `enter` on `ref` (or its children matching `selector`) whenever `key` changes, not on first render. */
export function useEnter(ref: RefObject<HTMLElement | null>, key: unknown, selector?: string) {
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    const element = ref.current;
    if (element) enter(selector ? element.querySelectorAll(selector) : [element]);
  }, [key]);
}

/** Keeps something mounted for its exit motion after `open` turns false. */
export function usePresence(open: boolean, ms = motion.spring.ms) {
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) { setMounted(true); return; }
    if (reducedMotion()) { setMounted(false); return; }
    const timer = setTimeout(() => setMounted(false), ms);
    return () => clearTimeout(timer);
  }, [open, ms]);
  return open || mounted;
}

/**
 * Plays a popup's exit on an inert copy, so the real one can unmount at once (focus returns
 * immediately and nothing underneath is blocked). `panel` is the window inside `backdrop`.
 */
export function exitCopy(backdrop: HTMLElement | null, panelSelector: string) {
  if (!backdrop || reducedMotion()) return;
  const copy = backdrop.cloneNode(true) as HTMLElement;
  // Called from a layout cleanup: only a real removal (not React's StrictMode re-run) plays it.
  queueMicrotask(() => { if (!backdrop.isConnected) play(copy, panelSelector); });
}
function play(copy: HTMLElement, panelSelector: string) {
  copy.setAttribute('aria-hidden', 'true'); copy.inert = true; copy.dataset.exiting = '';
  copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
  document.body.append(copy);
  const panel = copy.querySelector<HTMLElement>(panelSelector);
  const timing = { duration: motion.spring.ms, easing: motion.spring.easing, fill: 'forwards' as const };
  const done = copy.animate([{ opacity: 1 }, { opacity: 0 }], timing);
  panel?.animate([{ opacity: 1, translate: '0 0', scale: '1' }, { opacity: 0, translate: `0 ${motion.sheetRise}px`, scale: `${motion.sheetScale}` }], timing);
  done.finished.catch(() => undefined).finally(() => copy.remove());
}

/* ── Tab bars: one floating pill that slides, grows while pressed and follows a drag ── */

const items = (bar: HTMLElement) => [...bar.querySelectorAll<HTMLButtonElement>(':scope > button')];
const isSelected = (button: HTMLElement) => button.getAttribute('aria-pressed') === 'true' || button.getAttribute('aria-selected') === 'true';

/** Arrow keys / Home / End move the selection and focus along the bar (unless the bar handled them). */
export function segmentKeys(event: KeyboardEvent<HTMLElement>) {
  if (event.defaultPrevented || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  const buttons = items(event.currentTarget).filter(button => !button.disabled);
  if (!buttons.length) return;
  const from = Math.max(0, buttons.indexOf(document.activeElement as HTMLButtonElement));
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
    : (from + (event.key === 'ArrowRight' ? 1 : buttons.length - 1)) % buttons.length;
  event.preventDefault();
  buttons[next].focus();
  if (!isSelected(buttons[next])) buttons[next].click();
}

export function useSegmented(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const bar = ref.current;
    const thumb = bar?.querySelector<HTMLElement>(':scope > .seg-thumb');
    if (!bar || !thumb) return;
    const line = bar.dataset.seg === 'line';
    const box = (button: HTMLElement) => ({ x: button.offsetLeft, y: button.offsetTop, w: button.offsetWidth, h: button.offsetHeight });
    const put = (b: { x: number; y: number; w: number; h: number }) => {
      const h = line ? 3 : b.h, y = line ? b.y + b.h - 3 : b.y;
      thumb.style.width = `${b.w}px`; thumb.style.height = `${h}px`; thumb.style.translate = `${b.x}px ${y}px`;
    };
    let drag: { id: number; x: number; moved: boolean } | null = null;
    let suppressClick = 0;
    const place = () => {
      if (drag?.moved) return;
      const selected = items(bar).find(isSelected);
      thumb.hidden = !selected || selected.offsetWidth === 0;
      if (selected && !thumb.hidden) put(box(selected));
    };
    const instant = () => { delete bar.dataset.ready; place(); void thumb.offsetWidth; requestAnimationFrame(() => { bar.dataset.ready = ''; }); };
    instant();

    const nearest = (clientX: number, clientY: number) => {
      const rect = bar.getBoundingClientRect();
      const x = clientX - rect.left, y = clientY - rect.top;
      const enabled = items(bar).filter(button => !button.disabled);
      let best = enabled[0], score = Infinity;
      for (const button of enabled) {
        const b = box(button), d = Math.abs(x - (b.x + b.w / 2)) + 3 * Math.max(0, Math.abs(y - (b.y + b.h / 2)) - b.h / 2);
        if (d < score) { score = d; best = button; }
      }
      return { button: best, x };
    };
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const button = (event.target as Element).closest('button');
      if (!button || button.parentElement !== bar || button.disabled) return;
      drag = { id: event.pointerId, x: event.clientX, moved: false };
      bar.dataset.pressing = '';
      if (!thumb.hidden) put(box(button));   // the pill goes to the pressed tab and grows there
      // Until it becomes a drag the pointer is not captured (a plain click must still reach the
      // button), so follow it on the window.
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    };
    const move = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      if (!drag.moved) {
        if (Math.abs(event.clientX - drag.x) < motion.dragSlop) return;
        drag.moved = true; bar.dataset.dragging = '';
        try { bar.setPointerCapture(event.pointerId); } catch { /* the pointer already ended */ }
      }
      const { button, x } = nearest(event.clientX, event.clientY);
      const enabled = items(bar).filter(item => !item.disabled);
      const first = box(enabled[0]), last = box(enabled[enabled.length - 1]), b = box(button);
      const min = first.x + first.w / 2, max = last.x + last.w / 2;
      const center = x < min ? min - (min - x) * motion.rubber : x > max ? max + (x - max) * motion.rubber : x;
      put({ ...b, x: center - b.w / 2 });
      if (!isSelected(button)) button.click();   // the selection and the content follow the pill
    };
    const up = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      if (drag.moved) suppressClick = performance.now() + 80;
      drag = null;
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      delete bar.dataset.pressing; delete bar.dataset.dragging;
      place();   // snap to the selected tab; a plain click moves it again through the observer
    };
    const click = (event: MouseEvent) => {
      if (performance.now() < suppressClick) { event.stopPropagation(); event.preventDefault(); suppressClick = 0; }
    };
    bar.addEventListener('pointerdown', down);
    bar.addEventListener('lostpointercapture', up);
    bar.addEventListener('click', click, true);
    const observer = new MutationObserver(place);
    observer.observe(bar, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-selected', 'disabled'] });
    const resize = new ResizeObserver(instant);
    resize.observe(bar);
    return () => {
      observer.disconnect(); resize.disconnect();
      bar.removeEventListener('pointerdown', down); bar.removeEventListener('lostpointercapture', up);
      bar.removeEventListener('click', click, true);
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    };
  }, []);
}
