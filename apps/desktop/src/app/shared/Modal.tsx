import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { exitCopy } from '../motion';

export function Modal({ title, children, close, wide = false }: { title: string; children: React.ReactNode; close: () => void; wide?: boolean }) {
  const host = useRef<HTMLDialogElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const closeRef = useRef(close); closeRef.current = close;
  // A top-layer host, so the app behind can step back without moving this window. Opened and
  // closed in a layout effect: it must close (and stop making the page inert) before it leaves,
  // so focus can go straight back to what opened it.
  useLayoutEffect(() => {
    const element = host.current, previous = document.activeElement as HTMLElement | null;
    if (element && !element.open) element.showModal();
    panel.current?.focus();
    return () => { element?.close(); previous?.focus(); };
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current();
      if (event.key === 'Tab') {
        const controls = panel.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex="0"]');
        if (!controls?.length) return;
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || document.activeElement === panel.current)) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  // The close motion plays on an inert copy, so this one leaves at once and focus goes straight back.
  useLayoutEffect(() => { const element = backdrop.current; return () => exitCopy(element, '.modal'); }, []);
  return <dialog ref={host} className="modal-host" role="presentation" onCancel={event => event.preventDefault()}>
    <div ref={backdrop} className="modal-backdrop" onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <section ref={panel} tabIndex={-1} className={`modal ${wide ? 'wide-modal' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header><h2>{title}</h2><button className="icon-button" aria-label="닫기" onClick={close}>×</button></header>{children}
      </section>
    </div>
  </dialog>;
}
