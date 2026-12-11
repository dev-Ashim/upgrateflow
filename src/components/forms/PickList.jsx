import { useState } from 'react';
import { Search } from 'lucide-react';

/**
 * Searchable radio or checkbox list, for selections inside drawers (instead of dropdowns).
 * items: [{ id, label, sub?, icon?, right?, disabled? }]
 * Single: value = id, onChange(id). Multiple: value = array of ids, onChange(array).
 */
export default function PickList({ items, value, onChange, multiple = false, searchable, placeholder = 'Search', name = 'pick', empty = 'Nothing matches.', maxHeight, label }) {
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const shown = term ? items.filter(i => `${i.label} ${i.sub ?? ''}`.toLowerCase().includes(term)) : items;
  const on = id => (multiple ? value.includes(id) : value === id);
  const pick = id => {
    if (!multiple) return onChange(id);
    return onChange(value.includes(id) ? value.filter(x => x !== id) : [...value, id]);
  };
  const showSearch = searchable ?? items.length > 6;
  const allShownOn = multiple && shown.length > 0 && shown.every(i => i.disabled || value.includes(i.id));
  return (
    <div className="picklist">
      {showSearch ? (
        <div className="srch" style={{ position: 'relative', marginBottom: 8 }}>
          <span className="inp-icon"><Search size={14} /></span>
          <input className="inp with-icon" value={q} onChange={e => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
        </div>
      ) : null}
      {multiple && shown.length > 1 ? (
        <div className="row between small muted" style={{ margin: '0 2px 6px' }}>
          <span>{value.length} selected</span>
          <button type="button" className="link" onClick={() => onChange(allShownOn ? value.filter(v => !shown.some(i => i.id === v)) : [...new Set([...value, ...shown.filter(i => !i.disabled).map(i => i.id)])])}>{allShownOn ? 'Clear shown' : 'Select all shown'}</button>
        </div>
      ) : null}
      <div role={multiple ? 'group' : 'radiogroup'} aria-label={label} style={maxHeight ? { maxHeight, overflowY: 'auto' } : undefined}>
        {shown.map(i => (
          <label key={i.id} className={`pickrow ${on(i.id) ? 'on' : ''} ${i.disabled ? 'dis' : ''}`}>
            <input type={multiple ? 'checkbox' : 'radio'} name={name} checked={on(i.id)} disabled={i.disabled} onChange={() => pick(i.id)} />
            {i.icon ?? null}
            <span className="stack grow" style={{ gap: 0 }}><span className="strong clip">{i.label}</span>{i.sub ? <span className="muted small clip">{i.sub}</span> : null}</span>
            {i.right ?? null}
          </label>
        ))}
        {!shown.length ? <p className="muted small" style={{ padding: '8px 2px' }}>{empty}</p> : null}
      </div>
    </div>
  );
}
