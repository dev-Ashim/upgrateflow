import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, AlertCircle, Inbox, Search } from 'lucide-react';
import { PLATFORMS } from '../../config/brand';
import BrandLogo from '../integrations/BrandLogo';
import { useApp } from '../../context/useApp';
import Overlay from './Overlay';

export { Overlay };

export function PageHead({ title, text, children }) {
  return (
    <div className="p-head">
      <div><h1>{title}</h1>{text ? <p>{text}</p> : null}</div>
      {children ? <div className="row wrap">{children}</div> : null}
    </div>
  );
}

export function Panel({ title, text, action, flush, children, className = '' }) {
  return (
    <section className={`panel ${className}`}>
      {title ? <div className="panel-head"><div><h2>{title}</h2>{text ? <p>{text}</p> : null}</div>{action}</div> : null}
      {flush ? <div style={{ paddingTop: title ? 10 : 0 }}>{children}</div> : <div className="panel-body">{children}</div>}
    </section>
  );
}

export function Kpi({ label, value, detail, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag className="kpi" onClick={onClick}>
      <div className="k">{label}</div><div className="v num">{value}</div>{detail ? <div className="d">{detail}</div> : null}
    </Tag>
  );
}

export function Pill({ map, value }) {
  const s = map[value];
  return <span className={`pill t-${s.tone}`}>{s.label}</span>;
}

export function PlatformLogo({ platform, size = 18 }) {
  return <span className="plogo" style={{ width: size, height: size }}><BrandLogo brand={platform} size={size} /></span>;
}

export function PlatformName({ platform }) {
  return <span className="row"><PlatformLogo platform={platform} />{PLATFORMS[platform].name}</span>;
}

export const Sim = ({ children = 'Simulated' }) => <span className="sim">{children}</span>;

export function Field({ label, hint, error, children }) {
  return (
    <label className="fld">
      <span className="lbl">{label}</span>{children}
      {error ? <div className="err" role="alert">{error}</div> : hint ? <div className="hint">{hint}</div> : null}
    </label>
  );
}

export function Select({ value, onChange, options, label }) {
  return (
    <select className="inp" aria-label={label} value={value} onChange={e => onChange(e.target.value)}>
      {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
    </select>
  );
}

export function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="srch">
      <span className="inp-icon"><Search size={15} /></span>
      <input className="inp with-icon" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </div>
  );
}

export function Segment({ value, onChange, options, label }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, text]) => <button key={v} className={v === value ? 'on' : ''} aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>)}
    </div>
  );
}

export function Empty({ title, text, children }) {
  return <div className="empty"><Inbox size={26} /><h3>{title}</h3><p>{text}</p>{children}</div>;
}

/** Button with a dropdown. children receives a close function.
    floating: draws the menu above everything, so a scrolling table cannot cut it off. */
export function Menu({ trigger, children, align = 'right', width, className = '', floating }) {
  const [open, setOpen] = useState(null);
  const ref = useRef(null);
  const pop = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = () => setOpen(null);
    const away = e => !ref.current?.contains(e.target) && !pop.current?.contains(e.target) && close();
    const key = e => e.key === 'Escape' && close();
    // Ignore leftover scroll events: close only when the button has really moved.
    const moved = () => {
      const now = ref.current.getBoundingClientRect();
      if (Math.abs(now.top - open.top) > 8 || Math.abs(now.left - open.left) > 8) close();
    };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', key);
    if (floating) window.addEventListener('scroll', moved, true);
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('keydown', key);
      window.removeEventListener('scroll', moved, true);
    };
  }, [open, floating]);
  const toggle = () => setOpen(o => (o ? null : ref.current.getBoundingClientRect()));
  const place = floating && open
    ? { position: 'fixed', right: window.innerWidth - open.right, ...(open.bottom > window.innerHeight - 220 ? { top: 'auto', bottom: window.innerHeight - open.top + 4 } : { top: open.bottom + 4 }) }
    : {};
  const body = open ? <div ref={pop} className={`pop ${align} ${className}`} style={{ width, ...place }}>{children(() => setOpen(null))}</div> : null;
  return (
    <div className="pop-wrap" ref={ref}>
      {trigger({ onClick: toggle, 'aria-expanded': Boolean(open) })}
      {body && floating ? createPortal(<div className="portal">{body}</div>, document.body) : body}
    </div>
  );
}

export function Confirm({ title, text, action, onConfirm, onClose }) {
  return (
    <Overlay kind="dialog" title={title} onClose={onClose} footer={<>
      <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
      <button className="btn btn-danger" onClick={() => { onConfirm(); onClose(); }}>{action}</button>
    </>}><p>{text}</p></Overlay>
  );
}

export function Toasts() {
  const { toasts } = useApp();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map(t => <div key={t.id} className={`toast ${t.tone}`}>{t.tone === 'error' ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}{t.text}</div>)}
    </div>
  );
}

export const orgOptions = (orgs, all = 'All organizations') => [['all', all], ...orgs.map(o => [o.id, o.name])];
export const platformOptions = () => [['all', 'All platforms'], ...Object.values(PLATFORMS).map(p => [p.key, p.name])];
