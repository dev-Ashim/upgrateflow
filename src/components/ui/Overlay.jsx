import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

// Open overlays, newest last. Only the newest one reacts to the keyboard.
const stack = [];

// Product rule: forms never open in a centered modal. Every overlay is a right-side drawer.
// size: sm 400px (quick edits, confirmations, pickers), md 540px (standard forms), lg 680px (complex configuration),
// xl 850px (multi-section builders such as automation rules).
// Older call sites pass kind="dialog" or wide; they map onto the drawer sizes.
const sizeOf = (size, kind, wide) => size || (wide ? 'lg' : kind === 'dialog' ? 'sm' : 'md');

/** Shared base for drawers: closes on Escape or backdrop, keeps focus inside, returns focus after. */
export default function Overlay({ kind = 'drawer', size, wide, title, subtitle, onClose, footer, children, steps }) {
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
    // Events inside a portal still bubble through the React tree: stop them so a drawer opened from a
    // clickable table row (a status picker, an action list) never also triggers the row.
    <div className="portal ovl end" onMouseDown={e => e.target === e.currentTarget && onClose()} onClick={e => e.stopPropagation()}>
      <div ref={box} tabIndex={-1} style={{ outline: 'none' }} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined} className={`drawer d-${sizeOf(size, kind, wide)}`}>
        <div className="ovl-head">
          <div className="stack" style={{ minWidth: 0 }}><h2>{title}</h2>{subtitle ? <div className="muted small">{subtitle}</div> : null}</div>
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
