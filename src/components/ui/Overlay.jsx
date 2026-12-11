import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

// Open overlays, newest last. Only the newest one reacts to the keyboard.
const stack = [];

/** Shared base for drawers and dialogs: closes on Escape or backdrop, keeps focus inside, returns focus after. */
export default function Overlay({ kind = 'drawer', wide, title, subtitle, onClose, footer, children, steps }) {
  const box = useRef(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    const before = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const me = {};
    stack.push(me);
    box.current?.focus();
    const onKey = e => {
      if (stack[stack.length - 1] !== me) return;
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab') return;
      const items = [...box.current.querySelectorAll('button,a[href],input,select,textarea')].filter(x => !x.disabled && x.offsetParent);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(me), 1);
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, []);

  return createPortal(
    <div className={`portal ovl ${kind === 'drawer' ? 'end' : 'mid'}`} onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div ref={box} tabIndex={-1} style={{ outline: 'none' }} role="dialog" aria-modal="true" aria-label={title} className={`${kind === 'drawer' ? 'drawer' : 'dialog'} ${wide ? 'wide' : ''}`}>
        <div className="ovl-head">
          <div className="stack"><h2>{title}</h2>{subtitle ? <div className="muted small">{subtitle}</div> : null}</div>
          <button className="ibtn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {steps}
        <div className="ovl-body">{children}</div>
        {footer ? <div className="ovl-foot">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}
