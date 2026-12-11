import { useState } from 'react';
import { CheckCircle2, AlertCircle, ArrowDown, ArrowUp, ArrowUpDown, Check, ChevronRight, Inbox, Search } from 'lucide-react';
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

/**
 * Labelled form row. group: the children are several controls (a segment, radio list or pick list), so render a
 * div with role="group" instead of a <label>. A wrapping label would forward clicks to its first control and
 * undo the user's choice.
 */
export function Field({ label, hint, error, children, group = false }) {
  const Tag = group ? 'div' : 'label';
  return (
    <Tag className="fld" {...(group ? { role: 'group', 'aria-label': typeof label === 'string' ? label : undefined } : {})}>
      <span className="lbl">{label}</span>{children}
      {error ? <div className="err" role="alert">{error}</div> : hint ? <div className="hint">{hint}</div> : null}
    </Tag>
  );
}

/**
 * Selection field. Product rule: no dropdowns. The field is a button that opens a small right-side drawer
 * with a searchable radio list. options: [[value, text, disabled?]]. Same props as the old <select> wrapper.
 * placeholder: button text when nothing is chosen. className: extra classes for the button (e.g. status chips).
 */
export function Select({ value, onChange, options, label, disabled, placeholder = 'Choose…', className = 'inp', render }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const current = options.find(o => o[0] === value);
  const term = q.trim().toLowerCase();
  const shown = term ? options.filter(o => String(o[1]).toLowerCase().includes(term)) : options;
  const close = () => { setOpen(false); setQ(''); };
  return (
    <>
      <button type="button" className={`pick-btn ${className}`} aria-label={`${label}: ${current ? current[1] : 'not chosen'}`} aria-haspopup="dialog" disabled={disabled}
        onClick={e => { e.preventDefault(); e.stopPropagation(); setOpen(true); }}>
        <span className="clip">{render && current ? render(current) : current ? current[1] : <span className="muted">{placeholder}</span>}</span>
        <ChevronRight size={14} className="pick-chev" />
      </button>
      {open ? (
        <Overlay size="sm" title={label} onClose={close}>
          {options.length > 7 ? (
            <div className="srch" style={{ position: 'relative', marginBottom: 10 }}>
              <span className="inp-icon"><Search size={14} /></span>
              <input className="inp with-icon" value={q} onChange={e => setQ(e.target.value)} placeholder={`Search ${label.toLowerCase()}`} aria-label={`Search ${label}`} autoFocus />
            </div>
          ) : null}
          <div role="radiogroup" aria-label={label} className="pick-opts">
            {shown.map(([v, text, off]) => (
              <button key={v} type="button" role="radio" aria-checked={v === value} disabled={off} className={`pick-opt ${v === value ? 'on' : ''}`} onClick={() => { onChange(v); close(); }}>
                <span className="grow clip">{text}</span>{v === value ? <Check size={16} /> : null}
              </button>
            ))}
            {!shown.length ? <p className="muted small">Nothing matches “{q.trim()}”.</p> : null}
          </div>
        </Overlay>
      ) : null}
    </>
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

export function Empty({ title, text, children, icon: Icon = Inbox }) {
  return <div className="empty"><span className="empty-ic"><Icon size={22} /></span><h3>{title}</h3>{text ? <p>{text}</p> : null}{children}</div>;
}

/** Table header cell that sorts. sort: { key, dir }. */
export function SortTh({ k, sort, onSort, children, className = '' }) {
  const on = sort.key === k;
  return (
    <th className={className} aria-sort={on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button className={`th-sort ${on ? 'on' : ''}`} onClick={() => onSort(on && sort.dir === 'asc' ? { key: k, dir: 'desc' } : { key: k, dir: on ? 'asc' : 'desc' })}>
        {children}{on ? (sort.dir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />) : <ArrowUpDown size={12} className="faint" />}
      </button>
    </th>
  );
}

export function sortRows(rows, { key, dir }, get = (r, k) => r[k]) {
  const m = dir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = get(a, key);
    const y = get(b, key);
    if (typeof x === 'number' && typeof y === 'number') return (x - y) * m;
    return String(x ?? '').localeCompare(String(y ?? ''), 'en', { numeric: true }) * m;
  });
}

/** Label and value pairs for drawers. rows: [[label, value]] */
export function KV({ rows }) {
  return <dl className="kv" style={{ margin: 0 }}>{rows.filter(Boolean).map(([k, v]) => [<dt key={`${k}-k`}>{k}</dt>, <dd key={`${k}-v`}>{v ?? '—'}</dd>])}</dl>;
}

/** Initials badge for an organization. */
export function OrgMark({ name, size = 26 }) {
  const initials = name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const tones = ['#0B6B4F', '#2A5FD6', '#6A4AA3', '#B07A1E', '#C13C76', '#157A52', '#7A5C1E'];
  return <span className="org-mark" style={{ width: size, height: size, background: tones[h % tones.length], fontSize: size * 0.4 }} aria-hidden="true">{initials}</span>;
}

/**
 * Action list. Product rule: no dropdown menus. The trigger opens a small right-side drawer listing the actions.
 * children(close) renders .pop-item buttons, labels and <hr />, exactly as the old dropdown did.
 * title: drawer heading; defaults to the trigger's aria-label (e.g. "Actions for Skyline CRM").
 * description: optional line under the heading. Old props (align, width, floating) are accepted and ignored.
 */
export function Menu({ trigger, children, title, description }) {
  const [open, setOpen] = useState(false);
  const button = trigger({ onClick: e => { e?.stopPropagation?.(); setOpen(true); }, 'aria-expanded': open, 'aria-haspopup': 'dialog' });
  const heading = title || button?.props?.['aria-label'] || 'Actions';
  return (
    <>
      {button}
      {open ? (
        <Overlay size="sm" title={heading} subtitle={description} onClose={() => setOpen(false)} footer={<button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Close</button>}>
          <div className="act-list" onClick={e => e.stopPropagation()}>{children(() => setOpen(false))}</div>
        </Overlay>
      ) : null}
    </>
  );
}

/** Short confirmation in a small right-side drawer. tone 'primary' for non-destructive actions. */
export function Confirm({ title, text, action, onConfirm, onClose, tone = 'danger', children }) {
  return (
    <Overlay size="sm" title={title} onClose={onClose} footer={<>
      <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
      <button className={`btn btn-${tone}`} onClick={() => { onConfirm(); onClose(); }}>{action}</button>
    </>}><p>{text}</p>{children}</Overlay>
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
