import { useState } from 'react';
import { PLATFORMS, PLATFORM_KEYS } from '../../config/brand';
import { countByPlatform } from '../../utils/metrics';
import { num, pct } from '../../utils/format';
import { PlatformLogo } from '../ui';

/** Rounds up to a number that divides into four clean gridlines. */
function niceMax(v) {
  if (v <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(v / 4));
  return [1, 2, 2.5, 5, 10].map(m => m * step).filter(s => Number.isInteger(s)).find(s => s * 4 >= v) * 4;
}

/** Platforms that have leads. Platforms with none are left out, so they do not add empty rows. */
function withLeads(counts) {
  const used = PLATFORM_KEYS.filter(k => counts[k]);
  return used.length ? used : PLATFORM_KEYS;
}

export function PlatformLegend({ buckets }) {
  return <div className="legend">{withLeads(countByPlatform(buckets.flatMap(b => b.leads))).map(k => <span key={k} className="row" style={{ gap: 0 }}><i style={{ background: PLATFORMS[k].color }} />{PLATFORMS[k].name}</span>)}</div>;
}

/** Columns. buckets: [{ key, label, title, leads }]. stacked splits each column by platform. */
export function ColumnChart({ buckets, height = 220, stacked = true, every = 1, label }) {
  const [hover, setHover] = useState(null);
  const max = niceMax(Math.max(...buckets.map(b => b.leads.length), 1));
  const ticks = [max, max * 0.75, max * 0.5, max * 0.25, 0];
  const data = buckets.map(b => ({ ...b, total: b.leads.length, by: countByPlatform(b.leads) }));
  const tip = hover == null ? null : data[hover];
  const left = tip ? Math.min(88, Math.max(12, ((hover + 0.5) / data.length) * 100)) : 0;
  return (
    <div className="cc" style={{ height }} role="group" aria-label={label}>
      <div className="cc-y">{ticks.map(t => <span key={t}>{num(t)}</span>)}</div>
      <div className="cc-plot">
        <div className="cc-grid">{ticks.map(t => <i key={t} />)}</div>
        <div className="cc-cols" onMouseLeave={() => setHover(null)}>
          {data.map((b, i) => (
            <button key={b.key} className="cc-col" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} aria-label={`${b.title}: ${b.total} leads`}>
              <span className="cc-area" style={{ width: '100%' }}>
                {stacked
                  ? PLATFORM_KEYS.filter(k => b.by[k]).map(k => <i key={k} className="cc-bar" style={{ height: `${(b.by[k] / max) * 100}%`, background: PLATFORMS[k].color }} />)
                  : b.total ? <i className="cc-bar" style={{ height: `${(b.total / max) * 100}%`, background: 'var(--primary)' }} /> : null}
              </span>
              <span className={`cc-x ${i % 2 ? 'alt' : ''}`}>{(data.length - 1 - i) % every === 0 ? b.label : ''}</span>
            </button>
          ))}
        </div>
        {tip ? (
          <div className="tip" style={{ left: `${left}%` }}>
            <span className="muted">{tip.title}</span>
            <div><span className="strong">Total</span><b>{num(tip.total)}</b></div>
            {stacked ? withLeads(countByPlatform(buckets.flatMap(b => b.leads))).map(k => <div key={k}><span><i className="sw" style={{ background: PLATFORMS[k].color }} />{PLATFORMS[k].name}</span><b>{num(tip.by[k])}</b></div>) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Line for a trend over time. points: [{ key, label, title, value }]. */
export function LineChart({ points, height = 200, label, partial, unit = 'Leads', format = num }) {
  const [hover, setHover] = useState(null);
  const max = niceMax(Math.max(...points.map(p => p.value), 1));
  const ticks = [max, max * 0.75, max * 0.5, max * 0.25, 0];
  const x = i => ((i + 0.5) / points.length) * 100;
  const y = v => 100 - (v / max) * 100;
  const last = points.length - 1;
  const at = i => `${x(i)} ${y(points[i].value)}`;
  const line = points.map((_, i) => `${i ? 'L' : 'M'}${at(i)}`).join(' ');
  const solid = partial ? line.slice(0, line.lastIndexOf('L')) : line;
  const shown = hover ?? last;
  return (
    <div className="cc" style={{ height }} role="img" aria-label={`${label}: ${points.map(p => `${p.label} ${p.value}`).join(', ')}`}>
      <div className="cc-y">{ticks.map(t => <span key={t}>{format(t)}</span>)}</div>
      <div className="cc-plot" onMouseLeave={() => setHover(null)}>
        <div className="cc-grid">{ticks.map(t => <i key={t} />)}</div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: 'calc(100% - 24px)', overflow: 'visible' }} aria-hidden="true">
          <path d={`${line} L${x(last)} 100 L${x(0)} 100 Z`} fill="#0B6B4F" opacity=".09" />
          {partial ? <path d={`M${at(last - 1)} L${at(last)}`} fill="none" stroke="#0B6B4F" strokeWidth="2" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" /> : null}
          <path d={solid} fill="none" stroke="#0B6B4F" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <div style={{ position: 'absolute', inset: '0 0 24px', pointerEvents: 'none' }}>
          {hover != null ? <i style={{ position: 'absolute', left: `${x(hover)}%`, top: 0, bottom: 0, width: 1, background: 'var(--border-strong)' }} /> : null}
          <i style={{ position: 'absolute', left: `${x(shown)}%`, top: `${y(points[shown].value)}%`, width: 10, height: 10, margin: -5, borderRadius: 5, background: 'var(--primary)', boxShadow: '0 0 0 2px #fff' }} />
        </div>
        <div className="cc-cols">
          {points.map((p, i) => <div key={p.key} className="cc-col" onMouseEnter={() => setHover(i)}><span className="cc-area" /><span className="cc-x">{p.label}</span></div>)}
        </div>
        {hover != null ? <div className="tip" style={{ left: `${Math.min(84, Math.max(16, x(hover)))}%` }}><span className="muted">{points[hover].title}</span><div><span>{unit}</span><b>{format(points[hover].value)}</b></div></div> : null}
      </div>
    </div>
  );
}

export function PlatformSplit({ counts }) {
  const total = PLATFORM_KEYS.reduce((s, k) => s + counts[k], 0);
  return (
    <>
      <div className="bar-split" aria-hidden="true">{total ? PLATFORM_KEYS.filter(k => counts[k]).map(k => <i key={k} title={`${PLATFORMS[k].name}: ${num(counts[k])}`} style={{ flexGrow: counts[k], background: PLATFORMS[k].color }} />) : <i style={{ flexGrow: 1, background: 'var(--surface-alt)' }} />}</div>
      {withLeads(counts).map(k => (
        <div key={k} className="row" style={{ padding: '9px 0', borderTop: '1px solid var(--border)', gap: 10 }}>
          <PlatformLogo platform={k} size={20} />
          <span className="grow"><i className="sw" style={{ background: PLATFORMS[k].color }} />{PLATFORMS[k].name} leads</span>
          <span className="muted num small">{pct(counts[k], total)}</span>
          <b className="num" style={{ minWidth: 48, textAlign: 'right' }}>{num(counts[k])}</b>
        </div>
      ))}
    </>
  );
}

/** Validated categorical order (see the dataviz palette check): green, blue, gold. */
export const CATEGORY_COLORS = ['#0E7F5D', '#2A5FD6', '#B07A1E', '#C13C76', '#6A4AA3'];

/** Single-series columns. items: [{ key, label, title, value }]. format turns a value into text. */
export function BarChart({ items, height = 220, label, unit = 'Value', format = num, every = 1 }) {
  const [hover, setHover] = useState(null);
  const max = niceMax(Math.max(...items.map(b => b.value), 1));
  const ticks = [max, max * 0.75, max * 0.5, max * 0.25, 0];
  const tip = hover == null ? null : items[hover];
  const left = tip ? Math.min(86, Math.max(14, ((hover + 0.5) / items.length) * 100)) : 0;
  return (
    <div className="cc" style={{ height }} role="group" aria-label={label}>
      <div className="cc-y">{ticks.map(t => <span key={t}>{format(t)}</span>)}</div>
      <div className="cc-plot">
        <div className="cc-grid">{ticks.map(t => <i key={t} />)}</div>
        <div className="cc-cols" onMouseLeave={() => setHover(null)}>
          {items.map((b, i) => (
            <button key={b.key} className="cc-col" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} aria-label={`${b.title}: ${format(b.value)}`}>
              <span className="cc-area">{b.value ? <i className="cc-bar" style={{ height: `${(b.value / max) * 100}%`, background: b.partial ? 'repeating-linear-gradient(45deg, #0E7F5D 0 4px, #5fae92 4px 7px)' : '#0E7F5D' }} /> : null}</span>
              <span className={`cc-x ${i % 2 ? 'alt' : ''}`}>{(items.length - 1 - i) % every === 0 ? b.label : ''}</span>
            </button>
          ))}
        </div>
        {tip ? <div className="tip" style={{ left: `${left}%` }}><span className="muted">{tip.title}</span><div><span>{unit}</span><b>{format(tip.value)}</b></div></div> : null}
      </div>
    </div>
  );
}

/** Parts of a whole. parts: [{ key, label, value, detail? }]; colors follow the fixed category order. */
export function SplitBar({ parts, format = num }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  return (
    <>
      <div className="bar-split" role="img" aria-label={parts.map(p => `${p.label} ${format(p.value)}`).join(', ')}>
        {total ? parts.filter(p => p.value).map(p => <i key={p.key} title={`${p.label}: ${format(p.value)}`} style={{ flexGrow: p.value, background: CATEGORY_COLORS[parts.indexOf(p) % CATEGORY_COLORS.length] }} />) : <i style={{ flexGrow: 1, background: 'var(--surface-alt)' }} />}
      </div>
      {parts.map((p, i) => (
        <div key={p.key} className="row" style={{ padding: '9px 0', borderTop: '1px solid var(--border)', gap: 10 }}>
          <span className="grow"><i className="sw" style={{ background: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }} />{p.label}{p.detail ? <span className="muted small"> {p.detail}</span> : null}</span>
          <span className="muted num small">{pct(p.value, total)}</span>
          <b className="num" style={{ minWidth: 56, textAlign: 'right' }}>{format(p.value)}</b>
        </div>
      ))}
    </>
  );
}

/** Ranked horizontal meters. rows: [{ key, label, value, detail? }] */
export function RankBars({ rows, format = num }) {
  const top = Math.max(...rows.map(r => r.value), 1);
  return rows.map(r => (
    <div key={r.key} className="rank-row" title={`${r.label}: ${format(r.value)}`}>
      <span className="clip">{r.label}</span>
      <div className="meter"><i style={{ width: `${(r.value / top) * 100}%` }} /></div>
      <b className="num">{format(r.value)}</b>
    </div>
  ));
}
