import { useRef, type HTMLAttributes } from 'react';
import { segmentKeys, useSegmented } from '../motion';

/**
 * A tab bar / segmented choice with one floating pill (see `useSegmented`). Its direct `button`
 * children keep their own role, aria-pressed/aria-selected, onClick and data-agent-id; the pill only
 * follows whichever one is selected. `line` draws the pill as an underline instead.
 */
export function Segmented({ className, children, onKeyDown, line = false, ...rest }: HTMLAttributes<HTMLDivElement> & { line?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useSegmented(ref);
  return <div {...rest} ref={ref} className={`${className ?? ''} seg`} data-seg={line ? 'line' : 'pill'}
    onKeyDown={event => { onKeyDown?.(event); segmentKeys(event); }}>
    {children}<span className="seg-thumb" aria-hidden="true" />
  </div>;
}
